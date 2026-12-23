/* The conversation: what was said, what is waiting for a yes, what was saved, and what is read aloud.
   Everything the owner records lands here, however it was put in, so one place shows the whole day. */
import { useSyncExternalStore } from "react";
import { ask, contextAfterSave, decisionView, editLine, forHelper, goodsIn, isAlert, onSheet, saved, type Answer, type Choice, type Context, type SheetLine } from "./brain/index.ts";
import { t } from "./brain/format.ts";
import { learn } from "./brain/model.ts";
import { decisions } from "./brain/skills.ts";
import type { Draft, Entry } from "./data/ledger.ts";
import { isFull, type FullLang, type LangCode } from "./data/types.ts";
import { readTalks, saveTalk } from "./disk.ts";
import { aiStatus, canTranslate, clarify, translate } from "./llm.ts";
import { commit, EMBED, get, people, recall, role, setPrefs, undo } from "./store.ts";
import { fontsFor } from "./fonts.ts";
import { leaveTo } from "./route.ts";
import { toast } from "./ui/kit.tsx";
import { ui } from "./ui/strings.ts";
import { speak, stopSpeaking } from "./voice.ts";

export type Via = "voice" | "text" | "tap";
export type Mine = { id: number; from: "you"; text: string; via: Via };
/** One of the day's jobs, settled by answering its question. */
export type Job = { id: string; tick?: Draft[] };
export type Reply = {
  id: number;
  from: "galla";
  answer: Answer;
  /** The question it answers. */
  to: string;
  via: Via;
  /** Waiting for yes or no, already saved, or dropped. */
  state?: "waiting" | "saved" | "dropped";
  /** Entries this answer saved, for a one-tap undo. */
  entries?: string[];
  /** Its lines on the sheet, to put them back after a "nahi". */
  lines?: SheetLine[];
  /** The local model helped to understand it, or put it into this language. */
  ai?: boolean;
  job?: Job;
};
export type Msg = Mine | Reply;
/** `thinking` is the message being worked out, 0 for none. */
type Chat = { shop: string; msgs: Msg[]; ctx: Context; thinking: number };

let chat: Chat = { shop: "", msgs: [], ctx: {}, thinking: 0 };
const kept = new Map<string, Chat>();
const watchers = new Set<() => void>();
const set = (p: Partial<Chat>) => {
  chat = { ...chat, ...p };
  watchers.forEach((f) => f());
  if (!EMBED) later ??= window.setTimeout(keep, 400);
};

/* A call comes in and the phone closes the page: today's talk, and what waits for a "haan", are still there after. */
type Talk = { day: string; msgs: Msg[]; ctx: Context; recent: string[][] };
let later: number | undefined;
function keep() {
  later = undefined;
  const { shop, recent } = get();
  if (!shop || chat.shop !== shop.id) return;
  void saveTalk(shop.id, chat.msgs.length ? ({ day: shop.today, msgs: chat.msgs.slice(-30), ctx: chat.ctx, recent } satisfies Talk) : undefined);
}
export async function restoreTalks() {
  const { shop } = get();
  try {
    for (const [id, x] of await readTalks()) {
      const talk = x as Talk;
      if (id !== shop?.id || talk?.day !== shop.today || !Array.isArray(talk.msgs)) continue;
      nextId = Math.max(0, ...talk.msgs.map((m) => m.id)) + 1;
      chat = { shop: id, msgs: talk.msgs, ctx: talk.ctx ?? {}, thinking: 0 };
      recall(talk.recent ?? []);
    }
  } catch {
    /* the records are what matter; the talk starts again */
  }
}
/** Each shop has its own conversation. */
function current(): Chat {
  const id = get().active;
  if (chat.shop !== id) {
    if (chat.shop) kept.set(chat.shop, { ...chat, thinking: 0 });
    chat = kept.get(id) ?? { shop: id, msgs: [], ctx: {}, thinking: 0 };
  }
  return chat;
}
export const useChat = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    current,
  );

/** For the page that shows the app in its own phone: how much waits for a "haan", and how much is in the book. */
export function onTalk(f: (now: { waiting: number; saved: number }) => void) {
  const count = (m: Reply) => {
    const sheet = m.answer.cards.find((c) => c.kind === "sheet");
    return sheet?.kind === "sheet" ? sheet.lines.filter((l) => l.drafts.length).length : 1;
  };
  let last = "";
  const tell = () => {
    const { msgs } = current();
    const w = waitingNow(msgs);
    const done = msgs.filter((m): m is Reply => m.from === "galla" && !!m.entries?.length);
    const now = { waiting: w ? count(w) : 0, saved: done.reduce((a, m) => a + count(m), 0) };
    if (JSON.stringify(now) === last) return;
    last = JSON.stringify(now);
    f(now);
  };
  watchers.add(tell);
  tell();
}

