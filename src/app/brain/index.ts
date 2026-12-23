/* The brain in one place: a shop and a sentence in, an answer out. The app, the sync server and
   the tests all use this, so they cannot disagree. */
import { isFull, type FullLang, type ShopData } from "../data/types.ts";
import { alert, isAlert } from "./alert.ts";
import type { Answer, Choice, Pending } from "./answer.ts";
import { buildIndex, parse, type Context, type Parse, type ShopIndex } from "./nlu.ts";
import * as F from "./format.ts";
import { addTo, amend, breath, breathAnswer, carry, isRecord, linesOf, wayWord, withLine, without } from "./many.ts";
import { goodsIn, withItems } from "./newgoods.ts";
import { nm, OWNER_ONLY, Reply, type Options } from "./reply.ts";
import { nextContext, respond } from "./respond.ts";
import { phon } from "./text.ts";
import { billed, DROP, paidOrNot, settle, whichOf, withWord } from "./which.ts";

export type { Answer, Card, Choice, DecisionView, Pending, Row, SheetLine, Source, Tone, Why } from "./answer.ts";
export type { Context, IntentId, Parse } from "./nlu.ts";
export { decisionView, entryText, nextContext, payCard, respond, saved } from "./respond.ts";
export { isAlert } from "./alert.ts";
export { goodsIn } from "./newgoods.ts";
export { buildIndex, parse } from "./nlu.ts";
export { personOn } from "./wrote.ts";

const indexes = new Map<string, ShopIndex>();
/** The word index for a shop, rebuilt only when its items, names or words change. */
export function indexFor(s: ShopData): ShopIndex {
  let i = indexes.get(s.dictKey);
  if (!i) {
    i = buildIndex(s);
    if (indexes.size > 8) indexes.delete(indexes.keys().next().value!);
    indexes.set(s.dictKey, i);
  }
  return i;
}

/** Once a change is saved, "uska" and "iska" point at what was just saved. */
export function contextAfterSave(ctx: Context, p: Pending): Context {
  // A line that wasn't clear is asked about again once the others are written.
  const open = p.auto ? undefined : p.lines?.find((x) => !x.drafts.length && x.options);
  const choose: Context["choose"] = open ? { options: open.options!, intent: open.intent, text: open.need ?? "", speak: open.need ?? "" } : undefined;
  const next: Context = { ...ctx, pending: undefined, await: undefined, choose, sheet: p.auto ? ctx.sheet : undefined, fresh: p.auto ? ctx.fresh : undefined, lastTotal: undefined, lastBill: undefined, lastIntent: p.intent };
  if (p.customer) Object.assign(next, { lastCustomer: p.customer, lastSubject: "customer" });
  else {
    const ids = p.items?.flatMap((x) => x.ids);
    if (ids?.length) Object.assign(next, { lastItems: ids, lastSubject: "item" });
  }
  return next;
}

export type AskOptions = Options;

/** "Naya grahak Ramlal, 200 udhaar": that Ramlal is new shows from the books, and "naya" is not a name. */
const NEW_FACE = /(^|[\s,])(?:naya|naye|nayi|new|नया|नए|नये|नई|नवीन|नवा|નવો|નવા|નવી)\s+(?:grahak|gahak|customer|ग्राहक|गाहक|कस्टमर|ગ્રાહક|કસ્ટમર)s?[\s:,]+(?=.*[\d०-९૦-૯])/giu;

type Asked = { answer: Answer; parse: Parse; ctx: Context };

/** A helper isn't offered questions that only the owner may ask. */
export function forHelper(a: Answer, s: ShopData): Answer {
  const may = (x: string | undefined) => !x || !OWNER_ONLY.has(parse(x, s, indexFor(s), {}).intent);
  return { ...a, followups: a.followups.filter(may), cards: a.cards.map((c) => (c.kind === "rows" ? { ...c, rows: c.rows.map((r) => (may(r.ask) ? r : { ...r, ask: undefined })) } : c.kind === "examples" ? { ...c, items: c.items.filter(may) } : c)) };
}

export function ask(said: string, shop: ShopData, ctx: Context = {}, opt: AskOptions = {}): Asked {
  const r = work(said, shop, ctx, opt);
  return opt.role === "helper" ? { ...r, answer: forHelper(r.answer, shop) } : r;
}

/** Carry on with the one that was picked, as if it had been said in full. */
function take(c: Choice, s: ShopData, ctx: Context, opt: AskOptions): Asked {
  // "B-204 wale" shows no language of its own.
  const on: AskOptions = { ...opt, pick: undefined, fixed: opt.fixed ?? ctx.lang };
  const taught = (r: Asked, learns: Answer["learns"]): Asked => ({ ...r, answer: { ...r.answer, learns } });
  if (c.bill) return work(c.bill.then, s, ctx, { ...on, bill: c.bill });
  if (c.is) return work(c.is.then, s, { ...ctx, await: c.is.wait }, { ...on, person: c.is });
  if (c.learn) {
    const { word, itemId, customerId, then } = c.learn;
    return taught(work(then, withWord(s, c.learn), { ...ctx, await: undefined }, on), [{ kind: "word", data: { word, itemId, customerId } }]);
  }
  const r = work(c.say ?? c.label, s, ctx, on);
  return c.teach ? taught(r, [{ kind: "phrase", data: c.teach }]) : r;
}

