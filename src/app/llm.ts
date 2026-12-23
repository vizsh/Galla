/* Optional help from a language model on the owner's own computer, through Ollama.
   Its main job is to turn a sentence Galla isn't sure about into one of the requests it knows. A model that
   is good at Indian languages may also put an answer into a language the engine doesn't speak.
   It never sees the books and never makes a number. */
import { useSyncExternalStore } from "react";
import type { Parse } from "./brain/index.ts";
import type { LangCode } from "./data/types.ts";

const HOST = "http://127.0.0.1:11434";

export type AiStatus = { state: "idle" | "checking" | "ready" | "off"; models: string[]; model: string };
let status: AiStatus = { state: "idle", models: [], model: "" };
const watchers = new Set<() => void>();
const setStatus = (s: Partial<AiStatus>) => {
  status = { ...status, ...s };
  watchers.forEach((f) => f());
};
export const useAi = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    () => status,
  );
export const aiStatus = () => status;

/** Only look without being asked when the page itself runs on this computer. */
export const ON_THIS_COMPUTER = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

/** General models that follow the format, best first. A shop's or a coder's own model isn't one of them. */
const LIKED = ["gemma3", "aya-expanse", "llama3.1", "llama3.2", "llama3.3", "gemma2", "qwen3", "qwen2.5", "mistral", "phi4", "phi3"];
const usable = (m: string) => LIKED.some((l) => m.startsWith(l)) && !/embed|coder|code|math|vision/.test(m);
const choose = (models: string[], want: string) => (want && models.includes(want) ? want : (LIKED.map((l) => models.find((m) => m.startsWith(l))).find(Boolean) ?? ""));

/** Llama and Phi get the meaning wrong in Tamil, Telugu or Malayalam even when the numbers are right (checked 22 Dec 2026). */
export const canTranslate = () => status.state === "ready" && /^(gemma3|aya)/.test(status.model);

async function call<T>(path: string, body: unknown, ms: number): Promise<T | undefined> {
  const stop = new AbortController();
  const t = window.setTimeout(() => stop.abort(), ms);
  try {
    const r = await fetch(HOST + path, body ? { method: "POST", body: JSON.stringify(body), signal: stop.signal } : { signal: stop.signal });
    return r.ok ? ((await r.json()) as T) : undefined;
  } catch {
    return undefined;
  } finally {
    window.clearTimeout(t);
  }
}

export async function findAi(want = ""): Promise<boolean> {
  setStatus({ state: "checking" });
  const d = await call<{ models?: { name: string }[] }>("/api/tags", undefined, 1500);
  const models = (d?.models ?? []).map((m) => m.name).filter(usable);
  const model = choose(models, want);
  setStatus({ state: model ? "ready" : "off", models, model });
  return status.state === "ready";
}

/** Loading a model takes several seconds, so it starts when the owner opens the chat, not at the first hard question. */
let warmed = 0;
export function warmAi() {
  if (status.state !== "ready" || Date.now() - warmed < 25 * 60_000) return;
  warmed = Date.now();
  void call("/api/generate", { model: status.model, keep_alive: "30m", options: { num_ctx: 3072 } }, 60_000);
}
export const useModel = (model: string) => setStatus({ model });

type ChatReply = { message?: { content?: string } };
async function chat(system: string, shots: [string, string][], user: string, format: unknown, ms: number, max: number): Promise<string | undefined> {
  if (status.state !== "ready" || !status.model) return undefined;
  const r = await call<ChatReply>(
    "/api/chat",
    {
      model: status.model,
      stream: false,
      keep_alive: "30m",
      ...(format ? { format } : {}),
      options: { temperature: 0, num_predict: max, num_ctx: 3072 },
      messages: [{ role: "system", content: system }, ...shots.flatMap(([a, b]) => [{ role: "user", content: a }, { role: "assistant", content: b }]), { role: "user", content: user }],
    },
    ms,
  );
  return r?.message?.content?.trim() || undefined;
}

/* ───────── job 1: which request is this? ───────── */

type Slots = { request: string; item?: string; person?: string; amount?: number; when?: string; what?: string };

const WHEN: Record<string, string> = { today: "today", yesterday: "yesterday", this_week: "this week", last_week: "last week", this_month: "this month", last_month: "last month" };