let nextId = 1;
const find = (id: number) => current().msgs.find((m): m is Reply => m.id === id && m.from === "galla");
const newest = (test: (m: Reply) => boolean = () => true) => [...current().msgs].reverse().find((m): m is Reply => m.from === "galla" && test(m));
/** Looking a payment up in the bank's app is a tick, not an entry: once the talk moves on, nothing is left unsaved. */
const justTick = (m: Reply) => !!m.answer.pending?.drafts.length && m.answer.pending.drafts.every((d) => d.kind === "checked");
/** What "haan" would save: the last thing still waiting, even if a question came in between. */
export const waitingNow = (msgs: Msg[]) =>
  msgs
    .filter((m): m is Reply => m.from === "galla")
    .reverse()
    .find((m, i) => m.state === "waiting" && (i === 0 || !justTick(m)));
const patch = (id: number, p: Partial<Reply>) => set({ msgs: current().msgs.map((m) => (m.id === id ? ({ ...m, ...p } as Msg) : m)) });

const ASIDE = new Set<Entry["kind"]>(["undo", "word", "phrase", "decision"]);
/** Everything saved together the last time, unless it has been taken back. */
function lastSaved(): Entry[] {
  const { seed, recent } = get();
  if (!seed) return [];
  const gone = new Set(seed.entries.flatMap((e) => (e.kind === "undo" ? [e.data.id] : [])));
  for (let i = recent.length - 1; i >= 0; i--) {
    const es = seed.entries.filter((e) => recent[i].includes(e.id) && !ASIDE.has(e.kind) && !gone.has(e.id));
    if (es.length) return es;
  }
  return [];
}

function aloud(a: Answer, via: Via, done?: () => void) {
  const { prefs } = get();
  if (via !== "voice" && !prefs.read) return done?.();
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  const words = prefs.quiet && Object.keys(a.facts).length ? t(L === "hinglish" ? "hi" : L, "quiet_spoken") : a.speak;
  speak(words, a.lang, prefs.speed, done);
}

const askedSince = (id: number) => id > 0 && current().msgs.some((m) => m.from === "you" && m.id > id);

/** After speaking: the voice bar listens again when there is something to settle. */
let afterSpeaking: (() => void) | undefined;
export const onSpoken = (f: typeof afterSpeaking) => (afterSpeaking = f);

/** `asked` is the message it answers, for an answer that took a while. */
function push(made: Answer, to: string, via: Via, extra: Partial<Reply> = {}, asked = 0): Reply {
  const no = ui(isFull(made.lang) ? made.lang : get().prefs.ui, "read_only");
  // An accountant's login never gets as far as a "shall I write it?".
  const answer = made.pending && role() === "accountant" ? { ...made, pending: undefined, text: no, speak: no, cards: [] } : made;
  const p = answer.pending;
  let entries: string[] | undefined;
  if (p?.auto) {
    // A reminder or a date changes no money: written at once, with the way back beside it.
    entries = commit(p.drafts).map((e) => e.id);
    set({ ctx: contextAfterSave(current().ctx, p) });
  }
  const m: Reply = { id: nextId++, from: "galla", answer, to, via, state: p && !p.auto ? "waiting" : undefined, entries, ...extra };
  // The sheet moves down the conversation and takes its earlier lines along.
  const joins = onSheet(answer);
  const talk = current().msgs.filter((x) => !(joins && x.from === "galla" && x.state === "waiting" && onSheet(x.answer)));
  // Something else was asked meanwhile: the answer still goes under its own question, and isn't read out over the newer one.
  const at = askedSince(asked) ? talk.findIndex((x) => x.id === asked) + 1 : 0;
  set({ msgs: at ? [...talk.slice(0, at), m, ...talk.slice(at)] : [...talk, m] });
  if (!at) aloud(answer, via, () => afterSpeaking?.());
  return m;
}

/** Save what an answer proposed, and say so. */
export function confirm(id: number, via: Via = "tap") {
  const m = find(id);
  const p = m?.answer.pending;
  if (!m || !p || m.state !== "waiting") return;
  const { job } = m;
  const entries = commit([...p.drafts, ...(job ? (job.tick ?? [{ kind: "decision", data: { id: job.id, status: "done" } } as Draft]) : [])]);
  const after = get().shop;
  if (!after) return;
  if (!entries.length) {
    toast(ui(get().prefs.ui, "read_only"));
    return discard(m.id);
  }
  set({ ctx: contextAfterSave(current().ctx, p) });
  const told = saved(p, after, m.answer.lang);
  const a = nextJob(role() === "helper" ? forHelper(told, after) : told, job);
  const ids = entries.map((e) => e.id);
  if (via === "tap" && current().msgs.at(-1)?.id === m.id) {
    // The card that was agreed to turns into the saved one, so the talk stays short.
    // A line that was never finished leaves it: nothing was written for that one, and it is asked about below.
    const agreed = m.answer.cards.filter((c) => c.kind !== "choose").map((c) => (c.kind === "sheet" ? { ...c, lines: c.lines.filter((x) => x.drafts.length) } : c));
    patch(m.id, { state: "saved", entries: ids, job: undefined, answer: { ...a, cards: [...agreed, ...a.cards], pending: undefined } });
    if (p.then) return void send(p.then, via, true);
    return aloud(a, via);
  }
  patch(m.id, { state: "saved" });
  push(a, "", via, { entries: ids });
  // "Crocin kitna hai?", asked before Crocin was on the list: now there is an answer.
  if (p.then) void send(p.then, via, true);
}