/** "Which one?" is open: what this reply settles, or undefined when it is about something else. */
function chosen(text: string, s: ShopData, ctx: Context, opt: AskOptions): Asked | undefined {
  const { choose, ...rest } = ctx;
  if (!choose) return undefined;
  const { options, line } = choose;
  const who = options.find((x) => x.is)?.is;
  const waits = !!line && !!ctx.sheet?.some((x) => x.drafts.length);
  const way = options.some((x) => x.way) ? paidOrNot(text) : undefined;
  const at = way ? options.findIndex((x) => x.way === way) : whichOf(text, options, {
    figure: ctx.await?.need === "amount" || ctx.await?.need === "qty",
    must: !!who || options.some((x) => x.teach || x.way),
    price: (c) => s.byId[c.learn?.itemId ?? c.item ?? ""]?.price,
  });
  const on = { ...opt, line };
  if (typeof at === "number") return take(options[at], s, rest, on);
  const L: FullLang = isFull(opt.fixed ?? ctx.lang ?? "en") ? ((opt.fixed ?? ctx.lang ?? "en") as FullLang) : "en";
  const p = parse(text, s, indexFor(s), { lang: ctx.lang });
  if (at === "else" && who) return take({ label: "", is: { then: who.then, wait: who.wait } }, s, rest, on);
  // "Haan" and "nahi" settle what is ready on the sheet; the open line comes after.
  if (at === "again" && !waits) {
    const { intent, text: say, speak } = choose;
    return { answer: { lang: L, intent, confidence: 1, text: say, speak, cards: [{ kind: "choose", options }], followups: [], facts: {} }, parse: p, ctx: { ...rest, choose } };
  }
  if (at === "none" && !waits) {
    // None of those on the list, so it is new.
    const fresh = options.find((x) => x.plus);
    if (fresh && options.some((x) => x.learn) && !DROP.test(text)) return take(fresh, s, rest, on);
    if (!ctx.await && !ctx.pending) {
      const answer = new Reply({ lang: L, L, s, intent: "confirm.no", confidence: 0.95 }).say("cancelled").build();
      return { answer, parse: { ...p, intent: "confirm.no", confidence: 0.95 }, ctx: rest };
    }
  }
  // Neither of the two after all: "Verma ji".
  if (who && at === undefined && p.tokens.length <= 4 && !p.question) {
    const q = parse(text, s, indexFor(s), { lang: ctx.lang, await: { intent: "udhaar.add", need: "customer" } });
    const { customer: c, newName, items, money, customerOptions, maybeNew } = q.ent;
    if (q.intent === "udhaar.add" && (c || newName) && !items.length && money === undefined && !maybeNew && !(customerOptions && customerOptions.length > 1)) return take({ label: "", is: { id: c?.id, name: newName, then: who.then, wait: who.wait } }, s, rest, on);
  }
  return undefined;
}