/** Each request, and the plain sentence the engine understands for it. */
export const REQUESTS: Record<string, { about: string; say: (x: Slots) => string | undefined }> = {
  sales: { about: "how much was sold or earned", say: (x) => `sales ${WHEN[x.when ?? ""] ?? "today"}` },
  item_sales: { about: "how many of one item were sold", say: (x) => x.item && `how much ${x.item} sold ${WHEN[x.when ?? ""] ?? "today"}` },
  best_sellers: { about: "which items sell most", say: (x) => `what sold most ${WHEN[x.when ?? ""] ?? "today"}` },
  slow_items: { about: "which items are not selling", say: () => "what isn't selling?" },
  compare: { about: "is business better or worse than before", say: () => "compare with last week" },
  item_left: { about: "how many of one item are left", say: (x) => x.item && `how much ${x.item} is left?` },
  running_low: { about: "which items will finish soon", say: () => "what is running low?" },
  what_to_order: { about: "what to buy from suppliers", say: () => "what should I order?" },
  item_finished: { about: "the owner says an item has finished", say: (x) => x.item && `${x.item} sold out` },
  item_price: { about: "the price of an item", say: (x) => x.item && `price of ${x.item}` },
  payments: { about: "list of UPI payments received", say: () => "today's UPI payments" },
  check_payment: { about: "is a payment real or a fraud", say: (x) => (x.amount ? `is the ${x.amount} payment safe?` : "is the last payment safe?") },
  person_owes: { about: "how much one customer owes", say: (x) => x.person && `what does ${x.person} owe?` },
  who_owes: { about: "which customers owe money", say: () => "who owes me money?" },
  give_credit: { about: "write down that a customer took goods on credit", say: (x) => x.person && (x.amount ? `write ${x.amount} udhaar for ${x.person}` : `write udhaar for ${x.person}`) },
  customer_paid: { about: "a customer paid back money they owed", say: (x) => x.person && x.amount ? `${x.person} paid ${x.amount}` : undefined },
  remind: { about: "write a payment reminder to a customer", say: (x) => x.person && `draft a reminder for ${x.person}` },
  missing_customers: { about: "regular customers who stopped coming", say: () => "which regulars stopped coming?" },
  about_customer: { about: "tell me about one customer", say: (x) => x.person && `tell me about ${x.person}` },
  best_customers: { about: "who buys the most", say: () => "who are my best customers?" },
  todo: { about: "what needs attention today, how is the shop doing", say: () => "what needs me today?" },
  festival: { about: "what to stock for a festival or season", say: () => "festival prep" },
  spent: { about: "the shop spent money on something", say: (x) => x.amount ? `spent ${x.amount} on ${x.what || "other"}` : undefined },
  expenses: { about: "how much the shop spent", say: () => "this month's expenses" },
  close_day: { about: "end of the day, cash counted", say: (x) => x.amount ? `close the day with ${x.amount} cash` : "close the day" },
  undo: { about: "take back the last change", say: () => "undo that" },
  advice: { about: "loans, tax, medicine or legal advice", say: () => "should I take a loan" },
  other: { about: "anything that is not about running this shop", say: () => undefined },
};

const SYSTEM = `You sort messages from an Indian shop owner to their shop assistant. The message can be in any Indian language or script, mixed with English, with spelling mistakes.
Pick the one request that fits, and copy the item, person and amount if the message names them. Write item and person names in English letters. Never add a name or number that isn't in the message. If nothing fits, use "other".
Requests:
${Object.entries(REQUESTS).map(([k, v]) => `- ${k}: ${v.about}`).join("\n")}`;

const SCHEMA = {
  type: "object",
  properties: {
    request: { type: "string", enum: Object.keys(REQUESTS) },
    item: { type: "string" },
    person: { type: "string" },
    amount: { type: "number" },
    when: { type: "string", enum: ["", ...Object.keys(WHEN)] },
    what: { type: "string" },
  },
  required: ["request"],
};

const SHOTS: [string, string][] = [
  ["dhandha kaisa chal raha hai is hafte", '{"request":"compare","when":"this_week"}'],
  ["இன்று எவ்வளவு விற்பனை?", '{"request":"sales","when":"today"}'],
  ["Mishra ji se paisa nikalwana hai yaar", '{"request":"remind","person":"Mishra ji"}'],
  ["మ్యాగీ ఎంత మిగిలింది?", '{"request":"item_left","item":"Maggi"}'],
  ["kal match kaun jeeta", '{"request":"other"}'],
];

const DIGITS = /[०-९૦-૯௦-௯౦-౯০-৯೦-೯൦-൯੦-੯]/g;
export const plainDigits = (t: string) => t.replace(DIGITS, (d) => String(d.codePointAt(0)! & 0xf));

/** Rewrites an unclear message as a sentence the engine knows, or gives up. */
export async function clarify(text: string, p: Parse): Promise<string | undefined> {
  const raw = await chat(SYSTEM, SHOTS, text, SCHEMA, 12_000, 90);
  if (!raw) return undefined;
  let x: Slots;
  try {
    x = JSON.parse(raw) as Slots;
  } catch {
    return undefined;
  }
  const r = REQUESTS[x.request];
  if (!r) return undefined;
  // A number the owner didn't say never gets through.
  if (x.amount !== undefined) {
    const said = new Set([...p.ent.numbers.map((n) => n.v), ...(plainDigits(text).match(/\d[\d,]*(\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")))]);
    if (!said.has(x.amount)) x.amount = undefined;
  }
  // "How much has Gupta taken on credit?" is a question. Writing credit needs an amount.
  if ((x.request === "give_credit" || x.request === "customer_paid") && x.amount === undefined && x.person) return REQUESTS.person_owes.say(x);
  const name = (v?: string) => (v && v.length <= 40 && !/^(none|null|n\/a|unknown)$/i.test(v.trim()) ? v.trim() : undefined);
  return r.say({ ...x, item: name(x.item), person: name(x.person), what: name(x.what) });
}

/* ───────── job 2: the same answer in another language ───────── */

const NAMES: Partial<Record<LangCode, string>> = { ta: "Tamil", te: "Telugu", bn: "Bengali", kn: "Kannada", ml: "Malayalam", pa: "Punjabi" };
const numbersOf = (t: string) => (plainDigits(t).match(/\d[\d,.]*\d|\d/g) ?? []).map((n) => n.replace(/,/g, "")).sort().join(" ");

/** The answer in Tamil, Telugu and so on; undefined if any number changed on the way. */
export async function translate(text: string, lang: LangCode): Promise<string | undefined> {
  const name = NAMES[lang];
  if (!name) return undefined;
  const out = await chat(`Translate the shop assistant's reply into simple spoken ${name}, in ${name} script. Keep every number in digits and keep the ₹ sign. Keep the names of people and brands. Reply with the translation only.`, [], text, undefined, 12_000, 260);
  if (!out) return undefined;
  const line = plainDigits(out.replace(/^["“]|["”]$/g, "").trim());
  return numbersOf(line) === numbersOf(text) ? line : undefined;
}