/** One job done: the next one is a tap away. */
function nextJob(a: Answer, job?: Job): Answer {
  const { shop, prefs } = get();
  if (!job || !shop || role() !== "owner") return a;
  const d = decisions(shop, prefs.ui).find((x) => x.id !== job.id && shop.decisions[x.id] !== "later");
  const ask = d && decisionView(shop, prefs.ui, d).askText;
  return ask ? { ...a, followups: [ask, ...a.followups.filter((x) => x !== ask)].slice(0, 3) } : a;
}

/** The job is settled without anything to write, e.g. the message was sent. */
export function finishJob(id: number) {
  const m = find(id);
  if (!m?.job) return;
  const entries = commit(m.job.tick ?? [{ kind: "decision", data: { id: m.job.id, status: "done" } }]);
  const L = get().prefs.ui;
  const say = t(L, "decision_done");
  patch(id, { job: undefined, entries: entries.map((e) => e.id), answer: nextJob({ ...m.answer, text: say, speak: say, why: undefined }, m.job) });
}

export function discard(id: number) {
  patch(id, { state: "dropped" });
  set({ ctx: { ...current().ctx, pending: undefined, await: undefined, sheet: undefined, ways: undefined, fresh: undefined } });
  stopSpeaking();
}
/** "Nahi" by mistake: the same lines wait again. */
export function bringBack(id: number) {
  const m = find(id);
  if (!m?.answer.pending) return;
  patch(id, { state: "waiting" });
  set({ ctx: { ...current().ctx, sheet: m.lines ?? m.answer.pending.lines, fresh: goodsIn(m.answer.pending.drafts) } });
}

/** Change a waiting sheet by hand: take a line off, or give it another figure. */
export function changeLine(id: number, key: string, amount?: number) {
  const m = find(id);
  const { shop } = get();
  if (!m || !shop || m.state !== "waiting") return;
  const { answer, ctx } = editLine(shop, m.answer, key, current().ctx, amount);
  if (!answer.pending) return discard(id);
  patch(id, { answer, lines: ctx.sheet });
  set({ ctx });
}

export function takeBack(m: Reply) {
  if (!m.entries?.length) return;
  undo(m.entries);
  patch(m.id, { entries: undefined, state: "dropped", answer: { ...m.answer, pending: undefined } });
}

/** Something saved from a form or a button shows up in the talk as well. */
export function noteDown(entries: Entry[], text: string) {
  const { prefs } = get();
  if (!entries.length) return;
  const answer: Answer = { lang: prefs.ui, intent: "many", confidence: 1, text, speak: text, cards: [], followups: [], facts: {} };
  set({ msgs: [...current().msgs, { id: nextId++, from: "galla", answer, to: "", via: "tap", entries: entries.map((e) => e.id) }] });
}
/** An answer worked out somewhere else, e.g. on the bill pad. */
export function show(answer: Answer, said: string, ctx: Partial<Context> = {}) {
  set({ msgs: [...current().msgs, { id: nextId++, from: "you", text: said, via: "tap" }], ctx: { ...current().ctx, ...ctx } });
  push(answer, said, "tap");
}

/** A tapped choice goes the same way as one said aloud. `line` is the unfinished line on the sheet it belongs to. */
export function pick(c: Choice, line?: string) {
  void send(c.is || c.learn || c.teach ? c.label : (c.say ?? c.label), "tap", false, { pick: c, line });
}

/** From any screen or panel: ask in the conversation. */
export function askGalla(text: string) {
  leaveTo("chat");
  void send(text, "tap");
}

export function clearChat() {
  stopSpeaking();
  set({ msgs: [], ctx: {}, thinking: 0 });
}

function effects(a: Answer) {
  const { prefs } = get();
  const e = a.effect;
  if (e?.type === "lang" && (isFull(e.lang) || canTranslate())) setPrefs({ reply: e.lang, ...(isFull(e.lang) ? { ui: e.lang } : {}) });
  if (e?.type === "speed") setPrefs({ speed: Math.min(1.4, Math.max(0.7, Math.round((prefs.speed + (e.dir === "faster" ? 0.15 : -0.15)) * 100) / 100)) });
  if (e?.type === "voice") {
    setPrefs({ read: e.on });
    if (!e.on) stopSpeaking();
  }
}