function work(said: string, shop: ShopData, ctx: Context, opt: AskOptions): Asked {
  // Goods named a moment ago can be spoken of before they are saved.
  const s = ctx.fresh?.length ? withItems(shop, ctx.fresh) : shop;
  if (ctx.lastItems?.some((id) => !s.byId[id])) ctx = { ...ctx, lastItems: ctx.lastItems.filter((id) => s.byId[id]) };
  const idx = indexFor(s);
  // Several bank messages can be pasted together; anything the owner says is much shorter.
  const text = said.replace(NEW_FACE, "$1").slice(0, 600);
  if (opt.pick) return take(opt.pick, shop, { ...ctx, choose: undefined }, opt);
  const p = billed(settle(parse(text, s, idx, ctx), opt.person), opt.bill);
  const money = alert(isAlert(said) ? said : text, s, ctx, opt, p.lang);
  if (money) {
    const seen: Parse = { ...p, intent: money.intent, confidence: 1, lang: isAlert(said) ? (ctx.lang ?? p.lang) : p.lang };
    // Whatever was waiting for a "haan" goes on waiting.
    return { answer: money, parse: seen, ctx: { ...ctx, lang: seen.lang, lastIntent: money.intent } };
  }
  // "Sharma ji 250, Gupta ji 300" left open which way it went; "udhaar" settles all of them.
  if (ctx.ways) {
    const { ways, ...rest } = ctx;
    const e = p.ent;
    const name = (x: Parse["ent"]) => (x.customer && x.customer.start >= 0 ? x.customer.id : x.newName && phon(x.newName));
    const who = name(e);
    // "Gupta ji ne 300 diye" says it all by itself, "Gupta ji ne diye" answers the question, and "Verma ji ne diye" is about somebody else.
    const theirs = !who || (e.money === undefined && !e.numbers.length && !ctx.sheet?.length && name(parse(ways.given, s, idx, { lang: ctx.lang }).ent) === who);
    const way = theirs && !e.items.length ? wayWord(p.tokens, p.lang, who ? 6 : 4) : undefined;
    if (way) return work(way === "udhaar.add" ? ways.given : ways.paid, s, rest, { ...opt, fixed: opt.fixed ?? ctx.lang });
    // "राजू को 340 दिए" is close to "राजू ने ₹340 दिए", and means the opposite: its own grammar decides, not the likeness.
    if (who && e.numbers.length) return work(said, shop, { lang: ctx.lang, sheet: ctx.sheet, fresh: ctx.fresh }, opt);
    ctx = rest;
  }
  const asked = ctx.choose;
  if (asked) {
    const r = chosen(text, shop, ctx, opt);
    if (r) return r;
    ctx = { ...ctx, choose: undefined };
  }
  let answer = respond(p, s, idx, ctx, opt);
  const both = answer.intent === "item.add" && answer.pending?.then ? goOn(answer, p, s, ctx, opt, text) : undefined;
  if (both) return both;

  const waiting = ctx.sheet?.length ? ctx.sheet : undefined;
  const edited = waiting && !p.fix && amend(waiting, answer, p, s);
  if (edited) answer = edited;
  else {
    const parts = breath(text, { p, a: answer }, s, idx, ctx, opt);
    if (parts) answer = breathAnswer(parts, s, answer, ctx);
    // Another entry before the last one was agreed to: both wait together, and one "haan" saves both.
    else if (waiting && isRecord(answer) && !answer.pending!.auto && !p.fix) answer = addTo(waiting, answer, p, s, opt.line ?? text);
  }

  if (ctx.fresh?.length) answer = carry(s, answer, ctx.fresh);

  const next = nextContext(p, answer, ctx, s);
  const mine = answer.pending;
  // A question in between leaves what is waiting as it is.
  const aside = mine?.auto || (!mine && !answer.effect);
  next.fresh = aside ? ctx.fresh : goodsIn(mine?.drafts);
  if (aside) next.sheet = ctx.sheet;
  else next.sheet = mine && isRecord(answer) ? linesOf(s, isFull(answer.lang) ? answer.lang : "en", answer, p, text) : mine?.lines;
  // One draft can be corrected ("nahi, 300"); several are changed line by line.
  if (mine?.intent === "many") next.pending = undefined;
  const open = answer.cards.find((c) => c.kind === "sheet");
  // "Gupta ji 300" alone leaves the same thing open.
  const two = p.ent.wayUnsure && answer.intent.startsWith("udhaar") ? answer.cards.find((c) => c.kind === "choose") : undefined;
  const [given, paid] = two?.kind === "choose" && two.options.length >= 2 ? two.options.map((o) => o.say) : [];
  next.ways = open?.kind === "sheet" ? open.ways : given && paid ? { given, paid } : undefined;
  const which = answer.cards.find((c) => c.kind === "choose");
  const line = open?.kind === "sheet" ? open.lines.find((x) => !x.drafts.length && x.options) : undefined;
  next.choose =
    which?.kind === "choose" && which.options.length
      ? { options: which.options, intent: answer.intent, text: answer.text, speak: answer.speak, line: opt.line }
      : line
        ? { options: line.options!, intent: line.intent, text: line.need ?? "", speak: line.aloud ?? line.need ?? "", line: line.said }
        : aside && !answer.await
          ? asked
          : undefined;
  return { answer, parse: p, ctx: next };
}

/** "20 Crocin aaye", then "30": the price was all that was missing. Crocin goes on the list and the 20 into stock with one "haan". */
function goOn(a: Answer, p: Parse, s: ShopData, ctx: Context, opt: AskOptions, said: string): Asked | undefined {
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  const items = goodsIn(a.pending!.drafts);
  const sheet = ctx.sheet?.length ? [...ctx.sheet, ...linesOf(s, L, a, p, said)] : undefined;
  const r = work(a.pending!.then!, s, { ...ctx, await: undefined, pending: undefined, sheet, fresh: [...(ctx.fresh ?? []), ...items] }, { ...opt, fixed: L });
  if (!onSheet(r.answer)) return undefined;
  if (sheet) return r;
  const first = (l: FullLang, sp: boolean) => items.map((x) => F.t(l, "item_add_lead", { item: nm(l, sp, x), price: F.rupees(x.price) })).join(" ");
  const v = F.spokenLang(L);
  return { ...r, answer: { ...r.answer, text: `${first(L, false)} ${r.answer.text}`, speak: `${F.toSpeech(v, first(v, true))} ${r.answer.speak}` } };
}

/** Whether a waiting answer stands on the sheet, where the next entry joins it. */
export const onSheet = (a: Answer) => !!a.pending && !a.pending.auto && (a.intent === "many" || isRecord(a));

/** Change a sheet by hand: take one line off, or put another figure in it. */
export function editLine(shop: ShopData, a: Answer, key: string, ctx: Context, amount?: number): { answer: Answer; ctx: Context } {
  const s = withItems(shop, goodsIn(a.pending?.drafts));
  const answer = amount === undefined ? without(s, a, key) : withLine(s, a, key, amount);
  return { answer, ctx: { ...ctx, sheet: answer.pending?.lines, fresh: goodsIn(answer.pending?.drafts), pending: undefined, ways: undefined } };
}
