/* The pieces every answer is made of: the reply being built, and the small words for items, people and suppliers. */
import type { Entry } from "../data/ledger.ts";
import type { Customer, FullLang, Item, LangCode, PayMode, ShopData } from "../data/types.ts";
import type { Answer, Card, Choice, Pending, Row, Source, Tone, Why } from "./answer.ts";
import * as F from "./format.ts";
import { t, type Key, type Params } from "./format.ts";
import type { Await, IntentId } from "./nlu.ts";
import type { ItemPlan } from "./skills.ts";

export type Options = {
  /** Reply in this language whatever the question is in. */
  fixed?: LangCode;
  /** The answer on screen, for "why?". */
  last?: Answer;
  /** The newest entry this device saved, for "undo", and everything saved along with it. */
  lastEntry?: Entry;
  lastEntries?: Entry[];
  /** A helper's login can write in the books but isn't told what the shop takes. */
  role?: "owner" | "helper";
  /** Everything in the book, for "what was written today?", and whose phone is whose. */
  entries?: Entry[];
  names?: Record<string, string>;
  /** One of the choices, tapped. */
  pick?: Choice;
  /** Who the sentence is about, once that has been asked and answered. Neither an id nor a name: somebody else. */
  person?: { id?: string; name?: string };
  /** Whose delivery it was, and whether it is paid. */
  bill?: Choice["bill"];
  /** The unfinished line on the sheet that this completes, in the words it was said. */
  line?: string;
};

export const OWNER_ONLY = new Set<IntentId>([
  "briefing", "sales.total", "sales.item", "sales.top", "sales.compare", "price.set", "item.add", "pay.list", "pay.check",
  "cust.lapsed", "cust.info", "cust.top", "udhaar.remind", "day.close", "expense.add", "expense.list",
  "owe.add", "owe.pay", "owe.list", "profit", "loss.list", "staff.add", "staff.leave", "staff.list", "home.take", "shop.health", "shop.stuck", "shop.quiet", "shop.rivals",
]);

/** Of those, the ones that write something down. */
export const OWNER_WRITES = new Set<IntentId>(["price.set", "item.add", "udhaar.remind", "day.close", "expense.add", "owe.add", "owe.pay", "staff.add", "staff.leave", "home.take"]);

export type Line = (l: FullLang, spoken: boolean) => string;
export type P = (l: FullLang, spoken: boolean) => Params;

export const MODE_KEY: Record<PayMode, Key> = { cash: "mode_cash", upi: "mode_upi", credit: "mode_credit" };

/** Entries that can be written under an earlier day. */
export const DATED = new Set<string>(["credit", "expense", "owe", "loss", "purchase", "staff"]);

export class Reply {
  readonly L: FullLang;
  readonly s: ShopData;
  readonly intent: IntentId;
  private lines: Line[] = [];
  private spokenOnly: Line[] = [];
  cards: Card[] = [];
  next: string[] = [];
  why?: Why;
  pending?: Pending;
  wait?: Await;
  effect?: Answer["effect"];
  /** The day an entry belongs to, when that isn't today: "kal Sharma ji ko 200 diye the". */
  on?: string;
  facts: Record<string, number> = {};
  confidence: number;
  lang: LangCode;

  constructor(p: { lang: LangCode; L: FullLang; s: ShopData; intent: IntentId; confidence: number }) {
    this.L = p.L;
    this.lang = p.lang;
    this.s = p.s;
    this.intent = p.intent;
    this.confidence = p.confidence;
  }

  /** Add a sentence. `p` gives the values in the language being written or spoken. */
  say(key: Key, p: P | Params = {}): this {
    this.lines.push((l, sp) => t(l, key, typeof p === "function" ? p(l, sp) : p));
    return this;
  }
  /** Said aloud here, between the sentences on the screen. */
  aloudHere(f: (l: FullLang) => string): this {
    this.lines.push((l, sp) => (sp ? f(l) : ""));
    return this;
  }
  /** Said aloud only, for things the screen shows in a card. */
  aloudText(f: (l: FullLang) => string): this {
    this.spokenOnly.push((l) => f(l));
    return this;
  }
  card(c: Card | undefined | false): this {
    if (c) this.cards.push(c);
    return this;
  }
  /** Follow-up questions, in the owner's language. */
  ask(...xs: (string | undefined | false)[]): this {
    for (const x of xs) if (x && !this.next.includes(x)) this.next.push(x);
    return this;
  }
  how(text: Key, rows: Row[], sources: Source[]): this {
    this.why = { key: text, text: t(this.L, text), rows, sources: sources.filter((x) => x.rows.length) };
    return this;
  }
  tr(key: Key, p: Params = {}): string {
    return t(this.L, key, p);
  }

  build(): Answer {
    const on = this.on;
    if (on && this.pending?.drafts.some((d) => DATED.has(d.kind) && !d.day)) {
      this.pending = { ...this.pending, drafts: this.pending.drafts.map((d) => (DATED.has(d.kind) && !d.day ? { ...d, day: on } : d)) };
      this.say("for_day", (l) => ({ date: F.dateText(l, on) }));
    }
    const v = F.spokenLang(this.L);
    const speak = [...this.lines, ...this.spokenOnly].map((f) => f(v, true)).filter(Boolean).join(" ");
    return {
      lang: this.lang,
      intent: this.intent,
      confidence: this.confidence,
      text: this.lines.map((f) => f(this.L, false)).filter(Boolean).join(" "),
      speak: F.toSpeech(v, speak),
      cards: this.cards,
      why: this.why,
      followups: this.next.slice(0, 3),
      pending: this.pending,
      await: this.wait,
      effect: this.effect,
      facts: this.facts,
    };
  }
}

export const nm = (l: FullLang, sp: boolean, it: Item) => (sp ? F.itemSpoken(l, it) : F.itemName(l, it));
export const who = (l: FullLang, c: { name: string; deva?: string }) => F.personName(l, c);
export const customer = (s: ShopData, id: string): Customer | undefined => s.customers.find((c) => c.id === id);
/** "Gupta ji, Rao tai" with the item list capped. */
export const itemList = (l: FullLang, sp: boolean, s: ShopData, ids: string[], max = 3) => F.join(l, ids.slice(0, max).map((id) => s.byId[id]).filter(Boolean).map((it) => nm(l, sp, it)));

export const mid = (l: FullLang, x: string) => (l === "en" || l === "hinglish" ? x.charAt(0).toLowerCase() + x.slice(1) : x);

export const capital = (L: FullLang, x: string) => (L === "en" || L === "hinglish" ? x.charAt(0).toUpperCase() + x.slice(1) : x);

export const verdictTone = (p: ItemPlan): Tone => (p.verdict === "out" ? "bad" : p.verdict === "short" ? "warn" : p.verdict === "order" ? "muted" : "good");

export const coverText = (_: FullLang, days: number) => (days >= 90 ? "90+" : days < 1 ? "<1" : String(Math.round(days)));

/** Goods from an imported list, or a supplier since removed, may have no name to show. */
export const supplierOf = (L: FullLang, s: ShopData, id: string) => {
  const x = s.suppliers.find((y) => y.id === id);
  return x ? F.supplierName(L, x) : t(L, "l_supplier");
};

export const slug = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 24);