let learned = false;

/** One message in. `quiet` leaves the owner's side off the screen, for follow-ups Galla asks itself. */
export async function send(text: string, via: Via = "text", quiet = false, chose: { pick?: Choice; line?: string } = {}): Promise<void> {
  // A day's bank messages pasted in one go are longer than anything one says.
  const said = text.trim().slice(0, isAlert(text) ? 8000 : 600);
  const { prefs } = get();
  let { shop } = get();
  if (!said || !shop) return;
  fontsFor(said);
  stopSpeaking();
  const mine = quiet ? 0 : nextId++;
  if (mine) set({ msgs: [...current().msgs, { id: mine, from: "you", text: said, via }] });
  // On the very first question the trained part may still be on its way. The rules can answer without it.
  if (!learned) learned = await Promise.race([learn(), new Promise<false>((ok) => window.setTimeout(ok, 2500, false))]);
  if (get().shop?.id !== shop.id) return;
  shop = get().shop!;

  const fixed: LangCode | undefined = prefs.reply === "auto" ? undefined : prefs.reply;
  const waiting = waitingNow(current().msgs);
  const last = lastSaved();
  const opt = { ...chose, fixed, last: newest()?.answer, lastEntry: last.at(-1), lastEntries: last, role: role() === "helper" ? ("helper" as const) : ("owner" as const), entries: get().seed?.entries, names: people() };
  // Until something shows the owner's language, reply in the one the app is set to.
  const ctx: Context = current().ctx.lang ? current().ctx : { ...current().ctx, lang: prefs.ui };
  let r = ask(said, shop, ctx, opt);
  // A Hindi microphone writes Devanagari; an owner who reads Hinglish gets the answer in Hinglish.
  if (via === "voice" && !fixed && prefs.ui === "hinglish" && r.parse.lang === "hi") r = ask(said, shop, ctx, { ...opt, fixed: "hinglish" });
  let { answer } = r;

  if (answer.learns) commit(answer.learns);
  if (answer.effect?.type === "commit" && waiting) return confirm(waiting.id, via);
  if (answer.effect?.type === "discard" && waiting) patch(waiting.id, { state: "dropped" });

  // A tapped job carries its number along, so settling it also takes it off the list.
  const d = via === "tap" && role() === "owner" ? decisions(shop, prefs.ui).map((x) => decisionView(shop, prefs.ui, x)).find((x) => x.askText === said) : undefined;
  const job: Job | undefined = d && { id: d.id, tick: d.tick };

  const lang = fixed ?? answer.lang;
  const foreign = !isFull(r.parse.lang) && r.parse.confidence < 0.9;
  const unsure = answer.intent !== "many" && (answer.intent === "unknown" || r.parse.confidence < 0.42 || foreign);
  const useAi = prefs.ai && aiStatus().state === "ready" && (unsure || (!isFull(lang) && canTranslate())) && !answer.effect;
  /** Without a translator the answer comes in the language the app is set to. */
  const spoken: LangCode = isFull(lang) || canTranslate() ? lang : prefs.ui;
  if (!useAi) {
    if (!isFull(answer.lang)) ({ answer } = ask(said, shop, ctx, { ...opt, fixed: prefs.ui }));
    set({ ctx: r.ctx });
    effects(answer);
    push(answer, said, via, { job, lines: r.ctx.sheet });
    return;
  }

  /* The engine isn't sure, or doesn't speak this language: ask the model on this computer. */
  const shopId = shop.id;
  const under = mine || (current().msgs.at(-1)?.id ?? 0);
  set({ thinking: under });
  let after = r.ctx;
  let helped = false;
  if (unsure) {
    const plain = await clarify(said, r.parse);
    const now = get().shop;
    if (now && now.id === shopId && plain) {
      const again = ask(plain, now, ctx, { ...opt, fixed: isFull(spoken) ? spoken : "en" });
      if (again.answer.intent !== "unknown") {
        answer = again.answer;
        after = again.ctx;
        helped = true;
      }
    }
  }
  if (!isFull(lang)) {
    const other = canTranslate() ? await translate(answer.text, lang) : undefined;
    if (other) answer = { ...answer, lang, text: other, speak: other };
    else if (!isFull(answer.lang)) answer = { ...answer, lang: "en" };
    helped ||= !!other;
  }
  if (get().active !== shopId) return;
  if (current().thinking === under) set({ thinking: 0 });
  if (!askedSince(mine)) set({ ctx: { ...after, lang: r.parse.lang } });
  effects(answer);
  push(answer, said, via, { ai: helped, job, lines: after.sheet }, mine);
}
