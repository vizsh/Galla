/* Understanding a message: language, entities (items, customers, money, dates) and intent.
   Rules and lexicons, no model: instant, offline, and every decision can be traced. */
import { piecesIn, type Customer, type Item, type LangCode, type ShopData, type Supplier } from "../data/types.ts";
import {
  AREA_CUES,
  BACKREF,
  CUES,
  DATE_CUES,
  FIXING,
  FOLLOW,
  GENERIC_NAME,
  HONORIFICS,
  LANG_NAMES,
  MARKERS,
  MONEY,
  NO,
  NUMBER_MODS,
  NUMBER_WORDS,
  ON_DRAFT,
  STOP,
  UNIT_WORDS,
  WEEKDAYS,
  weekdayOf,
  YES,
  type Area,
  type DateCue,
} from "./lexicon.ts";
import { sound } from "./features.ts";
import { ownHits, ownIndex, type OwnIndex } from "./goods.ts";
import { classify, familiar } from "./model.ts";
import type { LossWhy } from "../data/types.ts";
import type { Choice, SheetLine } from "./answer.ts";
import { aboutStaff, desk, DESK_INTENTS, details, finished, noteLike, type Payee, type Seen, payeeOf } from "./desk.ts";
import { askedTally, asksTotal } from "./counts.ts";
import { askedPart, bareMoney, CAME_IN, HANDED_OVER, INCOME, partPaid, NO_PERSON, saleTold, whoseMoney } from "./cash.ts";
import { earlier, later, noteFrom, toCome } from "./later.ts";
import { arrivedGoods, boughtIn, cameNow, onlyDelivery, payWord, settled, type Settled } from "./bill.ts";
import { addedPlainly, askedToAdd, namedNow, pricedGoods, priceFor, ratesOf, type Fresh, type Stray } from "./newgoods.ts";
import { AMBIGUOUS_NUM, numbersIn, STRENGTHS, type NumberRef } from "./numbers.ts";
import { called, fold, givenName, IN_KHATA, ME, nobodysName, ON_CREDIT, ownWords, shapeOf, unfold, unfoldAll, TIME_OF_DAY, TO_ME, unjoin, type Look, type Person } from "./people.ts";
import { CHAI, MAKAN, MALIK, MONEY_WENT, PANI, type About } from "./spending.ts";
import type { Sum } from "./sums.ts";
import { lev, mainScript, normalize, phon, toDeva, tokenize, type Script } from "./text.ts";
import { asksWritten, type Written } from "./wrote.ts";

export type IntentId =
  | "greet"
  | "thanks"
  | "smalltalk"
  | "help"
  | "limits"
  | "briefing"
  | "why"
  | "sales.total"
  | "sales.item"
  | "sales.top"
  | "sales.compare"
  | "sale.record"
  | "stock.level"
  | "stock.low"
  | "stock.reorder"
  | "stock.purchase"
  | "stock.soldout"
  | "stock.season"
  | "stock.count"
  | "price.get"
  | "price.set"
  | "item.add"
  | "pay.list"
  | "pay.check"
  | "cust.lapsed"
  | "cust.info"
  | "cust.top"
  | "udhaar.get"
  | "udhaar.list"
  | "udhaar.add"
  | "udhaar.pay"
  | "udhaar.remind"
  | "order.read"
  | "day.close"
  | "undo.last"
  | "log.list"
  | "expense.add"
  | "expense.list"
  | "note.add"
  | "note.list"
  | "note.done"
  | "owe.add"
  | "owe.pay"
  | "owe.list"
  | "sum"
  | "profit"
  | "loss.add"
  | "loss.list"
  | "expiry.add"
  | "expiry.list"
  | "staff.add"
  | "staff.leave"
  | "staff.list"
  | "home.take"
  | "shop.health"
  | "shop.stuck"
  | "shop.quiet"
  | "shop.rivals"
  | "many"
  | "settings.lang"
  | "settings.speed"
  | "settings.voice"
  | "confirm.yes"
  | "confirm.no"
  | "unknown";

export const INTENTS: IntentId[] = [
  "greet", "thanks", "smalltalk", "help", "limits", "briefing", "why", "sales.total", "sales.item", "sales.top", "sales.compare",
  "sale.record", "stock.level", "stock.low", "stock.reorder", "stock.purchase", "stock.soldout", "stock.season", "stock.count", "price.get",
  "price.set", "item.add", "pay.list", "pay.check", "cust.lapsed", "cust.info", "cust.top", "udhaar.get", "udhaar.list", "udhaar.add",
  "udhaar.pay", "udhaar.remind", "order.read", "day.close", "undo.last", "log.list", "expense.add", "expense.list", "note.add", "note.list", "note.done", "owe.add", "owe.pay", "owe.list", "sum", "profit", "loss.add", "loss.list",
  "expiry.add", "expiry.list", "staff.add", "staff.leave", "staff.list", "home.take", "shop.health", "shop.stuck", "shop.quiet", "shop.rivals", "many",
  "settings.lang", "settings.speed", "settings.voice", "confirm.yes", "confirm.no", "unknown",
];

export type ItemRef = {
  ids: string[];
  group?: string;
  word: string;
  start: number;
  end: number;
  score: number;
  qty?: number;
  /** The figure as it was spoken: "eggs to 210" is a price, not 210 eggs. */
  said?: number;
  /** Unit the owner said, when it differs from the item's own. */
  unit?: string;
  /** Goods that aren't on this shop's list, by the name to show. They leave `items` once the sentence is understood. */
  missing?: string;
};

export type { NumberRef } from "./numbers.ts";

export type Entities = {
  /** How a delivery was paid for, as told or as answered. */
  bill?: Settled;
  items: ItemRef[];
  /** Asked what has been written in the books, and perhaps by whom. */
  written?: Written;
  /** "Gupta ji ne kitna diya?", "kab diya tha?": what they have paid, not what they owe. */
  paidBack?: boolean;
  /** Money came in, and nobody was named. */
  unnamed?: boolean;
  /** "500 ka saamaan liya, 200 diye, baaki udhaar": the whole, and what was paid at once. */
  partly?: { total?: number; paid: number };
  /** One figure is wanted: how many bills or people, what the goods are worth, the biggest payment, what a customer bought, when they last paid. */
  tally?: "bills" | "people" | "worth" | "top" | "bought" | "last";
  /** Asked about one part of the day's money: the cash, the udhaar given, or the udhaar that came back. */
  part?: "cash" | "lent" | "back";
  /** The cash in the box itself was asked about. */
  box?: boolean;
  /** What somebody still owes, as the owner tells it: "Gupta ji ka 500 baaki hai". */
  owes?: number;
  /** `money` is what the whole day took, not what is in the box. */
  takings?: boolean;
  customer?: { id: string; word: string; score: number; start: number; end: number };
  customerOptions?: string[];
  /** The name as said, when it is close to a known customer but may be someone else. */
  maybeNew?: string;
  newName?: string;
  supplier?: string;
  season?: string;
  /** A festival this shop type has no list for. */
  festival?: string;
  numbers: NumberRef[];
  money?: number;
  date?: { cue: DateCue | "weekday"; weekday?: number };
  lang?: LangCode;
  tone?: "polite" | "firm";
  speed?: "slower" | "faster";
  voice?: "on" | "off";
  cashBack?: boolean;
  slow?: boolean;
  more?: boolean;
  /** What follows the customer's name: "ko" (to them), "ne" (by them) or "se" (from them). */
  caseMark?: "to" | "by" | "from";
  /** Which way the money went: out as udhaar, or in as money paid back. */
  way?: "out" | "in";
  /** Nothing in the sentence says which way, so the owner is asked. */
  wayUnsure?: boolean;
  /** The one kind of expense a question is about. */
  about?: About;
  /** What the money was spent on, for an expense. */
  spentOn?: string;
  /** A word that looks like an item name but isn't known in this shop. */
  unknownItem?: string;
  /** Goods named with a quantity that the shop doesn't list: "2 crocin". */
  strays?: Stray[];
  /** Goods to put on the list. */
  fresh?: Fresh[];
  /** What a listed thing is bought at, and for how many: "Maggi ka carton 576 mein aata hai". */
  cost?: number;
  per?: { n: number; unit: string };
  /** "Add Ramlal 250": a thing and its price, or a person after all. */
  either?: boolean;
  /** People asked for goods the shop didn't have, said on its own and not in a closing note. */
  wanted?: boolean;
  /** Closing note: items people asked for, by position in `items`. */
  asked?: number[];
  soldout?: number[];
  /** Something to remember, and the day and time it is for. */
  note?: { kind: "todo" | "promise" | "keep"; text: string; on?: string; at?: string };
  /** The open note this sentence finishes. */
  noteId?: string;
  payee?: Payee;
  /** The day a supplier has to be paid by, or goods expire. */
  due?: string;
  expires?: string;
  why?: LossWhy;
  sum?: Sum;
  staff?: string;
  pay?: "advance" | "salary";
  leave?: number;
  /** Money or goods for the family. */
  home?: boolean;
  /** Goods to give back to the supplier. */
  back?: boolean;
  /** A reminder asked for everyone at once. */
  everyone?: boolean;
  /** Tomorrow's sale: an estimate, not a record. */
  expected?: boolean;
  /** "Cash mein kya bika?": money doesn't say which goods. */
  cashGoods?: boolean;
  /** "Which earns the most?" */
  top?: boolean;
};

export type Parse = {
  text: string;
  tokens: string[];
  lang: LangCode;
  script: Script;
  intent: IntentId;
  confidence: number;
  area?: Area;
  areaScores: Partial<Record<Area, number>>;
  ent: Entities;
  question: boolean;
  followup: boolean;
  backref: boolean;
  /** The sentence as the intent model sees it. */
  mask: string[];
  /** When it is a close call: what the owner may have meant, likeliest first. */
  options?: IntentId[];
  /** It corrects the open draft rather than saying something new. */
  fix?: boolean;
  /** A number was said that found no place in the answer. */
  spare?: boolean;
};

/** What the assistant is waiting for: "How much, for Rao ji?" */
export type Await = {
  intent: IntentId;
  need: "amount" | "item" | "customer" | "qty" | "date" | "text" | "supplier";
  customer?: string;
  newName?: string;
  items?: ItemRef[];
  /** The word the owner used that the shop doesn't know yet. */
  word?: string;
  /** The question to answer once the word is known. */
  then?: string;
  /** What that question was about. */
  was?: IntentId;
  /** What was already understood. */
  ent?: Partial<Entities>;
};

export type Context = {
  /** Language of the last message, for replies like "340" that show no language. */
  lang?: LangCode;
  lastIntent?: IntentId;
  lastItems?: string[];
  lastCustomer?: string;
  lastSupplier?: string;
  lastDate?: Entities["date"];
  lastPayment?: string;
  /** Which of the two "uska" more likely means. */
  lastSubject?: "item" | "customer";
  /** The open draft, and what was said for it. */
  pending?: { intent: IntentId; ent: Entities };
  await?: Await;
  /** The last total worked out, so "500 diye" right after it gives the change. */
  lastTotal?: number;
  /** The goods in that total, so "Sharma ji ke khate mein" can put them down as they are. */
  lastBill?: ItemRef[];
  /** Everything said and not yet saved, one line each. */
  sheet?: SheetLine[];
  /** Goods named in the talk and not saved yet. */
  fresh?: Item[];
  /** A list of names and amounts that didn't say which way: what it says once "udhaar" or "wapas mile" is answered. */
  ways?: { given: string; paid: string };
  /** "Which one?" was asked, and these were offered. `line` is the unfinished line on the sheet it is about. */
  choose?: { options: Choice[]; intent: IntentId; text: string; speak: string; line?: string };
};

/* ───────── shop index ───────── */

type Alias = {
  /** Numbers in the item's name, and how much it earns, to choose between sizes. */
  sizes?: string[][];
  worth: number; kind: "item" | "group"; id: string; words: string[]; keys: string[] };
type NameEntry = { id: string; words: string[]; keys: string[]; generic: boolean[] };

export type ShopIndex = {
  /** Every word of an item's full name, and the count in brackets: "Eggs (tray of 30)" → "30". */
  full: Record<string, { words: Set<string>; count?: string }>;
  aliases: Alias[];
  customers: NameEntry[];
  suppliers: { id: string; phrases: { words: string[]; keys: string[]; weak: boolean }[] }[];
  seasons: { id: string; words: string[][] }[];
  groups: Record<string, string[]>;
  /** Numbers printed in each item's name. */
  sizes: Map<string, string[][]>;
  /** Goods the owner added, found by any part of their name. */
  own: OwnIndex;
  /** What this kind of shop usually keeps and this one doesn't list. */
  unticked: () => ShopIndex | undefined;
  /** Every word that names something in this shop, spelt exactly. */
  exact: Set<string>;
  /** Close enough to such a word, or to a customer's name. */
  known: (w: string) => boolean;
  person: (w: string) => boolean;
  /** How the customers are called, for names like "Flat 302" and "Pinky ki mummy". */
  people: Person[];
  look: Look;
};

const NAME_STRIP = new Set(["pages", "page", "sheets", "loose", "per", "inch", "of", "the", "and", "with", "pcs", "pc"]);
const WEAK_SUPPLIER = new Set(["salesman", "distributor", "wholesaler", "agent", "van", "wala", "dealer", "stockist", "vendor", "wholesale", "market", "bazaar"]);

function nameWords(name: string): string[] {
  const bare = name.replace(/\([^)]*\)/g, " ").replace(/₹\s*\d+/g, " ");
  return tokenize(bare).filter((w) => !/^\d+([./]\d+)?$/.test(w) && !UNIT_WORDS[w] && !NAME_STRIP.has(w) && w.length > 1);
}

const keysOf = (words: string[]) => words.map((w) => phon(w));

/** Numbers that are part of an item's name: "Atta 5 kg" → [["5","kg"]], "Notebook 172 pages" → [["172","pages"]]. */
function sizesIn(name: string): string[][] {
  const toks = tokenize(name);
  const out: string[][] = [];
  for (let i = 0; i < toks.length; i++) {
    if (!/^\d+([./]\d+)?$/.test(toks[i])) continue;
    const unit = toks[i + 1];
    if (toks[i - 1] === "₹") out.push(["₹", toks[i]]);
    else out.push(unit && (UNIT_WORDS[unit] || NAME_STRIP.has(unit) || /^[a-z]{1,3}$/.test(unit)) ? [toks[i], unit] : [toks[i]]);
  }
  return out;
}
const PACK_BASE: Record<string, [string, number]> = { kg: ["w", 1000], g: ["w", 1], l: ["v", 1000], ml: ["v", 1] };
const amountOf = (v: number, unit: string | undefined): { fam: string; v: number } | undefined => {
  const b = unit ? PACK_BASE[unit] : undefined;
  return b ? { fam: b[0], v: v * b[1] } : undefined;
};
/** What one pack holds, in grams or millilitres: "Amul Butter 100 g" → 100 g. */
export function packSize(name: string): { fam: string; v: number } | undefined {
  for (const [n, u] of sizesIn(name)) {
    const a = amountOf(Number(n), UNIT_WORDS[u ?? ""]?.unit);
    if (a) return a;
  }
  return undefined;
}

/* ───────── endings joined to words ─────────
   Marathi and Gujarati write "of", "to" and "by" onto the word: "साखरेचा", "ગુપ્તાજીનું". Cut them off
   when what is left is something this shop or the word lists know. */
const ENDINGS: [string, string][] = (
  [
    ["ंच्याकडून", "कडून"], ["ांकडून", "कडून"], ["ंकडून", "कडून"], ["च्याकडून", "कडून"], ["ाकडून", "कडून"], ["कडून", "कडून"],
    ["ांसाठी", "साठी"], ["ंसाठी", "साठी"], ["ासाठी", "साठी"], ["साठी", "साठी"], ["ांबद्दल", "बद्दल"], ["ंबद्दल", "बद्दल"], ["बद्दल", "बद्दल"],
    ["ांच्या", "च्या"], ["ंच्या", "च्या"], ["ाच्या", "च्या"], ["च्या", "च्या"], ["ांकडे", "कडे"], ["ंकडे", "कडे"], ["कडे", "कडे"],
    ["ांना", "ला"], ["ंना", "ला"], ["ांनी", "ने"], ["ंनी", "ने"], ["ांचा", "चा"], ["ांची", "ची"], ["ांचे", "चे"], ["ांचं", "चे"], ["ंचा", "चा"], ["ंची", "ची"], ["ंचे", "चे"], ["ंचं", "चे"],
    ["ाचा", "चा"], ["ाची", "ची"], ["ाचे", "चे"], ["ाचं", "चे"], ["ेचा", "चा"], ["ेची", "ची"], ["ेचे", "चे"], ["ेचं", "चे"], ["चा", "चा"], ["ची", "ची"], ["चे", "चे"], ["चं", "चे"],
    ["ाला", "ला"], ["ला", "ला"], ["ाने", "ने"], ["ने", "ने"], ["नी", "ने"],
    ["પાસેથી", "પાસેથી"], ["માટે", "માટે"], ["નું", "નું"], ["નો", "નો"], ["ની", "ની"], ["ના", "ના"], ["ને", "ને"], ["માં", "માં"], ["થી", "થી"], ["એ", "એ"],
  ] as [string, string][]
).sort((a, b) => b[0].length - a[0].length);
const NAME_ENDINGS = ["साहब", "भाई", "भाऊ", "ताई", "जी", "સાહેબ", "ભાઈ", "બેન", "જી", "bhai", "sahab", "ben", "ji"];

function splitEndings(toks: string[], idx: ShopIndex): string[] {
  const out: string[] = [];
  const known = (w: string) => HONORIFICS.has(w) || VOCAB.has(w) || NUMBER_WORDS[w] !== undefined || idx.known(w);
  for (const t of toks) {
    // "શાહ બેને": by ben, though cut elsewhere it would be "to two".
    const sister = /^(.{2,}?)?(બેન|બહેન)(ે|ને)$/.exec(t);
    if (sister) {
      out.push(...(sister[1] ? [sister[1]] : []), sister[2], sister[3] === "ને" ? "ને" : "એ");
      continue;
    }
    // "आलेची किंमत": आले is ginger here, though alone it also means "came".
    const of = /^(.{2,})(ची|चा|चे|च्या|चं|નો|ની|નું|ના)$/.exec(t);
    if (of && idx.exact.has(of[1]) && !idx.exact.has(t)) {
      out.push(of[1], of[2]);
      continue;
    }
    if (t.length < 3 || idx.exact.has(t) || common().has(t) || HONORIFICS.has(t) || VOCAB.has(t) || STOP.has(t) || NUMBER_WORDS[t] || STEMS.some((x) => x.length > 2 && t.startsWith(x))) {
      out.push(t);
      continue;
    }
    let parts: string[] | undefined;
    // "अमूलवाल्याकडून", "અમૂલવાળા": the Amul man.
    const man = /^(.{2,}?)(वाल्या|वाला|वाले|वाली|વાળા|વાળો|વાળી)(कडून|ला|ने|चा|ची|चे|चं|च्या|ને|એ|નો|ની|નું|ના)?$/.exec(t);
    if (man && known(man[1])) {
      out.push(man[1], man[2] === "वाल्या" ? "वाले" : man[2]);
      if (man[3]) out.push(man[3]);
      continue;
    }
    // "સૈલૂને": by the salon ("સૈલૂન" and "એ"), not to it.
    if (t.length > 4 && t.endsWith("ને") && idx.person(t.slice(0, -1)) && !idx.person(t.slice(0, -2))) {
      out.push(t.slice(0, -1), "એ");
      continue;
    }
    const cut = unjoin(t);
    // "मेहताने" is Mehta and "ने", though "मेहत" would do as well.
    if (cut && givenName(cut.name) && idx.person(cut.name)) parts = [cut.name, /[\u0a80-\u0aff]/.test(t) ? (cut.mark === "to" ? "ને" : "એ") : { to: "ला", by: "ने", from: "कडून" }[cut.mark]];
    else if (/[\u0900-\u097f\u0a80-\u0aff]/.test(t)) {
      for (const [end, tail] of ENDINGS) {
        if (!t.endsWith(end) || t.length - end.length < 2) continue;
        const stem = t.slice(0, -end.length);
        const name = NAME_ENDINGS.find((n) => stem.length > n.length + 1 && stem.endsWith(n));
        // "डाळी" → "डाळ", "पेना" → "पेन": Marathi bends the stem before the ending.
        const bent = [stem, stem.replace(/[ाीेि]$/, "")].find((x) => x.length >= 2 && (known(x) || (out.length > 0 && NAME_TAIL.has(x))));
        if (bent) parts = [bent, tail];
        else if (name) parts = [stem.slice(0, -name.length), name, tail];
        if (parts) break;
      }
    }
    if (!parts) {
      // "guptaji", "गुप्ताजी".
      const name = NAME_ENDINGS.find((n) => t.length > n.length + 2 && t.endsWith(n));
      if (name && idx.person(t.slice(0, -name.length))) parts = [t.slice(0, -name.length), name];
      // "guptane", "raoko".
      const tail = /^([a-z]{4,}?)(ne|ko|ka|ki|ke|se|na|ni|nu)$/.exec(t);
      if (!parts && tail && idx.person(tail[1])) parts = [tail[1], tail[2]];
    }
    out.push(...(parts ?? [t]));
  }
  return out;
}

export function buildIndex(s: ShopData): ShopIndex {
  const aliases: Alias[] = [];
  const seen = new Set<string>();
  const add = (kind: Alias["kind"], id: string, phrase: string, raw = false) => {
    const words = raw ? tokenize(phrase) : nameWords(phrase);
    if (!words.length) return;
    const k = `${kind}:${id}:${words.join(" ")}`;
    if (seen.has(k)) return;
    seen.add(k);
    aliases.push({ kind, id, words, keys: keysOf(words), sizes: kind === "item" ? sizes.get(id) : undefined, worth: worth.get(id) ?? 0 });
  };
  const sizes = new Map(s.items.map((it) => [it.id, sizesIn(it.name)]));
  const worth = new Map(s.items.map((it) => [it.id, it.rate * it.price]));
  const packed = new Set(s.pack.items.map((i) => i.id));
  const mine = s.items.filter((i) => !packed.has(i.id));
  const own = ownIndex(mine, (w) => w.length < 2 || STOP.has(w) || !!UNIT_WORDS[w] || NAME_STRIP.has(w) || MONEY.has(w) || HONORIFICS.has(w) || !!NUMBER_WORDS[w] || common().has(w));
  for (const it of s.items) {
    if (packed.has(it.id)) add("item", it.id, it.name);
    for (const a of it.aliases) add("item", it.id, a, true);
    for (const l of Object.values(it.local ?? {})) if (l) add("item", it.id, l, true);
  }
  const groups: Record<string, string[]> = {};
  for (const [g, words] of Object.entries(s.pack.groups)) {
    const ids = s.items.filter((i) => i.group === g).map((i) => i.id);
    if (!ids.length) continue;
    groups[g] = ids;
    for (const w of words) add("group", g, w, true);
  }
  const suppliers = s.suppliers.map((sp: Supplier) => ({
    id: sp.id,
    phrases: [sp.name, sp.deva, ...sp.aliases].map((p) => {
      const words = tokenize(p).filter((w) => !STOP.has(w) || WEAK_SUPPLIER.has(w));
      return { words, keys: keysOf(words), weak: words.every((w) => WEAK_SUPPLIER.has(w)) };
    }),
  }));
  const wares = new Set([...aliases.flatMap((x) => x.words), ...own.words.keys()]);
  const sellers = new Set(suppliers.flatMap((x) => x.phrases.flatMap((ph) => ph.words)));
  const sellersByEar = new Set([...sellers].map(phon));
  const helpers = new Set(s.staff.flatMap((x) => tokenize(x.name)));
  const look: Look = { plain, goods: (w) => wares.has(w), supplier: (w) => sellers.has(w), sells: (k) => sellersByEar.has(k), helper: (w) => helpers.has(w) };
  const calls = (c: Customer) => [c.name, c.deva, ...(c.aliases ?? [])].filter((x): x is string => !!x);
  const customers: NameEntry[] = s.customers.map((c: Customer) => {
    // Of "Auto wala Ramesh" only Ramesh is a name; of "Flat 302" nothing is.
    const words = calls(c).flatMap((x) => ownWords(x, look) ?? tokenize(x.replace(/[()]/g, " "))).filter((w) => !HONORIFICS.has(w) && !/^\d+$/.test(w) && w.length > 1);
    return { id: c.id, words, keys: keysOf(words), generic: words.map((w) => GENERIC_NAME.has(w)) };
  });
  const folk = s.customers.map((c) => shapeOf(c.id, calls(c), look));
  const seasons = s.pack.seasons.map((se) => ({ id: se.id, words: se.words.map((w) => tokenize(w)) }));
  const words = new Map<string, string>();
  for (const a of aliases) a.words.forEach((w, i) => words.set(w, a.keys[i]));
  for (const [w, { key }] of own.words) words.set(w, key);
  const people = new Map<string, string>();
  for (const c of customers) c.words.forEach((w, i) => people.set(w, c.keys[i]));
  for (const sp of suppliers) for (const ph of sp.phrases) ph.words.forEach((w, i) => words.set(w, ph.keys[i]));
  for (const se of seasons) for (const ph of se.words) for (const w of ph) words.set(w, phon(w));
  const near = (m: Map<string, string>, w: string) => {
    if (m.has(w)) return true;
    const k = phon(w);
    for (const [x, key] of m) if (tokScore(w, k, x, key) >= 0.8) return true;
    return false;
  };
  const listed = new Set(s.items.map((i) => i.id));
  let others: ShopIndex | null | undefined;
  const unticked = () => {
    if (others === undefined) {
      const rest = s.pack.items.filter((i) => !listed.has(i.id) && !i.service);
      others = rest.length ? buildIndex({ ...s, items: rest, byId: Object.fromEntries(rest.map((i) => [i.id, i])), customers: [], suppliers: [] }) : null;
    }
    return others ?? undefined;
  };
  const full: ShopIndex["full"] = {};
  for (const it of s.items) full[it.id] = { words: new Set(tokenize(it.name)), count: /\((?:[^()]*\D)?(\d+)\s?[a-z]{0,2}\)/.exec(it.name)?.[1] };
  return {
    aliases,
    customers,
    suppliers,
    seasons,
    groups,
    sizes,
    own,
    unticked,
    full,
    exact: new Set([...words.keys(), ...people.keys()]),
    known: (w) => near(words, w) || near(people, w),
    person: (w) => near(people, w),
    people: folk,
    look,
  };
}

/* ───────── token matching ───────── */

const singulars = new Map<string, string>();
/** "photocopies" → "photocopy", "boxes" → "box". */
function singular(t: string): string {
  let x = singulars.get(t);
  if (x === undefined) {
    x = !/^[a-z]{4,}s$/.test(t) || t.endsWith("ss") ? t : t.endsWith("ies") ? `${t.slice(0, -3)}y` : /(s|x|ch|sh)es$/.test(t) ? t.slice(0, -2) : t.slice(0, -1);
    if (singulars.size > 4000) singulars.clear();
    singulars.set(t, x);
  }
  return x;
}
const bones = (k: string) => k.replace(/[aeiou]/g, "");

/** How well a word fits a name. Kept per word: one breath asks for the same ones again and again. */
const fitted = new Map<string, Map<string, number>>();
function tokScore(tok: string, key: string, word: string, wkey: string): number {
  if (tok === word) return 1;
  let m = fitted.get(tok);
  if (!m) {
    if (fitted.size > 300) fitted.clear();
    fitted.set(tok, (m = new Map()));
  }
  let v = m.get(word);
  if (v === undefined) m.set(word, (v = fit(tok, key, word, wkey)));
  return v;
}
function fit(tok: string, key: string, word: string, wkey: string): number {
  if (tok === word || (tok.charCodeAt(0) >= 0x900 && word.charCodeAt(0) >= 0x900 && toDeva(tok) === toDeva(word))) return 1;
  // Everyday words count only when they match exactly: "nahi" is not "dahi".
  if (word.length <= 2 || tok.length <= 2 || common().has(tok)) return 0;
  if (singular(tok) === singular(word)) return 0.97;
  if (word.length <= 3) return 0;
  if (key === wkey && wkey.length >= 3) return 0.93;
  // One slip is allowed in longer words. In short ones only a vowel may differ: "Sharma" is not "Surf".
  if (wkey.length >= 4 && key.length >= 4) {
    const d = lev(key, wkey, 2);
    const long = Math.min(key.length, wkey.length) >= 5;
    if (d === 1 && key[0] === wkey[0] && (long || bones(key) === bones(wkey))) return 0.82;
    if (d === 2 && wkey.length >= 8 && key[0] === wkey[0]) return 0.72;
  }
  // "kele" and "kela", "samose" and "samosa".
  if (wkey.length === 3 && key.length === 4 && key.startsWith(wkey) && /[aeiou]$/.test(key)) return 0.82;
  return 0;
}

/** Phrase cue match: words in order, up to two other words between them. */
function phraseAt(toks: string[], words: string[]): number {
  if (!words.length) return -1;
  const first = (t: string, w: string) => (w.endsWith("*") ? w.length > 2 && t.startsWith(w.slice(0, -1)) : t === w);
  for (let i = 0; i < toks.length; i++) {
    if (!first(toks[i], words[0])) continue;
    let pos = i;
    let ok = true;
    for (let k = 1; k < words.length; k++) {
      let found = -1;
      for (let j = pos + 1; j <= Math.min(toks.length - 1, pos + 3); j++)
        if (first(toks[j], words[k])) {
          found = j;
          break;
        }
      if (found < 0) {
        ok = false;
        break;
      }
      pos = found;
    }
    if (ok) return i;
  }
  return -1;
}

const cueCache = new Map<string, string[]>();
const cueWords = (cue: string) => {
  let w = cueCache.get(cue);
  if (!w) {
    w = normalize(cue.replace(/\*$/, "")).split(" ").filter(Boolean);
    if (cue.endsWith("*")) w[w.length - 1] += "*";
    cueCache.set(cue, w);
  }
  return w;
};

/* A list of cues is sorted by first word once, so a sentence only meets the few that could fit it. */
type CueList = { by: Map<string, string[][]>; open: string[][] };
const lists = new WeakMap<string[], CueList>();
function listOf(cues: string[]): CueList {
  let l = lists.get(cues);
  if (!l) {
    l = { by: new Map(), open: [] };
    for (const c of cues) {
      const w = cueWords(c);
      if (!w.length) continue;
      if (w[0].endsWith("*")) l.open.push(w);
      else if (l.by.has(w[0])) l.by.get(w[0])!.push(w);
      else l.by.set(w[0], [w]);
    }
    lists.set(cues, l);
  }
  return l;
}

/** Total weight of the cues found; longer phrases count for more. */
function cueScore(toks: string[], cues: string[]): number {
  const l = listOf(cues);
  let s = 0;
  const met = (w: string[]) => {
    if (w.length === 1 ? !w[0].endsWith("*") || phraseAt(toks, w) >= 0 : phraseAt(toks, w) >= 0) s += 1 + 0.75 * (w.length - 1);
  };
  toks.forEach((t, i) => {
    const ws = l.by.get(t);
    if (ws && toks.indexOf(t) === i) ws.forEach(met);
  });
  l.open.forEach(met);
  return s;
}

export function hasCue(toks: string[], cues: string[]): boolean {
  const l = listOf(cues);
  for (const t of toks) {
    const ws = l.by.get(t);
    if (ws?.some((w) => w.length === 1 || phraseAt(toks, w) >= 0)) return true;
  }
  return l.open.some((w) => phraseAt(toks, w) >= 0);
}

/* ───────── language ───────── */

/** Hindi words that turn up in plain English shop talk. */
const LOAN = new Set(["udhaar", "udhar", "bhai", "khata", "maal", "kilo", "namaste", "dahi", "aata", "tel", "daal", "to", "me", "bas"]);
const MR_ENDING = /(च्या|ची|चे|चं|चा|ंना|ंनी|साठी|कडून|लं|लंय|तोय|तेय|तोस|तात|णार|लेत|लाय|ल्या|तोय|तेय|ऊन)$/;

export function detectLang(text: string, toks: string[], prev?: LangCode): { lang: LangCode; script: Script } {
  let script = mainScript(text);
  if (script === "latin") {
    // "Anchor Switch 6 A કેટલું બાકી છે": the grammar decides, not the brand name.
    const indic = toks.filter((t) => t.charCodeAt(0) >= 0x900);
    if (indic.length && indic.length >= toks.filter((t) => MARKERS.en.has(t)).length) script = mainScript(indic.join(" "));
  }
  const letters = /\p{L}/u.test(text);
  if (!letters) return { lang: prev ?? "en", script };
  switch (script) {
    case "gujr":
      return { lang: "gu", script };
    case "taml":
      return { lang: "ta", script };
    case "telu":
      return { lang: "te", script };
    case "beng":
      return { lang: "bn", script };
    case "knda":
      return { lang: "kn", script };
    case "mlym":
      return { lang: "ml", script };
    case "guru":
      return { lang: "pa", script };
    case "deva": {
      let mr = 0;
      let hi = 0;
      for (const t of toks) {
        if (MARKERS.mrDeva.has(t)) mr++;
        else if (t.length > 3 && MR_ENDING.test(t)) mr += 0.8;
        if (MARKERS.hiDeva.has(t)) hi++;
      }
      // A closing "का?" is Marathi's question word; in the middle it is Hindi's "of".
      if (toks.at(-1) === "का" && toks.length > 1) {
        mr += 1;
        hi -= 1;
      }
      // "ळ" is written in Marathi, hardly ever in Hindi.
      if (/ळ/.test(text)) mr += 0.6;
      if (toks.at(-1) === "कर" && toks.length > 1) mr += 0.7;
      if (mr === hi) return { lang: prev === "mr" ? "mr" : "hi", script };
      return { lang: mr > hi ? "mr" : "hi", script };
    }
    default: {
      let hg = 0;
      let en = 0;
      let mr = 0;
      let gu = 0;
      for (const t of toks) {
        if (MARKERS.hinglish.has(t)) hg += LOAN.has(t) ? 0.4 : 1;
        if (MARKERS.en.has(t)) en++;
        if (MARKERS.mrLatn.has(t)) mr++;
        if (MARKERS.guLatn.has(t)) gu++;
      }
      if (mr >= 2 && mr > hg) return { lang: "mr", script };
      if (gu >= 2 && gu > hg) return { lang: "gu", script };
      if (hg > 0 && hg >= en * 0.6) return { lang: "hinglish", script };
      if (hg + en + mr + gu === 0 && prev) return { lang: prev, script };
      return { lang: "en", script };
    }
  }
}

/* ───────── entities ───────── */

/** "Gupta ji ko udhaar" after somebody else's 250 starts another entry; "Gupta ji ko" alone corrects the name. */
const ENTRY = new Set("udhaar udhar udhari credit khata khate jama उधार उधारी खाता खाते जमा ઉધાર ઉધારી ખાતું ખાતે જમા".split(" ").map((w) => normalize(w)));
/** Asking for something to be written down. */
const WRITE = new Set("write note add record put enter likho likh likhna likhiye likhdo likhlo daalo dalo daal chadhao jodo लिखो लिख लिखना लिखिए डालो जोड़ो लिहा लिही नोंदवा टाका લખો લખી ઉમેરો નોંધો lakho liha".split(" ").map((w) => normalize(w)));
/** "My", which in Hindi and Gujarati sounds like a biscuit. */
const MINE = new Set(["meri", "मेरी", "મારી", "मारी", "mari", "મેરી"].map((w) => normalize(w)));
const OF_GOODS = new Set("gold गोल्ड ગોલ્ડ biscuit biscuits बिस्किट બિસ્કિટ ka ki ke का की के चा ची चे ની નો નું ના kitni kitna kitne कितनी कितना कितने किती કેટલી કેટલા kam कम कमी khatam खत्म ख़त्म संपली ખલાસ aayi आई आली આવી hai है आहे છે bachi बची wali वाली and aur और आणि અને".split(" ").map((w) => normalize(w)));
const GIVE = new Set(["do", "de", "dena", "dijiye", "diya", "diye", "दो", "दे", "देना", "दीजिए", "दिया", "दिए"]);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

function findItems(toks: string[], keys: string[], idx: ShopIndex, names?: Set<number>): ItemRef[] {
  type Hit = { a: Alias; start: number; end: number; score: number };
  const hits: Hit[] = [];
  /** Digits and single letters inside a name: "Reynolds 045 Pen", "Type-C Cable". */
  const filler = (t: string) => /^\d+([./]\d+)?$/.test(t) || /^[a-z₹]$/.test(t);
  const figure = (k: number) => /^\d/.test(toks[k] ?? "") || !!NUMBER_WORDS[toks[k] ?? ""];
  /** Marathi "आले" is ginger, and also "came": "20 कांदा आले", "कांदा 20 किलो आले", but "5 किलो आले" and "5 किलो आले आले". */
  const came = (i: number) => {
    if (i === 0 || !/^(aale|ale|आले)$/.test(toks[i]) || toks[i + 1] === toks[i]) return false;
    const n = UNIT_WORDS[toks[i - 1]] ? i - 2 : i - 1;
    if (!figure(n)) return toks.slice(0, i - 1).some((_, k) => figure(k));
    // "20 Mushroom 200 g आले": the size on the packet.
    if (/^(g|gm|gms|gram|ml|ग्रॅम|ग्राम|मिली)$/.test(toks[i - 1])) return toks.slice(0, n).some((_, k) => figure(k));
    return toks.slice(0, n).some((t) => !DATE_WORDS.has(t) && !STOP.has(t)) && !toks.slice(0, n).some((_, k) => figure(k));
  };
  const verb = (i: number) =>
    came(i) ||
    // "Daal do" means "put it in", not lentils.
    (/^(daal|dal|डाल)$/.test(toks[i]) && GIVE.has(toks[i + 1] ?? "")) ||
    // "12 ka aata hai" means "comes at 12", not flour, and "पडते" is no paste.
    (/^(aata|ata|aati|aate)$/.test(toks[i]) && /^(ka|ki|ke|mein|me|ko|la|rs|rupaye|rupees)$/.test(toks[i - 1] ?? "") && /\d/.test(toks[i - 2] ?? "")) ||
    /^(padt|पड़त|पडत)/.test(toks[i]) ||
    // "₹480 diye" means "gave", not oil lamps.
    (/^(diye|diya|diyo|दिए|दिये|दिया)$/.test(toks[i]) && i > 0) ||
    // "Kis cheez mein": which thing, not which cheese.
    (/^(cheez|chij|chiz|cheezein|चीज|चीजें|चीजों)$/.test(toks[i]) && /^(kis|kaunsi|konsi|kaun|har|koi|sab|kuch|yeh|ye|is|us|किस|कौनसी|कौन|हर|कोई|सब|कुछ|यह|ये|इस|उस|si|सी|bhi|भी)$/.test(toks[i - 1] ?? ""));
  const price = hasCue(toks, AREA_CUES.price);
  const asks = price || hasCue(toks, CUES.question);
  for (const h of ownHits(toks, keys, idx.own, { score: tokScore, one: singular, skip: verb, cue: (w) => VOCAB.has(w), asks, price }))
    if (!(names && (h.score < 0.93 || h.end - h.start === 1) && range(h.start, h.end).some((k) => names.has(k))))
      hits.push({ a: { kind: "item", id: h.id, words: toks.slice(h.start, h.end), keys: [], worth: h.worth }, start: h.start, end: h.end, score: h.score });
  for (let i = 0; i < toks.length; i++) {
    for (const a of idx.aliases) {
      const n = a.words.length;
      if (i + n > toks.length) continue;
      if (n === 1) {
        const t = toks[i];
        if (STOP.has(t) || UNIT_WORDS[t] || MONEY.has(t) || verb(i)) continue;
        if (MINE.has(t) && toks[i + 1] && !/^\d/.test(toks[i + 1]) && !/^\d/.test(toks[i - 1] ?? "") && !UNIT_WORDS[toks[i + 1]] && !OF_GOODS.has(toks[i + 1])) continue;
        // "Paav" is bread in a bakery, but "paav kilo" is a quarter.
        if (NUMBER_WORDS[t] && (t !== a.words[0] || UNIT_WORDS[toks[i + 1] ?? ""])) continue;
      }
      let s = 0;
      let at = i;
      let ok = true;
      for (let k = 0; k < n; k++) {
        // "20 33 W Charger": twenty of the 33 W one. A name with a figure of its own never has another inside.
        if (k > 0) for (let skip = 0; skip < 2 && at < toks.length && filler(toks[at]) && toks[at] !== a.words[k] && !(/^\d/.test(toks[at]) && a.words.some((x) => /^\d/.test(x))); skip++) at++;
        const m = at < toks.length ? tokScore(toks[at], keys[at], a.words[k], a.keys[k]) : 0;
        if (!m) {
          ok = false;
          break;
        }
        s += m;
        at++;
      }
      if (ok && names && s / n < 0.93 && Array.from({ length: at - i }, (_, k) => i + k).some((k) => names.has(k))) ok = false;
      if (ok) hits.push({ a, start: i, end: at, score: s / n });
    }
  }
  /** Where an item's own size sits next to a match: "Butter 500 g", "500 g wala butter", "₹10 Kurkure". */
  const sizeSpot = (h: Hit, sizes = h.a.sizes): [number, number] | undefined => {
    for (const size of sizes ?? []) {
      const [x, y] = size;
      // The 4 of "A4 paper" is in the name already.
      if (h.a.words.includes(x)) continue;
      for (let i = Math.max(0, h.start - 4); i <= Math.min(toks.length - 1, h.end + 2); i++) {
        if (x === "₹") {
          const shown = toks[i] === "₹" && toks[i + 1] === y;
          const said = toks[i] === y && (MONEY.has(toks[i + 1] ?? "") || /^(wal|वाल|વાળ)/.test(toks[i + 1] ?? ""));
          if (shown || said) return [i, i + 2];
        } else if (toks[i] === x) {
          const nx = toks[i + 1] ?? "";
          if (y ? singular(nx) === singular(y) || (UNIT_WORDS[nx] && UNIT_WORDS[nx].unit === UNIT_WORDS[y]?.unit) : i >= h.start && i <= h.end) return [i, i + (y ? 2 : 1)];
        }
      }
    }
    return undefined;
  };
  hits.sort((x, y) => y.end - y.start - (x.end - x.start) || y.score - x.score || Number(y.a.kind === "item") - Number(x.a.kind === "item") || x.a.words.length - y.a.words.length);
  const taken = new Set<number>();
  const refs: ItemRef[] = [];
  for (const h of hits) {
    let free = true;
    for (let k = h.start; k < h.end; k++) if (taken.has(k)) free = false;
    if (!free) continue;
    let ids = h.a.kind === "item" ? [h.a.id] : idx.groups[h.a.id];
    let [start, end] = [h.start, h.end];
    if (h.a.kind === "item") {
      // The same name in several sizes: take the size that was said, or all of them.
      const said = h.a.words.join(" ");
      const same = hits.filter((x) => x.a.kind === "item" && x.start === h.start && x.end === h.end && x.a.words.join(" ") === said && Math.abs(x.score - h.score) < 0.01);
      const sized = same.map((x) => ({ x, at: sizeSpot(x) })).filter((x) => x.at && !range(...x.at).some((k) => taken.has(k)));
      if (sized.length) {
        ids = [sized[0].x.a.id];
        const [a, b] = sized[0].at!;
        range(a, b).forEach((k) => taken.add(k));
        if (b >= start - 1 && a <= end + 1) [start, end] = [Math.min(start, a), Math.max(end, b)];
      } else if (same.length > 1) ids = [...new Set([...same].sort((x, y) => y.a.worth - x.a.worth).map((x) => x.a.id))];
    }
    else {
      // "172 page notebook": one of the notebooks, by its size.
      const sized = ids.map((id) => ({ id, at: sizeSpot(h, idx.sizes.get(id)) })).find((x) => x.at && !range(...x.at).some((k) => taken.has(k)));
      if (sized) {
        ids = [sized.id];
        const [a, b] = sized.at!;
        range(a, b).forEach((k) => taken.add(k));
        if (b >= start - 1 && a <= end + 1) [start, end] = [Math.min(start, a), Math.max(end, b)];
      }
    }
    // Another spelling of the same item overlapping this one: "Amul Dahi" and "dahi 1 kg".
    if (h.a.kind === "item")
      for (const x of hits) {
        if (x.a.kind !== "item" || !ids.includes(x.a.id) || x.start >= end || x.end <= start) continue;
        if (range(x.start, x.end).every((k) => !taken.has(k) || (k >= start && k < end))) [start, end] = [Math.min(start, x.start), Math.max(end, x.end)];
      }
    // "Eggs (tray of 30)", "A4 Paper (500)": the number belongs to the name.
    const full = h.a.kind === "item" && !idx.own.items.some((o) => o.id === ids[0]) ? idx.full[ids[0]] : undefined;
    // "Reynolds 045 kitne bache", "Classmate 172 ka rate": digits printed in the name.
    if (full && /^\d/.test(toks[end] ?? "") && full.words.has(toks[end]) && !taken.has(end) && (asks || /^0\d/.test(toks[end]))) end++;
    if (full?.count) {
      const at = toks.indexOf(full.count, end);
      if (at >= 0 && at <= end + 3 && range(end, at).every((k) => full.words.has(toks[k]) && !taken.has(k))) end = at + 1;
    }
    range(start, end).forEach((k) => taken.add(k));
    if (refs.some((r) => r.ids.join() === ids.join())) continue;
    refs.push({ ids, group: h.a.kind === "group" && ids.length > 1 ? h.a.id : undefined, word: toks.slice(h.start, h.end).join(" ").replace(/\b([a-z]) (?=\d)/g, "$1"), start, end, score: h.score });
  }
  // "Reynolds 045 pen": the word "pen" beside a pen adds nothing.
  return refs
    .filter((r) => !r.group || !refs.some((x) => !x.group && r.ids.includes(x.ids[0]) && r.start <= x.end + 1 && x.start <= r.end + 1))
    .sort((a, b) => a.start - b.start);
}

function findCustomer(toks: string[], keys: string[], idx: ShopIndex, used: Set<number>) {
  // "Flat 302", "Riya (Class 10)": found by how they are called, and folded into one word.
  for (let i = 0; i < toks.length; i++) {
    const c = used.has(i) ? undefined : called(toks[i]);
    const ids = c?.id ? [c.id] : (c?.ties ?? (c?.maybe ? [c.maybe] : []));
    if (ids.length) return { id: ids[0], word: toks[i], score: 1, start: i, end: i + 1, from: i, unsure: c!.maybe ? ([i, i + 1] as [number, number]) : undefined, exact: !c!.maybe, ties: ids };
  }
  // "અય્યરે" is Iyer with "by" on the end, not somebody of another name.
  const bent = toks.map((t, i) => (used.has(i) ? undefined : unjoin(t)?.name));
  const scores = idx.customers.map((c) => {
    let s = 0;
    let start = Infinity;
    let end = -1;
    let distinct = false;
    let exact = true;
    for (let i = 0; i < toks.length; i++) {
      if (used.has(i) || STOP.has(toks[i]) || HONORIFICS.has(toks[i])) continue;
      let m = 0;
      let at = -1;
      for (let k = 0; k < c.words.length; k++) {
        const v = Math.max(tokScore(toks[i], keys[i], c.words[k], c.keys[k]), bent[i] ? tokScore(bent[i]!, phon(bent[i]!), c.words[k], c.keys[k]) : 0);
        if (v > m) {
          m = v;
          at = k;
        }
      }
      if (at < 0) continue;
      s += c.generic[at] ? 0.5 * m : m;
      if (!c.generic[at]) distinct = true;
      if (m < 0.93) exact = false;
      start = Math.min(start, i);
      end = Math.max(end, i + 1);
    }
    return { id: c.id, s, start, end, distinct, exact };
  });
  const found = scores.filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s);
  if (!found.length) return undefined;
  const best = found[0];
  if (!best.distinct && found.filter((f) => !f.distinct).length > 1 && best.s < 1) return undefined;
  // "Took 2000 for home" is not about the care home.
  if (!best.distinct && toks.slice(best.start, best.end).every((t) => /^(home|ghar|house|shop|office|family)$/.test(t))) return undefined;
  const ties = found.filter((f) => Math.abs(f.s - best.s) < 0.05);
  // Extend over a following honorific: "Gupta ji".
  let end = best.end;
  while (HONORIFICS.has(toks[end] ?? "") || (end === best.end && HONORIFICS.has(unjoin(toks[end] ?? "")?.name ?? ""))) end++;
  // "Rakesh Patil" is not "Patel bhai", and "Rakesh Patel" may not be either: unknown words beside the name, or a near miss.
  const beside = (i: number) => i >= 0 && i < toks.length && !used.has(i) && plain(toks[i]) && !CASE_MARK.has(toks[i]) && !HONORIFICS.has(unjoin(toks[i])?.name ?? "");
  const joined = !best.exact || beside(best.start - 1) || beside(best.end);
  let a = best.start;
  let z = best.end;
  if (joined) {
    while (beside(a - 1) && best.start - a < 2) a--;
    while (beside(z) && z - best.end < 2) z++;
  }
  return { id: best.id, word: toks.slice(best.start, end).join(" "), score: Math.min(1, best.s), start: best.start, end: Math.max(end, z), from: a, unsure: joined ? ([a, z] as [number, number]) : undefined, exact: best.exact, ties: ties.map((t) => t.id) };
}

let commonWords: Set<string> | undefined;
/** Everyday words of all five languages: grammar, question words, verbs, dates, numbers, units. */
function common(): Set<string> {
  if (!commonWords) {
    commonWords = new Set([...VOCAB, ...STOP, ...Object.keys(NUMBER_WORDS), ...Object.keys(UNIT_WORDS), ...Object.values(MARKERS).flatMap((m) => [...m])].map((w) => normalize(w)));
    for (const w of EVERYDAY) commonWords.add(w);
  }
  return commonWords;
}
const EVERYDAY = "mangaya mangaye mangayi mangayee mangvaya mangvaye mangwaya mangwaye mangwayi mangao mangau mangva mangwa मंगाया मंगाए मंगाई मंगवाया मंगवाए मंगवाई मंगाओ मंगवाओ मागवला मागवले मागवली મંગાવ્યું મંગાવ્યા મંગાવ્યો મંગાવી saaman saamaan samaan saman samaanch सामान सामानाचं सामानाचा सामानाचे સામાન સામાનનો मेरी मेरा मेरे मेरो મારો મારી મારું મારા meri mera mere maro mari maru haal हाल હાલ hardly anyone anybody nobody कशात कशाचा कशामुळे phansa phansi phanse fansa fansi fanse fasa fase phasa atka atki atke toot toota tooti toote tuta tuti tute tut phoota phooti phoote phuta phute futla futli futle फंसा फंसी फंसे फसा फसे अटका अटकी अटके अडकले अडकला अडकलं फुटला फुटली फुटले तुटला तुटली तुटले टूटा टूटी टूटे टूट फूटा फूटी फूटे फूट ફસાયા ફસાયો ફસાયું અટક્યા અટક્યું તૂટ્યા તૂટ્યું તૂટી ફૂટ્યા ફૂટી munafa munaafa nafa मुनाफा नफा નફો kharab ख़राब खराब ખરાબ shutter शटर શટર पडेल पडतो पडली padel padshe પડશે પડે sampel संपेल bana banane banao banau banana bante banta बना बनाने बनाना बनाओ बनाऊं बनाए बनते बनवायचे बनवायचं બનાવવાના બનાવવા liye liya lagao lagaya wahi yahi phir fir abhi jab tab agar toh bas zara thoda thodi thode bilkul zaroor jaldi matlab waise aise kaise wapas saath baad pehle andar bahar upar neeche subah shaam raat dopahar mila mile milega chahiye hona hoga hogi honge raha rahi rahe karna karke karke dikha dikhao bhejo aana jaana gaya paas door lekar dekar about after before again always anything because been being both buy came come could every everything first found going gone good great help here into just keep kind know last late later let like little long look made make many maybe mean more most much must need never next nothing only other over people place please put quite really right said same see send since some something soon still such sure take tell than thank that their them then there these they thing think this those through time today together too took under until upon used very want was well went were what when where which while who will with work would write yes yet your".split(" ");

const single = (lists: string[][]) => lists.flat().filter((c) => !c.includes(" ")).map((c) => normalize(c.replace("*", "")));
/** Every single word the brain already gives a meaning to. */
const VOCAB = new Set([
  ...single(Object.values(AREA_CUES)),
  ...Object.values(AREA_CUES).flat().filter((c) => c.includes(" ")).flatMap((c) => normalize(c).split(" ")),
  ...single(Object.values(CUES)),
  ...Object.values(CUES).flat().filter((c) => c.includes(" ")).flatMap((c) => normalize(c).split(" ")),
  ...DATE_CUES.flatMap(([, p]) => p.flatMap((x) => normalize(x).split(" "))),
  ...WEEKDAYS.flat().map((w) => normalize(w)),
  ...LANG_NAMES.flatMap(([, p]) => p.flatMap((x) => normalize(x).split(" "))),
  ...[...YES, ...NO, ...BACKREF, ...FOLLOW].flatMap((x) => normalize(x).split(" ")),
]);
const STEMS = Object.values({ ...AREA_CUES, ...CUES }).flat().filter((c) => c.endsWith("*") && c.length > 4).map((c) => normalize(c.slice(0, -1)));

const plain = (t: string) =>
  t.length >= 2 && !/\d/.test(t) && !STOP.has(t) && !FIXING.has(t) && !VOCAB.has(t) && !NUMBER_WORDS[t] && NUMBER_MODS[t] === undefined && !UNIT_WORDS[t] && !MONEY.has(t) && !HONORIFICS.has(t) && !STEMS.some((x) => t.startsWith(x));

const CASE_MARK = new Set(["ka", "ki", "ke", "ko", "ne", "se", "pe", "par", "का", "की", "के", "को", "ने", "से", "पर", "चा", "ची", "चे", "च्या", "ला", "नी", "कडून", "यांना", "यांनी", "यांचे", "નું", "ની", "ના", "ને", "એ", "પાસે", "પાસેથી", "nu", "ni", "na"]);
/* "Light ka bill", "pani ka bill": a bill to pay, never the bulbs or the bottles on the shelf. */
const SUPPLY = /^(light|lite|lait|bijli|vij|veej|electric|electricity|power|pani|water|gas|phone|telephone|internet|net|wifi|broadband|लाइट|लाईट|बिजली|वीज|पानी|पाणी|गैस|गॅस|फोन|फ़ोन|इंटरनेट|नेट|વીજળી|લાઇટ|લાઈટ|પાણી|ગેસ|ફોન|ઇન્ટરનેટ|નેટ)$/;
const BILL = /^(bill|bil|bills|बिल|બિલ)$/;
/* Marathi and Gujarati often join the case ending to the name: "रावांना", "રમેશભાઈએ". */
const JOINED = (t: string) => {
  const cut = unjoin(t);
  // Plenty of other words end in "ने" and "ે".
  return /(यांचे|ांचे)$/.test(t) || (!!cut && (!/^(ने|ે)$/.test(cut.end) || givenName(cut.name)));
};

const showWord = (raw: string, tok: string) => {
  if (called(tok)) return tok;
  const w = raw.split(/\s+/).find((x) => normalize(x) === tok) ?? tok;
  const c = w.replace(/[^\p{L}\p{M}.]/gu, "").replace(/\.$/, "");
  return c.charAt(0).toUpperCase() + c.slice(1);
};

const TO_MARK = new Set(["ko", "को", "ला", "ને", "for", "to", "kade", "यांना"]);
const BY_MARK = new Set(["ne", "ने", "नी", "એ", "e", "यांनी"]);
const FROM_MARK = new Set(["se", "से", "कडून", "kadun", "પાસેથી", "pasethi", "from", "by"]);
const SOLD_WORD = /^(bika|bike|biki|bikey|becha|beche|bechi|sold|बिका|बिके|बिकी|बेचा|बेचे|बेची|विकला|विकले|विकली|વેચ્યું|વેચ્યા|વેચાયું|વેચાયા)$/;
const HOW_MUCH = /^(kitna|kitne|kitni|kab|when|कितना|कितने|कितनी|कब|किती|केव्हा|कधी|કેટલા|કેટલું|કેટલી|ક્યારે|ketla|ketlu|kyare|kiti|kadhi|kevha)$/;
const markOf = (tok: string | undefined, lang: LangCode): Entities["caseMark"] =>
  !tok ? undefined : lang === "gu" && tok === "ne" ? "to" : TO_MARK.has(tok) ? "to" : BY_MARK.has(tok) ? "by" : FROM_MARK.has(tok) ? "from" : undefined;

/** "I", "me", "both of them", "he": a person, and nobody's name. */
const somebody = (t: string) => nobodysName(t) || !!backMark(t);

/** A name the shop doesn't know yet: plain words before an honorific, a case marker or an udhaar verb. */
const DATE_WORD = /^(tarikh|tareekh|tareek|tarik|taarikh|taareekh|तारीख|तारखेला|तारखेपर्यंत|તારીખ|તારીખે)$/;
/** Second names that are words of their own elsewhere: "Ram Lal", "Hari Prasad". */
const NAME_TAIL = new Set(["lal", "laal", "singh", "kumar", "prasad", "das", "chand", "devi", "nath", "dev", "ram", "raj", "लाल", "सिंह", "सिंग", "कुमार", "प्रसाद", "दास", "चंद", "देवी", "नाथ", "देव", "राम", "राज", "લાલ", "સિંહ", "કુમાર", "પ્રસાદ", "દાસ", "ચંદ", "દેવી", "નાથ", "દેવ", "રામ", "રાજ"].map((w) => normalize(w)));

function findNewName(raw: string, toks: string[], used: Set<number>, lang: LangCode): { name: string; mark?: Entities["caseMark"]; start: number; titled?: boolean; whose?: boolean } | undefined {
  // "Flat 302", "Pinky ki mummy": nobody on the list is called that yet.
  const folded = toks.findIndex((x, i) => !used.has(i) && !!called(x) && !called(x)!.id);
  if (folded >= 0) {
    const lead = toks[folded - 1] ?? "";
    return { name: toks[folded], mark: called(toks[folded])!.by ?? markOf(toks[folded + 1], lang) ?? (lead === "from" || lead === "by" ? "from" : lead === "to" || lead === "for" ? "to" : undefined), start: folded, titled: true };
  }
  // "Safai wale ko 100 diye": work paid for, not a customer.
  if (toks.some((t, i) => WORK.test(t) && !used.has(i)) && !toks.some((x) => ON_CREDIT.test(x))) return undefined;
  // "5 tarikh ko denge": Tarikh is not a customer.
  if (toks.some((w, i) => i > 0 && DATE_WORD.test(w) && !used.has(i))) used = new Set([...used, ...toks.flatMap((w, i) => (DATE_WORD.test(w) ? [i] : []))]);
  for (let i = 0; i < toks.length; i++) {
    // "Ram Ram" is a greeting; "Ram Lal" is somebody.
    if (used.has(i) || somebody(toks[i]) || !(plain(toks[i]) || (NAME_TAIL.has(toks[i]) && toks[i + 1] !== toks[i] && NAME_TAIL.has(toks[i + 1] ?? "")))) continue;
    let e = i;
    while (e + 1 < toks.length && e - i < 2 && !used.has(e + 1) && !CASE_MARK.has(toks[e + 1]) && (plain(toks[e + 1]) || NAME_TAIL.has(toks[e + 1]))) e++;
    const nx = toks[e + 1] ?? "";
    const before = toks[i - 1] ?? "";
    const joined = JOINED(toks[e]);
    const ok = HONORIFICS.has(nx) || CASE_MARK.has(nx) || joined || i === 0 || ["for", "to", "from", "of", "by", "gave", "give", "lent", "paid"].includes(before);
    if (!ok) {
      i = e;
      continue;
    }
    const words = toks.slice(i, e + 1).map((t) => showWord(raw, t));
    const titled = HONORIFICS.has(nx);
    if (titled) words.push(raw.split(/\s+/).find((x) => normalize(x) === nx)?.replace(/[^\p{L}\p{M}]/gu, "") ?? nx);
    let name = words.join(" ");
    let mark = markOf(toks[titled ? e + 2 : e + 1], lang) ?? (before === "from" || before === "by" ? "from" : before === "to" || before === "for" ? "to" : undefined);
    const indic = /[\u0900-\u097f\u0a80-\u0aff]$/.test(name);
    const latinGu = lang === "gu" && /[a-z](ne|e)$/.test(toks[e]) && toks[e].length > 5;
    if (!mark && indic) {
      const cut = unjoin(words[words.length - 1]);
      if (cut) [mark, name] = [cut.mark, [...words.slice(0, -1), cut.name].join(" ")];
    } else if (!mark && latinGu) {
      const end = /(ne|e)$/.exec(name)![0];
      if (name.length - end.length >= 3) [mark, name] = [end === "ne" ? "to" : "by", name.slice(0, -end.length)];
    }
    // "રાહુલના 200", "राहुलचे 200", "Rahul's 200": whose, not who.
    const of = !mark && !titled && /^\d/.test(toks[e + 1] ?? "") ? (indic ? /^(.{4,})(ના|નો|ની|નું)$|^(.{3,})(चे|चा|ची|च्या|चं)$/ : /^(.{2,})(['’]s)$/).exec(indic ? name : (raw.split(/\s+/).find((x) => normalize(x) === toks[e] || normalize(x.replace(/['’]s$/, "s")) === toks[e]) ?? "")) : undefined;
    const whose = !!of;
    if (of) name = indic ? (of[1] ?? of[3]) : [...words.slice(0, -1), of[1]].join(" ");
    return name.length >= 2 ? { name, mark, start: i, titled, whose } : undefined;
  }
  return undefined;
}

const GAVE = / (diye|diya|dia|di|de|deke|gave|give|gives|paid|pay|pays|returned|repaid|sent|lent|lend|loaned|aapya|apya|aapyu|aapi|aape|दिए|दिये|दिया|दी|दे|दिले|दिला|दिली|देऊन|આપ્યા|આપ્યાં|આપ્યું|આપી|આપે|bheja|bheje|bhej|भेजे|भेजा|पाठवले|મોકલ્યા) /;
const TAKE = / (liya|liye|le|leke|took|takes|taken|take|bought|लिया|लिए|लिये|ले|घेतले|घेतला|घेतली|नेले|नेला|घेऊन|લીધા|લીધું|લીધી|લીધો|લઈ|lidhu|lidha|lidho|lai|ghetle|ghetla|nele) /;
const GET = / (mile|mila|mili|milya|received|receive|got|collected|recovered|aaye|aaya|aaya|मिले|मिला|मिळाले|मिळाली|आले|આવ્યા|મળ્યા|મળ્યું|malya|vasool|wasool|वसूल|વસૂલ) /;
const BACK = / (jama|chukaya|chukaye|chukayi|chukade|chuka|chukta|wapas|lauta|lautaye|clear|cleared|settled|repaid|returned|jamaa|जमा|चुकाए|चुका|चुकता|लौटाए|लौटा|वापस|परत|फेडले|જમા|ચૂકવ્યા|ચૂકવી|પાછા|chukavya) /;
const OWES = / (udhaar|udhar|udhari|credit|baaki|baki|khate|khata|owes|owe|lene|lena|उधार|उधारी|बाकी|खाते|खात्यात|खात्यावर|लेने|लेना|घ्यायचे|ઉધાર|ઉધારી|બાકી|ખાતે|ખાતામાં|લેવાના|levana) /;
export const backMark = (t: string): Entities["caseMark"] =>
  /^(usko|unko|use|unhe|unhein|isko|inko|him|her|them|उसको|उसे|उनको|उन्हें|इसको|त्याला|त्यांना|तिला|એને|તેને|તેમને|એમને)$/.test(t) ? "to"
  : /^(usne|unhone|isne|he|she|they|उसने|उन्होंने|इसने|त्याने|त्यांनी|तिने|એણે|તેણે|તેમણે|એમણે)$/.test(t) ? "by"
  : /^(usse|unse|isse|उससे|उनसे|इससे|त्याच्याकडून|त्यांच्याकडून)$/.test(t) ? "from" : undefined;

/** Of an answer such as "unhone diye", "maine diye", "Gupta ji ne", "સુરેશે", "he gave": did they give, or were they given? */
export function giver(toks: string[], lang: LangCode): Entities["caseMark"] {
  if (toks.some((t) => TO_ME.test(t))) return "by";
  const him = toks.map(backMark).find(Boolean);
  if (him) return him;
  if (toks.some((t) => ME.test(t))) return "to";
  if (lang === "en") {
    const v = toks.findIndex((t) => /^(gave|given)$/.test(t));
    if (toks.some((t) => t === "to" || t === "for")) return "to";
    return v > 0 && (called(toks[v - 1]) || HONORIFICS.has(toks[v - 1]) || plain(toks[v - 1])) ? "by" : undefined;
  }
  for (let i = 0; i < toks.length; i++) {
    const cut = called(toks[i])?.by ?? (i > 0 ? markOf(toks[i], lang) : undefined) ?? (common().has(toks[i]) ? undefined : unjoin(toks[i])?.mark);
    if (cut) return cut;
  }
  return undefined;
}

const WHEN = /^(kab|kabtak|when|कब|कधी|केव्हा|ક્યારે|kadhi|kyare)$/;
const CAME = /^(aaya|aaye|aayi|aya|aye|ayi|aagaya|आया|आए|आये|आई|आयी|आला|आले|आली|आलं|aala|aale|આવ્યા|આવ્યો|આવ્યું|આવી|aavya|came|arrived)$/;

/** Udhaar given, or money paid back? Undefined when the sentence doesn't say. */
function wayOf(toks: string[], mark: Entities["caseMark"], at: number, lang: LangCode, adding: boolean): Entities["way"] {
  const x = ` ${toks.join(" ")} `;
  const back = BACK.test(x);
  if (lang === "en") {
    const v = toks.findIndex((t) => /^(gave|give|gives|paid|pay|pays|returned|repaid|sent|lent|lend|loaned)$/.test(t));
    if (mark === "to") return "out";
    if (mark === "from") return GET.test(x) || !OWES.test(x) ? "in" : "out";
    if (v >= 0) return mark === "by" || (at >= 0 && at < v) ? (/^(lent|lend|loaned)$/.test(toks[v]) ? "out" : "in") : /^(returned|repaid)$/.test(toks[v]) ? "in" : "out";
  }
  if (back && mark !== "to") return "in";
  if (mark === "to") return "out";
  if (mark === "from") return OWES.test(x) && !GET.test(x) ? "out" : "in";
  if (TAKE.test(x)) return "out";
  if (GAVE.test(x)) return "in";
  if (adding || OWES.test(x)) return "out";
  if (GET.test(x)) return "in";
  return undefined;
}

/** Words that look like an item but match nothing in the shop: "Red Bull" in "Red Bull kitna bacha hai". */
function findUnknownItem(raw: string, toks: string[], used: Set<number>, sized = false): string | undefined {
  let best: [number, number] | undefined;
  for (let i = 0; i < toks.length; i++) {
    if (used.has(i) || !plain(toks[i]) || CASE_MARK.has(toks[i])) continue;
    let e = i;
    while (e + 1 < toks.length && e - i < 3 && !used.has(e + 1) && plain(toks[e + 1]) && !CASE_MARK.has(toks[e + 1])) e++;
    if (!best || e - i > best[1] - best[0]) best = [i, e];
    i = e;
  }
  if (!best) return undefined;
  // "Crocin 650 kitna hai", "Horlicks 500 g": the figure belongs to the name.
  const at = best[1] + 1;
  const small = /^(g|ml)$/.test(UNIT_WORDS[toks[at + 1] ?? ""]?.unit ?? "");
  const size = /^\d/.test(toks[at] ?? "") && !used.has(at) && (small || (sized && !MONEY.has(toks[at + 1] ?? ""))) ? toks.slice(at, at + (small ? 2 : 1)) : [];
  return [...toks.slice(best[0], at).map((t) => showWord(raw, t)), ...size].join(" ");
}

/** A person comes before these: "200 Ramesh ne diye". */
const DOER = /^(ko|को|ला|ને|kade|यांना|ne|ने|नी|એ|यांनी|se|से|कडून|kadun|પાસેથી|pasethi)$/;
/** Money and measures with an ending on them: "20 रुपयांचं", "2 કિલોનું". */
const MEASURE = /^(rupa[iy]|रुप[एय]|રૂપિ|kilo|किलो|કિલો|litr|liter|लिटर|लीटर|લિટર|gram|ग्रॅम|ग्राम|ગ્રામ|packet|पॅकेट|पैकेट|પેકેટ|dozen|डझन|दर्जन|ડઝન)/;
const AND_WORD = /^(aur|and|or|और|आणि|અને|ane|ani|plus|phir|fir|फिर|मग|પછી)$/;
/** Words that are counted but are not goods. */
const NOT_GOODS = /^(naya|naye|nayi|new|नया|नए|नये|नई|नयी|नवीन|नवे|નવા|નવી|days?|weeks?|months?|years?|hours?|ghante|ghanta|minutes?|baje|times?|percent|mehman|guests?|घंटे|मिनट|बजे|तास|वाजता|વાગ્યે|કલાક|kharab|kharaab|phat|fat|toot|tut|phoot|phut|gal|sad|basi|bekar|expire|nikle|nikla|nikli|nikale|broken|broke|spoilt|damaged|फट|टूट|टूटे|ख़राब|खराब|सड़|गल|निकले|फुटले|तुटले|निघाले|તૂટ્યા|ફૂટ્યા|ખરાબ|નીકળ્યા)$/;
/**
 * Goods this shop doesn't list, said the way listed ones are: "20 crocin aaye", "sharma ji ko 2 crocin udhaar". Also what
 * this kind of shop usually keeps and the owner hasn't ticked. They take part in the sentence like any other goods, so
 * a quantity is never mistaken for money and nothing that was said is dropped.
 */
function unlisted(raw: string, toks: string[], keys: string[], s: ShopData, idx: ShopIndex, items: ItemRef[], taken: Set<number>, names: Set<number>): ItemRef[] {
  const out: ItemRef[] = [];
  const usual = idx.unticked();
  if (usual)
    for (const r of findItems(toks, keys, usual, names)) {
      if (r.group || r.ids.length > 1 || r.score < 0.9 || range(r.start, r.end).some((k) => taken.has(k))) continue;
      // The shop's own goods come first, unless this fits more of what was said: "masoor dal" over "dal".
      if (items.some((x) => x.end > r.start && x.start < r.end && (x.end - x.start >= r.end - r.start || (x.start === r.start && s.byId[x.ids[0]]?.custom)))) continue;
      // "Casio calculator", where Casio is on the list: the second word only describes it.
      if (items.some((x) => !x.group && (x.end === r.start || x.start === r.end))) continue;
      out.push({ ...r, missing: s.pack.items.find((i) => i.id === r.ids[0])!.name });
    }
  const says = (c: string[]) => hasCue(toks, c);
  if ((says(AREA_CUES.expense) && !toks.some((t) => SOLD_WORD.test(t))) || toks.some((t) => WORK.test(t))) return out;
  const moved = says(ARRIVED) || says(CUES.purchase) || says(CUES.sold) || says(WENT) || says(CUES.count) || toks[0] === "add";
  const given = toks.some((t) => ON_KHATA.has(t)) || TAKE.test(` ${toks.join(" ")} `);
  // "2 Red Bull 1 Maggi kitna hua": beside goods that are listed, anything else that is counted is goods too.
  if (!moved && !given && !items.length) return out;
  const busy = (k: number) => taken.has(k) || [...items, ...out].some((r) => k >= r.start && k < r.end);
  const digits = (k: number) => /^\d+(\.\d+)?$/.test(toks[k] ?? "");
  const figure = (k: number) => digits(k) || (!!toks[k] && (!!NUMBER_WORDS[toks[k]] || AMBIGUOUS_NUM[toks[k]] !== undefined));
  const strengths = s.pack.id === "medical";
  for (let i = 0; i < toks.length; i++) {
    const word = (k: number) => k < toks.length && !busy(k) && !names.has(k) && plain(toks[k]) && !CASE_MARK.has(toks[k]) && !NOT_GOODS.test(toks[k]) && !MEASURE.test(toks[k]);
    if (!word(i)) continue;
    let e = i + 1;
    while (e - i < 4 && word(e)) e++;
    const whose = HONORIFICS.has(toks[e] ?? "") || DOER.test(toks[e] ?? "");
    if (whose && e - i > 1 && figure(i - 1)) e--;
    const next = toks[e] ?? "";
    let p = i - 1;
    if (toks[p] === "of") p--;
    const measured = !!UNIT_WORDS[toks[p] ?? ""] && figure(p - 1);
    if (measured) p--;
    /* "The bread guy left 20 loaves", "doodh ke 4 packet phat gaye": the figure is about the listed thing before it. */
    const near = [...items].reverse().find((r) => r.end <= p);
    const theirs = !!near && !figure(near.start - 1) && !range(near.end, p).some((k) => figure(k) || AND_WORD.test(toks[k]));
    const counted = !theirs && !busy(p) && figure(p) && !MONEY.has(toks[p - 1] ?? "");
    const v = digits(p) ? Number(toks[p]) : 1;
    /* "20 Crocin 650 aaye", "Horlicks 500 g": a figure that belongs to the name. */
    const unit = UNIT_WORDS[toks[e + 1] ?? ""]?.unit;
    const small = unit === "g" || unit === "ml";
    /* "20 Crocin strip aaye": what it is counted in may follow the name. */
    const holds = !digits(e) && counted && !measured ? UNIT_WORDS[next]?.unit : undefined;
    const priced = MONEY.has(toks[e + 1] ?? "") || INSIDE.has(toks[e + 1] ?? "") || OF_WORDS.has(toks[e + 1] ?? "");
    const size = digits(e) && (small || digits(e + 1) || (!unit && !priced && ((strengths && STRENGTHS.has(Number(toks[e]))) || (counted && moved && !given))));
    const end = size ? e + (small ? 2 : 1) : holds ? e + 1 : e;
    const q = OF_WORDS.has(toks[end] ?? "") ? end + 1 : end;
    const after = digits(q) && (!!UNIT_WORDS[toks[q + 1] ?? ""] || size || (theirs && figure(p)));
    const other = toks.some((_, k) => k !== p && (k < i || k >= end) && digits(k));
    const person = HONORIFICS.has(next) || DOER.test(next) || /^(from|by)$/.test(toks[p] ?? "");
    /* "Sting 20 ka bika": one of them, for 20. */
    const forIt = OF_WORDS.has(toks[e + 1] ?? "") && SOLD_WORD.test(toks[e + 2] ?? "");
    if (!person && !counted && digits(e) && (forIt || SOLD_WORD.test(toks[e + 1] ?? ""))) {
      const said = toks.slice(i, e).join(" ");
      out.push({ ids: [`?${said}`], word: said, start: i, end: e, score: 1, qty: forIt ? 1 : undefined, missing: toks.slice(i, e).map((t) => showWord(raw, t)).join(" ") });
      i = e - 1;
      continue;
    }
    if (!person && ((counted && (moved ? v <= 500 : v < 20 || measured || other)) || (after && moved && !given))) {
      const said = toks.slice(i, end).join(" ");
      out.push({ ids: [`?${said}`], word: said, start: i, end, score: 1, unit: holds, missing: [...toks.slice(i, e).map((t) => showWord(raw, t)), ...(size ? toks.slice(e, end) : [])].join(" ") });
    }
    i = end - 1;
  }
  return out;
}

const WORK = /^(safai|cleaner|sweeper|plumber|light|bijli|electricity|tempo|auto|rickshaw|hamal|hamali|mazdoor|mazdoori|driver|helper|kachra|paani|pani|internet|wifi|dhobi|सफाई|प्लंबर|लाईट|लाइट|बिजली|टेंपो|टेम्पो|ऑटो|रिक्षा|हमाल|मजदूर|हेल्पर|कचरा|पानी|वीज|સફાઈ|લાઈટ|ટેમ્પો|રિક્ષા|મજૂર|હેલ્પર|કચરા|પાણી|વીજળી)((w|v)a+l\S*|वा?ल\S*|वाळ\S*|વાળ\S*|વાલ\S*|ला|को|ने|ને|ની|એ)?$/;
/** Every customer named in a run of words, in order. */
export function personsIn(toks: string[], idx: ShopIndex): { id: string; start: number; end: number }[] {
  const keys = toks.map((x) => phon(x));
  const out: { id: string; start: number; end: number }[] = [];
  const taken = new Set<number>();
  for (let k = 0; k < 12; k++) {
    const c = findCustomer(toks, keys, idx, taken);
    if (!c) break;
    for (let i = c.from; i < Math.max(c.end, c.from + 1); i++) taken.add(i);
    if (c.score >= 0.9) out.push({ id: c.id, start: c.from, end: c.end });
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Goods that came in, said plainly. */
const ARRIVED = "aaya|aaye|aayi|aa gaya|aa gaye|aa gayi|aaya hai|maal aaya|received|arrived|delivered|got delivered|came in|utra|utara|utare|आया|आए|आयी|आ गया|आ गए|आ गई|उतरा|उतरे|आले|आला|आली|आलं|उतरवले|આવ્યા|આવ્યું|આવ્યો|આવી|આવી ગયા|આવી ગયું|aale|aala|aali|aavya|aavyu|avya|avyu".split("|");

const JOINERS = new Set(["and", "aur", "और", "आणि", "અને", "n"]);
const FROM_SUPPLIER = new Set(["man", "guy", "walla", "wallah", "vala", "vale", "vali", "waale", "waala", "company", "supplier", "wale", "wala", "wali", "walo", "se", "from", "distributor", "agent", "van", "salesman", "stockist", "dealer", "vendor", "wholesaler", "वाले", "वाला", "वालों", "से", "वाल्या", "वाल्याकडून", "कडून", "एजेंट", "डीलर", "डिस्ट्रीब्यूटर", "पास", "પાસેથી", "પાસે", "વાળા", "થી"]);
function findSupplier(toks: string[], keys: string[], idx: ShopIndex, items: ItemRef[]): { id: string; start: number; end: number } | undefined {
  let best: { id: string; s: number; start: number; end: number } | undefined;
  for (const sp of idx.suppliers) {
    for (const ph of sp.phrases) {
      if (!ph.words.length) continue;
      const n = ph.words.length;
      for (let i = 0; i + n <= toks.length; i++) {
        let ok = true;
        let s = 0;
        let at = i;
        for (let k = 0; k < n; k++) {
          if (k > 0 && JOINERS.has(toks[at] ?? "")) at++;
          const m = at < toks.length ? tokScore(toks[at], keys[at], ph.words[k], ph.keys[k]) : 0;
          if (!m) {
            ok = false;
            break;
          }
          s += m;
          at++;
        }
        if (ok) {
          const onItem = items.some((r) => r.start <= i && r.end >= at);
          const marked = toks[i - 1] === "from" || [toks[at], toks[at + 1]].some((t) => t && FROM_SUPPLIER.has(t)) || ph.words.some((w) => FROM_SUPPLIER.has(w));
          if (onItem && !marked) continue;
          const score = (s / n) * (ph.weak ? 0.4 : 1) + 0.1 * n;
          if (!best || score > best.s) best = { id: sp.id, s: score, start: i, end: at };
        }
      }
    }
  }
  return best && best.s > 0.5 ? best : undefined;
}

function findDate(all: string[]): Entities["date"] {
  // "Last month's sales".
  const toks = all.map((t) => (/^(week|month|yesterday|tomorrow|today)(s|'s)$/.test(t) ? t.replace(/'?s$/, "") : t));
  let best: { cue: DateCue; len: number } | undefined;
  for (const [cue, phrases] of DATE_CUES) {
    for (const p of phrases) {
      const w = cueWords(p);
      if (phraseAt(toks, w) >= 0 && (!best || w.length > best.len)) best = { cue, len: w.length };
    }
  }
  // "सोमवारी" and "સોમવારે" carry an ending; "mondays" too.
  for (const t of toks) {
    const d = weekdayOf(t);
    if (d >= 0) return { cue: "weekday", weekday: d };
  }
  return best ? { cue: best.cue } : undefined;
}

/* ───────── classify ───────── */

/** Where a cue starts, for closing notes: "Maggi khatam, Red Bull maang rahe the". */
function cueSpots(toks: string[], cues: string[]): [number, number][] {
  const out: [number, number][] = [];
  for (const c of cues) {
    const w = cueWords(c);
    for (let i = 0; i + w.length <= toks.length; i++) {
      const hit = w.every((x, k) => (x.endsWith("*") ? toks[i + k].startsWith(x.slice(0, -1)) : toks[i + k] === x));
      if (hit) out.push([i, i + w.length]);
    }
  }
  return out;
}

/** In a closing note, does each item belong to "finished" or to "asked for"? Verbs come after the item in Indian languages, usually before it in English. */
function closingItems(toks: string[], items: ItemRef[], english: boolean) {
  const spots = [
    ...cueSpots(toks, CUES.soldout).map(([a, b]) => ({ a, b, k: "out" as const })),
    ...cueSpots(toks, CUES.asked).map(([a, b]) => ({ a, b, k: "asked" as const })),
  ].filter((x) => !items.some((it) => x.a >= it.start && x.a < it.end));
  const soldout: number[] = [];
  const asked: number[] = [];
  items.forEach((it, n) => {
    const after = spots.filter((x) => x.a >= it.end).sort((x, y) => x.a - y.a)[0];
    const before = spots.filter((x) => x.b <= it.start).sort((x, y) => y.b - x.b)[0];
    // English: "sold out Maggi and Parle" but also "Maggi is finished".
    const hit = english ? (after && after.a - it.end <= 2 ? after : (before ?? after)) : (after ?? before);
    if (hit?.k === "out") soldout.push(n);
    else if (hit?.k === "asked") asked.push(n);
  });
  return { soldout, asked, any: spots.length > 0, askedAt: spots.find((x) => x.k === "asked") };
}

const WENT = "bika|biki|bik gaya|bik gaye|bik gayi|bik gai|sold out of".split("|");
/** English words that make a question only when they come first: "is there sugar", not "bread is finished". */
const ASKS = new Set(["is", "are", "was", "were", "does", "do", "did", "can", "could", "should", "has", "have", "any"]);
const CLOSING = ["band", "close", "closing", "closed", "बंद", "બંધ", "gina", "count"];
const KAL = new Set(["kal", "kaal", "कल", "કાલે", "કાલ", "kale"]);
const PARSO = new Set(["parso", "parson", "परसों", "परवा", "parva", "પરમ", "પરમદિવસે", "parmdivse"].map((x) => normalize(x)));
const SELF = new Set("mujhe mujhko main mai mera meri mere hum hume humein hamein humko hamara hamari i im am my we our mala mi maza mazha majha hu mane maru maro mari मुझे मुझको मैं मेरा मेरी मेरे हम हमें हमारा मला मी माझा माझी माझे माझं आम्ही आम्हाला મને હું મારો મારી મારું અમે અમને અમારો".split(" ").map((w) => normalize(w)));
/** Tired, hungry, unwell: said to a companion, not asked of a ledger. */
export const FEELS = new Set("tired exhausted sleepy hungry thirsty sick unwell ill sad upset stressed worried bored neend bhook bhukh pyaas pyas thak thaka thaki thakan bimar beemar tabiyat tabyat pareshan pareshaan tension udaas mood kantala kantalo taklif नींद भूख प्यास थक थका थकी थकान बीमार तबीयत तबियत परेशान टेंशन उदास मूड झोप भूक तहान दमलो दमले थकलो थकले आजारी कंटाळा त्रास ઊંઘ ભૂખ તરસ થાક થાકી બીમાર તબિયત પરેશાન ટેન્શન ઉદાસ કંટાળો મૂડ".split(" ").map((w) => normalize(w)));
const HAVE = new Set(["hai", "hain", "h", "kya", "है", "हैं", "क्या", "आहे", "का", "છે", "che"]);
const FESTIVALS = new Set(CUES.festival.filter((x) => !x.includes(" ")).map((x) => normalize(x)));
const words = (s: string) => new Set(s.split(" ").map((w) => normalize(w)));
const INSIDE = words("mein me में मध्ये માં મા ma maa");
const OF_WORDS = words("ka ki ke का की के चा ची चे चं च्या નો ની નું ના");
const LOT_WORDS = words("maal saman saaman samaan bill goods stock material order माल सामान बिल माल સામાન બિલ માલ");
const GOODS_WORD = /^(maal|mal|saman|samaan|saaman|saamaan|goods|stock|माल|सामान|માલ|સામાન)$/;
const OWED = new Set(["udhaar", "udhar", "udhari", "credit", "pending", "money", "amount", "उधार", "उधारी", "ઉધાર", "ઉધારી"]);
const ON_KHATA = new Set(["udhaar", "udhar", "udhari", "udhaari", "khate", "khata", "khaate", "credit", "उधार", "उधारी", "खाते", "खाता", "खात्यात", "ઉધાર", "ઉધારી", "ખાતે", "ખાતામાં"].map((w) => normalize(w)));
/** Somebody pointed at but not named. */
const THEIRS = words("uska uski uske unka unki unke usko unko iska iski inka inki his her their him उसका उसकी उसके उनका उनकी उनके उसको उनको इसका इसकी त्याचा त्याची त्याचे त्यांचा त्यांची त्यांचे तिचा तिची એનું એનો તેનું તેનો તેમનું એમનું enu tenu");
const THAT = words("wo woh vo that वो वह तो ती ते એ પેલા પેલું");
const WALA_WORD = /^(w|v)(aa?)l[aeiy]+$|^ones?$|^वाल|^વાળ/;
/** "140 wala": which one, not how many. */
const isKind = (w: string) => WALA_WORD.test(w) && !/^ones?$/.test(w);
/** What Galla does the moment it is understood, with no "haan" in between. */
const AT_ONCE = new Set<IntentId>(["undo.last", "note.add", "note.done", "expiry.add", "staff.leave"]);
const CASH_WORDS = new Set([...CUES.cash, "galla", "galle", "gallo", "drawer", "गल्ला", "गल्ले", "गल्ल्यात", "ગલ્લો", "ગલ્લામાં", "ગલ્લે"].map((w) => normalize(w)));
const PRICE_MARK = /^(ke|ka|ki|के|का|की|चे|चा|ची|ના|નો|ની)$/;
const SPENT_SKIP = new Set(["tha", "thi", "था", "थी", "થ", "होता", "होते", "હતા", "હતું", "bhi", "भी", "also", "too", "pan", "पण", "સુધ્ધાં", "પણ", "kharcha", "kharch", "kharche", "expense", "expenses", "spent", "paid", "pay", "खर्च", "खर्चा", "खर्चे", "ખર્ચ", "ખર્ચો", "diya", "diye", "bhara", "bharaa", "दिया", "दिए", "भरा", "भरलं", "भरला", "भरली", "भरले", "दिलं", "दिला", "दिली", "दिले", "झाला", "झालं", "झाले", "गेले", "केलं", "केला", "गया", "गए", "आया", "लिया", "gaya", "gaye", "aaya", "liya", "bharwaya", "karwaya", "આપ્યું", "આપ્યો", "આપ્યા", "ભર્યું", "ભર્યો", "ભર્યા", "ગયા", "થયો", "થયું", "થયા", "કર્યો", "કર્યું", "थयो", "थयો", "hua", "हुआ", "वर", "var", "साठी", "sathi", "માટે", "mate", "note", "likho", "likh", "लिखो", "लिहा", "લખો", "add", "record", "write", "wrote", "as", "down", "put", "enter", "save", "make", "entry", "new", "please", "do", "lo", "dena", "dalo", "daalo", "daal", "jodo", "chadha", "karo", "kar", "लिख", "दो", "लो", "डालो", "जोड़ो", "करो", "कर", "लिहून", "ठेवा", "टाका", "करा", "લખી", "નાખો", "કરો", "on", "for", "mein", "me", "में", "मध्ये", "માં", "pe", "par", "पर", "ka", "ki", "ke", "का", "की", "के", "चा", "ची", "चे", "નો", "નું", "ની", "પર", "gaya", "gaye", "गया", "गए", "kiya", "किया", "केला", "કર્યો", "को", "ko"]);

/** The words that come right after a comma. A figure on one side of it says nothing about goods on the other. */
function breaksIn(text: string, toks: string[], idx: ShopIndex): number[] {
  if (!/[,;\n]\s*\S/.test(text)) return [];
  const out: number[] = [];
  let at = 0;
  for (const part of text.split(/(?:,(?!\d{2,3}(?!\d))|[;\n])+/)) {
    if (at) out.push(at);
    at += splitEndings(tokenize(part), idx).length;
  }
  return at === toks.length ? out : [];
}

/** "Teen sau do wale ko 120" is flat 302, said in words. */
function houseInWords(text: string): string {
  const ws = [...text.matchAll(/[\p{L}\p{M}]+/gu)].map((m) => ({ w: normalize(m[0]), at: m.index, end: m.index + m[0].length }));
  for (let i = 0; i < ws.length; i++) {
    let v = 0;
    let j = i;
    for (; j < ws.length && (j === i || /^[ -]+$/.test(text.slice(ws[j - 1].end, ws[j].at))); j++) {
      const { w } = ws[j];
      const next = ws[j + 1]?.w ?? "";
      const often = AMBIGUOUS_NUM[w];
      // "Do" is two only in "do sau" and "teen sau do wale"; anywhere else it is "give".
      const n = often === undefined ? NUMBER_WORDS[w] : NUMBER_WORDS[next]?.mult || (v >= 100 && isKind(next)) ? { v: often, mult: often === 100 } : undefined;
      if (!n || (!n.mult && v && !(v % 100 === 0 && n.v < 100))) break;
      v = n.mult ? (v || 1) * n.v : v + n.v;
    }
    if (j - i > 1 && v >= 100 && v < 10000 && isKind(ws[j]?.w ?? "")) return text.slice(0, ws[i].at) + v + text.slice(ws[j - 1].end);
    if (j > i) i = j - 1;
  }
  return text;
}

/** "20 Manja (kite string) aaye": the list's own name, brackets and all. What stands before them is enough. */
function shortNames(text: string, s: ShopData): string {
  if (!text.includes("(")) return text;
  for (const { name } of s.items) if (name.includes("(")) text = text.replace(name, () => name.replace(/\s*\(.*$/, ""));
  return text;
}

/** "Maine Ramesh ko 340 diye", "aaj humne 200 diye", "I gave Ramesh 340": who wrote it is no part of what happened. */
function withoutMe(text: string): string {
  const m = /^(\s*(?:aaj|today|आज|આજે)?[\s,]*)(?:maine|mainne|mene|humne|hamne|(?:i|we)(?=\s+(?:gave|paid|lent|got|took|received|returned|sold|bought)\s)|मैंने|मैने|हमने|मी|आम्ही|મેં|અમે)\s+(?=\S)/iu.exec(text);
  const x = ` ${text.toLowerCase()} `;
  return m && /\p{N}/u.test(text) && !/[?？]/.test(text) && (GAVE.test(x) || TAKE.test(x) || GET.test(x)) ? m[1] + text.slice(m[0].length) : text;
}

export function parse(text: string, s: ShopData, idx: ShopIndex, ctx: Context = {}): Parse {
  const said = houseInWords(shortNames(unfold(text, "raw"), s));
  const p = read(fold(withoutMe(said), idx.look, idx.people), said, s, idx, ctx);
  return { ...p, text: said, ent: unfoldAll(p.ent) };
}

function read(text: string, said: string, s: ShopData, idx: ShopIndex, ctx: Context): Parse {
  const whole = tokenize(text);
  const { lang, script } = detectLang(said, whole, ctx.lang);
  // "Guptane 340 aapya": in Gujarati "ne" is to, not by, even when the reply is in Hinglish.
  const tongue: LangCode = whole.some((t) => /^(aapya|apya|aapyu|aapi|didha|didhu|malya|lidha|lidhu)$/.test(t)) ? "gu" : lang;
  // "रमेश यांचे 300", politely said, is "रमेश चे 300".
  const toks = splitEndings(whole, idx).map((t, i) => (i ? t.replace(/^यां(?=(चे|चा|ची|चं|च्या)$)/, "") : t));
  const keys = toks.map((t) => phon(t));

  const names = new Set<number>();
  toks.forEach((t, i) => {
    if (idx.customers.some((c) => c.words.some((w, k) => !c.generic[k] && tokScore(t, keys[i], w, c.keys[k]) >= 0.93))) names.add(i);
  });
  toks.forEach((x, i) => called(x) && names.add(i));
  const dues = toks.map((x, i) => SUPPLY.test(x) && toks.slice(i + 1, i + 3).some((w, k, next) => BILL.test(w) && (!k || CASE_MARK.has(next[0]))));
  // "Makaan malik ko kiraya diya": the landlord, not makhan and not a customer called Malik.
  toks.forEach((x, i) => MAKAN.test(x) && MALIK.test(toks[i + 1] ?? "") && (dues[i] = dues[i + 1] = true));
  // "Chai pani mein kitna gaya": money gone, not tea and water.
  if (toks.some((x) => MONEY_WENT.test(x))) toks.forEach((x, i) => CHAI.test(x) && PANI.test(toks[i + 1] ?? "") && (dues[i] = dues[i + 1] = true));
  dues.forEach((yes, i) => yes && names.add(i));
  let items = findItems(toks, keys, idx, names).filter((r) => !dues.slice(r.start, r.end).includes(true));
  const from = findSupplier(toks, keys, idx, items);
  // "Parle wale se kya lena hai" is about the agent, not the biscuit.
  const inName = from ? items.filter((r) => r.end > from.start && r.start < from.end) : [];
  if (from) items = items.filter((r) => !inName.includes(r));
  // "Manja (kite string)": words in the brackets belong to the name before them.
  if (text.includes("(")) items = items.filter((r) => !items.some((x) => x !== r && x.ids.length === 1 && x.end === r.start && toks.slice(r.start, r.end).every((w) => idx.full[x.ids[0]]?.words.has(w))));
  const used = new Set<number>();
  if (from) for (let k = from.start; k < from.end; k++) used.add(k);
  const extra = unlisted(text, toks, keys, s, idx, items, used, names).filter((r) => !toks.slice(r.start, r.end).every(payWord));
  if (extra.length) items = [...items.filter((r) => !extra.some((x) => r.end > x.start && r.start < x.end)), ...extra].sort((a, b) => a.start - b.start);
  for (const r of items) for (let k = r.start; k < r.end; k++) used.add(k);
  // "Chai nashta 1200" is a cost, whoever is called Chai Tapri.
  const cust = findCustomer(toks, keys, idx, dues.includes(true) ? new Set([...used, ...dues.flatMap((yes, i) => (yes ? [i] : []))]) : used);
  if (cust) for (let k = cust.from; k < cust.end; k++) used.add(k);
  const numbers = numbersIn(toks, used, new Set(items.map((r) => r.start)));
  // "Bread wale ne 25 packet diye": the supplier's word is also what came.
  if (!items.length && inName.length === 1 && numbers.some((n) => !n.money && n.v <= 500) && !numbers.some((n) => n.money)) items = inName;
  const has = (c: string[]) => hasCue(toks, c);

  const sc: Partial<Record<Area, number>> = {};
  const mask: string[] = [];
  let newAt = -1;
  let options: IntentId[] | undefined;

  /* Quantities belong to the item next to them. */
  const taken = new Set<NumberRef>();
  // "Cash 8400": money, even with an item right after it.
  for (const n of numbers) if (n.v >= 50 && !n.unit && [toks[n.start - 1], toks[n.start - 2], toks[n.end]].some((x) => x && CASH_WORDS.has(x))) n.money = true;
  // "6200 ka maal", "goods for 6200": what a delivery or a bill came to.
  for (const n of numbers) if (n.v >= 50 && !n.unit && ((OF_WORDS.has(toks[n.end] ?? "") && LOT_WORDS.has(toks[n.end + 1] ?? "")) || (["for", "of", "worth"].includes(toks[n.start - 1] ?? "") && toks.slice(0, n.start).some((t) => LOT_WORDS.has(t))))) n.money = true;
  // "Sting 20 ka bika", "2 Sting bike 20 ke", "500 wale recharge 2 bike": what it was sold for.
  if (toks.some((x) => SOLD_WORD.test(x)))
    for (const n of numbers) if (n.v >= 2 && !n.unit && /^\d/.test(toks[n.start] ?? "") && ((OF_WORDS.has(toks[n.end] ?? "") && (SOLD_WORD.test(toks[n.end + 1] ?? "") || (n.end === toks.length - 1 && numbers.length > 1))) || (WALA_WORD.test(toks[n.end] ?? "") && numbers.length > 1))) n.money = true;
  // "150 udhaar", "notebook money 85": an amount, not a quantity of what stands beside it.
  for (const n of numbers) if (n.v >= 20 && !n.unit && (OWED.has(toks[n.end] ?? "") || OWED.has(toks[n.start - 1] ?? ""))) n.money = true;
  const breaks = breaksIn(text, toks, idx);
  const apart = (a: number, b: number) => breaks.some((k) => k > a && k <= b);
  // "Maggi 10, bread 5, Surf 3": a list that names the goods first has each figure after its own.
  const loose = numbers.filter((n) => !n.money);
  const byPlace = [...items].sort((a, b) => a.start - b.start);
  const goodsFirst = byPlace.length > 1 && loose.length > 1 && byPlace[0].start < loose[0].start && loose[loose.length - 1].start >= byPlace[byPlace.length - 1].end;
  for (const n of numbers) {
    // "Maggi 140 wala": which one it is, not how many.
    if (n.money || (!n.unit && n.v >= 5 && isKind(toks[n.end] ?? ""))) continue;
    const after = items.find((r) => r.start === n.end && !apart(n.start, r.start)) ?? items.find((r) => r.start === n.end + 1 && !apart(n.start, r.start) && !items.some((x) => x.end === n.start));
    const before = items.find((r) => r.end === n.start && !apart(r.start, n.start)) ?? items.find((r) => r.end === n.start - 1 && !apart(r.start, n.start));
    const open = (r?: ItemRef) => (r && r.qty === undefined ? r : undefined);
    const target = goodsFirst ? (open(before) ?? open(after)) : (open(after) ?? open(before));
    if (!target) continue;
    taken.add(n);
    if (target.missing) {
      target.qty = n.v;
      target.unit = n.unit ?? target.unit;
      continue;
    }
    // "500 g butter" from a shop that keeps 100 g packs is five packs.
    const it = s.byId[target.ids[0]];
    const asked = amountOf(n.v, n.unit);
    const pack = it && asked && n.unit !== it.unit ? packSize(it.name) : undefined;
    if (asked && pack && asked.fam === pack.fam) {
      target.qty = Math.max(1, Math.round(asked.v / pack.v));
      continue;
    }
    // "6 ande toot gaye": eggs, unless a tray is named.
    const per = it && (!n.unit || n.unit === "pc" || n.unit === "dozen") && !toks.slice(target.start, target.end + 3).some((x) => UNIT_WORDS[x]?.unit === "tray") ? piecesIn(it) : undefined;
    if (per) {
      target.qty = (n.v * (n.unit === "dozen" ? 12 : 1)) / per;
      target.said = n.v;
      continue;
    }
    target.qty = Math.round(n.v * (n.unit && n.unit !== it?.unit ? (n.factor ?? 1) : 1) * 1000) / 1000;
    if (n.unit) target.unit = n.unit;
    if (n.unit === "case" && it) target.qty = n.v * it.caseSize;
    if (n.unit === "dozen" && it && it.unit !== "dozen") target.qty = n.v * 12;
  }
  const moneyNums = numbers.filter((n) => n.money);
  let counted: { closing: ReturnType<typeof closingItems>; cash?: number } | undefined;
  // "500 wale recharge 2 bike": 500 each.
  const each = numbers.length === 2 && items.length === 1 && items[0].qty && toks.some((x) => SOLD_WORD.test(x)) ? moneyNums.find((n) => WALA_WORD.test(toks[n.end] ?? "")) : undefined;
  // "Ek aadmi ne 5000 bheja": the one is a word, the 5000 is the amount.
  // The 5 of "5 din pehle" and the 15 of "15 tarikh ko" are no sums of money.
  const gone = numbers.length ? earlier(toks, s.today)?.span : undefined;
  const ahead = numbers.length > 1 && toCome(toks) ? later(toks, s.today, true) : undefined;
  const ofDay = (n: { start: number }) => [...(gone ? [gone] : []), ...(ahead?.on ? ahead.spans : [])].some(([a, b]) => n.start >= a && n.start < b);
  const bare = numbers.filter((n) => !n.money && !taken.has(n) && !ofDay(n)).sort((a, b) => Number(b.v >= 5) - Number(a.v >= 5));

  const ent: Entities = { items, numbers };
  if (cust) {
    ent.customer = { id: cust.id, word: cust.word, score: cust.score, start: cust.start, end: cust.end };
    if (cust.ties.length > 1) ent.customerOptions = cust.ties;
    else if (cust.unsure) ent.maybeNew = toks.slice(cust.unsure[0], cust.unsure[1]).map((x) => showWord(text, x)).join(" ") + (HONORIFICS.has(toks[cust.unsure[1]] ?? "") ? ` ${toks[cust.unsure[1]]}` : "");
    const mark = toks[cust.end] ?? "";
    // English puts the word before the name: "got 300 from Patel bhai for his udhaar".
    const last = toks[cust.end - 1] ?? "";
    const cut = unjoin(last);
    if (tongue !== "en") ent.caseMark = called(last)?.by ?? markOf(mark, tongue) ?? (cut && (HONORIFICS.has(cut.name) || idx.person(cut.name)) ? cut.mark : undefined);
    if (lang === "en" && !ent.caseMark || (lang === "en" && ["for", "to"].includes(mark))) {
      const lead = toks[cust.from - 1] ?? "";
      ent.caseMark = lead === "from" || lead === "by" ? "from" : lead === "for" || lead === "to" ? "to" : undefined;
    }
  }
  ent.money = each ? each.v * items[0].qty! : (moneyNums[0]?.v ?? undefined);
  ent.supplier = from?.id;
  // Words inside an item or a name mean nothing else: "Holi Colours", "Aryan (college)", "Vakil office".
  const free = toks.map((t, i) => (used.has(i) ? "\u0000" : t));
  const says = (c: string[]) => hasCue(free, c);
  // "Will it rain today?" is about the weather; "baarish ke liye kya rakhu" is about stock.
  const stocking = says(CUES.reorder) || says(CUES.prepare) || says(CUES.festival) || says(AREA_CUES.stock) || says(AREA_CUES.season);
  const WEATHER = /^(rain|rains|barish|baarish|garmi|sardi|thand|summer|winter|बारिश|गर्मी|सर्दी|ठंड|पाऊस|उन्हाळा|हिवाळा|વરસાદ|ગરમી|ઠંડી|શિયાળો)/;
  for (const se of idx.seasons) if (se.words.some((w) => phraseAt(free, w) >= 0 && (stocking || !w.every((x) => WEATHER.test(x))))) ent.season = se.id;
  ent.date = findDate(toks);
  for (const [code, names] of LANG_NAMES) if (names.some((n) => phraseAt(toks, cueWords(n)) >= 0)) ent.lang = ent.lang ?? code;
  if (has(CUES.polite)) ent.tone = "polite";
  if (has(CUES.firm)) ent.tone = "firm";
  if (has(CUES.cashBack)) ent.cashBack = true;
  if (has(CUES.slow)) ent.slow = true;
  if (has(CUES.more)) ent.more = true;
  const slowWords = ["slow", "slower", "slowly", "dheere", "dhire", "धीरे", "हळू", "सावकाश", "ધીમે", "ધીરે", "aaram"];
  const fastWords = ["fast", "faster", "quickly", "jaldi", "tez", "fatafat", "तेज़", "तेज", "जल्दी", "लवकर", "पटपट", "ઝડપથી", "જલદી"];
  if (toks.some((t) => slowWords.includes(t))) ent.speed = "slower";
  else if (toks.some((t) => fastWords.includes(t))) ent.speed = "faster";
  const offWords = ["mute", "off", "band", "बंद", "chup", "चुप", "બંધ", "नको", "stop", "dont", "mat", "मत"];
  ent.voice = toks.some((t) => offWords.includes(t)) ? "off" : "on";

  // "Maggi khatam ho gaya kya" asks, though it is typed without the mark.
  const lastWord = toks.length > 1 ? toks[toks.length - 1] : "";
  const question = /[?？]/.test(text) || has(CUES.question) || ASKS.has(toks[0] ?? "") || /^(kya|kay|क्या|काय|શું)$/.test(lastWord) || (lang === "mr" && lastWord === "का");
  const backref = toks.some((t) => BACKREF.has(t));
  /** A figure right after an unknown name is part of it when a thing is asked about, or has run out. */
  const sized = question || has(CUES.soldout) || has(CUES.question);
  const followup = FOLLOW.has(toks[0] ?? "") || (toks.length <= 3 && !!(items.length || cust || ent.date || ent.supplier));
  const backCust = backref && !!ctx.lastCustomer && (ctx.lastSubject === "customer" || !ctx.lastItems);
  const backItem = backref && !!ctx.lastItems?.length && (ctx.lastSubject === "item" || !ctx.lastCustomer);

  for (let i = 0; i < toks.length; i++) {
    const item = items.find((r) => r.start === i);
    const num = numbers.find((n) => n.start === i);
    const slot = item ? "ITEM" : cust && cust.from === i ? "PERSON" : from && from.start === i ? "SUP" : num ? (num.money ? "MONEY" : "NUM") : undefined;
    if (slot) {
      mask.push(slot);
      i = Math.max(i, (item?.end ?? (slot === "PERSON" ? cust!.end : slot === "SUP" ? from!.end : num!.end)) - 1);
      // "Ne" is "by" in Hindi and "to" in Gujarati, so the model is told which.
      if (slot === "PERSON" && ent.caseMark && toks[i + 1] && /^(ko|को|ला|ને|यांना|ne|ने|नी|એ|यांनी)$/.test(toks[i + 1])) {
        mask.push(ent.caseMark === "to" ? "TO" : "BY");
        i++;
      } else if (slot === "PERSON" && /^(to|by)$/.test(called(toks[i])?.by ?? "")) mask.push(ent.caseMark === "to" ? "TO" : "BY");
    } else if (LANG_WORD.test(toks[i])) mask.push("LANG");
    else if (WEATHER.test(toks[i])) mask.push(sound(toks[i]));
    else if (FESTIVALS.has(toks[i]) || idx.seasons.some((x) => x.words.some((w) => w.length === 1 && w[0].length > 3 && w[0] === toks[i]))) mask.push("FEST");
    else if (weekdayOf(toks[i]) >= 0) mask.push("DAY");
    else if (BACKREF.has(toks[i]) && (backCust || backItem)) mask.push(backCust ? "PERSON" : "ITEM");
    else if (!MONEY.has(toks[i]) || !numbers.length) mask.push(sound(toks[i]));
  }

  /* "Recharge ka commission 500 mila": money in that no customer paid. */
  if (numbers.length === 1 && !numbers[0].unit && items.every((r) => r.missing && INCOME.has(normalize(r.missing))) && !cust && !backCust && !question && toks.some((t) => INCOME.has(t)) && toks.some((t) => CAME_IN.has(t))) {
    ent.items = [];
    ent.money = numbers[0].v;
    ent.unnamed = true;
    return done("udhaar.pay", 0.9);
  }

  const seen: Seen = {
    text, toks, lang, question, items, numbers, says,
    near: (from, to, cues) => hasCue(toks.slice(from, to), cues), s, ctx,
    cust: cust ? { id: cust.id, start: cust.from, end: cust.end } : undefined,
    mark: ent.caseMark,
    supplier: from,
    stranger: () => findNewName(text, toks, used, tongue),
    maybe: ent.maybeNew,
    person: !!cust || backCust,
    cashBack: !!ent.cashBack,
  };
  /* "Naya item Red Bull 125", "Crocin 650 ka daam 30": goods to put on the list. */
  const look = { strange: plain, strengths: s.pack.id === "medical", question };
  // "Red velvet pastry", where only pineapple pastry is kept: an unknown word before a listed one makes it something else.
  const alone = !cust && !from && items.every((r) => r.missing || (r.start > 0 && plain(toks[r.start - 1]) && !CASE_MARK.has(toks[r.start - 1]) && !NOT_GOODS.test(toks[r.start - 1])));
  let fresh = askedToAdd(text, look) ?? (alone ? pricedGoods(text, look) : undefined);
  if (!fresh && alone && !items.length && !hasCue(toks, AREA_CUES.expense) && !toks.some((t) => ON_KHATA.has(t) || WORK.test(t)) && (fresh = addedPlainly(text, look))) ent.either = true;
  /* "Maggi 12 ka aata hai, 14 ka bikta hai": the first figure is not what it sells for. */
  const rates = !fresh && !question && !cust && !from && items.length === 1 && !items[0].missing ? ratesOf(text) : undefined;
  const plainly = fresh
    ? { intent: "item.add" as const, ent: { fresh, money: fresh.length === 1 ? fresh[0].price : undefined } }
    : rates
      ? { intent: "price.set" as const, ent: { cost: rates.cost, per: rates.per, money: rates.price } }
      : desk(seen);

  /* "20 Surf aaye 2500 ke, 500 diye baaki udhaar": goods that came, and how they were paid for. */
  if (items.length && !cust && !backCust && !question && items.every((r) => r.qty !== undefined && !r.missing)) {
    const sums = billFigures();
    if (sums.length && justGoods() && arrivedGoods(toks, isGoods, !!ent.supplier) && (settled(toks, sums) || (sums.length === 1 && from && from.start < items[0].start))) return done("stock.purchase", 0.95, "stock");
    // "2 Maggi ke 28 aaye": it is the money that came, so they were sold.
    const [sum, more] = sums;
    if (sum && !more && !ent.supplier && /^(ka|ke|ki|का|के|की|चे|चा|ના|નું|નો)$/.test(toks[sum.start - 1] ?? "") && isGoods(sum.start - 2) && CAME_IN.has(toks[sum.end] ?? "")) {
      ent.money = sum.v;
      return done("sale.record", 0.93, "sales");
    }
  }

  /* "HUL se 20 Surf liye 2500 mein": from a supplier, so it came in. */
  if (ent.supplier && items.length && !cust && !question && items.every((r) => r.qty !== undefined && !r.missing) && boughtIn(toks)) {
    const [sum, more] = numbers.filter((n) => !taken.has(n) && !ofDay(n));
    if (!more) {
      ent.money ??= sum?.v;
      return done("stock.purchase", 0.95, "stock");
    }
  }
  /* "10 Maggi ka kitna hoga": the price of so many, not what is left. */
  const lot = items.length === 1 && !cust && !ent.supplier && items[0].qty !== undefined && !items[0].missing ? items[0] : undefined;
  if (lot && numbers.length === 1 && (numbers[0].end === lot.start || numbers[0].start === lot.end) && !numbers[0].money && asksTotal(toks.filter((_, i) => !(i >= lot.start && i < lot.end) && !(i >= numbers[0].start && i < numbers[0].end)))) return done("price.get", 0.93);

  /* "Aaj kitne bill bane", "dukaan mein kitne ka maal hai", "Gupta ji ne kitna kharida": one figure. */
  if (!items.length && !numbers.length && !ent.supplier) {
    const said = toks.filter((t, i) => !(cust && ((i >= cust.from && i < cust.end) || HONORIFICS.has(t))) && !(ent.date && (DATE_WORDS.has(t) || weekdayOf(t) >= 0)));
    const wants = askedTally(said, !!cust, !!ent.date);
    if (wants === "outside") return done("udhaar.list", 0.93);
    if (wants) {
      ent.tally = wants;
      if (wants === "last") ent.paidBack = true;
      return done(wants === "worth" ? "shop.stuck" : wants === "top" ? "pay.list" : wants === "bought" ? "cust.info" : wants === "last" ? "udhaar.get" : "sales.total", 0.93);
    }
  }

  /* "HUL ka bill 6200, 2000 diye baaki udhaar", "the Parle agent left goods for 6200, which I will pay later":
     whose goods, what they came to, and how that was paid. A firm nobody has written down yet counts too, when its goods came. */
  const firm = !ent.supplier && !items.length && cameNow(toks) ? payeeOf(seen) : undefined;
  const theirs = firm?.name && (!cust || (cust.start >= firm.start && cust.end <= firm.end)) ? firm : undefined;
  if ((theirs || (ent.supplier && !cust)) && !items.length && !backCust && toks.some((t) => LOT_WORDS.has(t))) {
    const sums = billFigures();
    const how = sums.length && (!question || cameNow(toks)) ? settled(toks, sums) : undefined;
    if (how && (how.total !== undefined || how.half || how.way === "given" || (how.way === "paid" && cameNow(toks))) && (justGoods(theirs) || (sums.length === 1 && how.way === "given"))) {
      ent.customer = theirs ? undefined : ent.customer;
      ent.newName = theirs ? undefined : ent.newName;
      ent.money = how.total ?? sums[0].v;
      ent.bill = how;
      ent.payee = theirs ? { name: theirs.name } : { id: ent.supplier };
      ent.due ??= later(toks, s.today, true)?.on;
      return done("owe.add", 0.93);
    }
  }

  /* "500 ka saamaan liya, 200 diye, baaki udhaar": only the rest goes in the khata. */
  const part = question || ent.supplier || from ? undefined : partPaid(toks, numbers.filter((n) => !taken.has(n) && !ofDay(n)), IN_KHATA, items.length > 0 && items.every((r) => !r.missing && r.qty !== undefined));
  if (part) {
    if (!cust && !backCust) nameNew(findNewName(text, toks, used, tongue));
    ent.partly = part;
    ent.money = part.total === undefined ? undefined : Math.round((part.total - part.paid) * 100) / 100;
    ent.way = "out";
    return done("udhaar.add", 0.95, "udhaar");
  }

  /* "Chai ke 50 diye": what was paid for it, not fifty packets of tea. */
  const [thing] = items;
  if (items.length === 1 && numbers.length === 1 && !cust && !backCust && !ent.supplier && !question && !thing.missing && numbers[0].start === thing.end + 1 && PRICE_MARK.test(toks[thing.end] ?? "") && HANDED_OVER.has(toks[numbers[0].end] ?? "") && toks.length === numbers[0].end + 1) {
    ent.items = [];
    ent.money = numbers[0].v;
    return done("expense.add", 0.9);
  }

  /* "Sharma ji ne 2 Maggi 1 doodh udhaar liya": goods taken on credit go in the khata, not on a bill, however many there are. */
  if (items.length && !question && !ent.supplier && !ent.cashBack && ent.caseMark !== "from" && toks.some((t) => IN_KHATA.test(t)) && !says(CUES.paid) && !items.some((r) => r.missing) && ent.money === undefined && numbers.every((n) => items.some((r) => r.qty === n.v))) {
    const fresh = cust || backCust ? undefined : findNewName(text, toks, used, tongue);
    if (!cust && !backCust && fresh) nameNew(fresh);
    ent.way = "out";
    return done("udhaar.add", 0.95, "udhaar");
  }

  /* "Aaj kya kya likha gaya?", "Raju ne kya likha?": the book, read back. */
  const doer = cust ? ent.caseMark : backCust ? toks.map(backMark).find(Boolean) : undefined;
  if ((cust || backCust) && !numbers.length && !items.length && doer !== "to" && (doer === "by" || (lang === "en" && !!cust)) && toks.some((x, i) => HOW_MUCH.test(x) || (x === "how" && toks[i + 1] === "much")) && (GAVE.test(` ${toks.join(" ")} `) || BACK.test(` ${toks.join(" ")} `))) {
    ent.paidBack = true;
    if (!cust) ent.customer = { id: ctx.lastCustomer!, word: "", score: 0.9, start: -1, end: -1 };
    return done("udhaar.get", 0.95, "udhaar");
  }
  const written = !items.length && !cust && !numbers.length && !from ? asksWritten(text) : undefined;
  if (written) {
    ent.written = written;
    return done("log.list", 0.93);
  }

  /* A change is waiting for "haan" or "nahi". */
  if (ctx.pending && toks.length <= 12) {
    const joined = toks.join(" ");
    const yes = toks.some((t) => YES.has(t)) || YES.has(joined);
    const no = toks.some((t) => NO.has(t)) || NO.has(joined);
    const fixed = question ? undefined : correct(ctx.pending, yes, no);
    if (fixed === "same") return done("confirm.yes", 0.96);
    if (fixed) return fixed;
    if (toks.length <= 6 && yes !== no && !cust && !items.length) return done(yes ? "confirm.yes" : "confirm.no", 0.96);
  }

  /* Galla asked something and this answers it: "340", "Maggi", "Sharma ji". */
  const list = items.length > 1 && items.every((r) => r.qty !== undefined);
  if (ctx.await && (toks.length <= (ctx.await.intent === "item.add" ? 14 : 7) || (ctx.await.need === "item" && ctx.await.intent === "stock.purchase" && list)) && !(plainly && toks.length > 3)) {
    const w = ctx.await;
    const amount = ent.money ?? bare[0]?.v ?? items[0]?.qty;
    const fill = () => {
      for (const [k, v] of Object.entries(w.ent ?? {})) if ((ent as Record<string, unknown>)[k] === undefined) (ent as Record<string, unknown>)[k] = v;
      if (!ent.customer && w.customer) ent.customer = { id: w.customer, word: "", score: 1, start: -1, end: -1 };
      if (!ent.customer && !ent.newName && w.newName) ent.newName = w.newName;
      if (!ent.items.length && w.items) ent.items = w.items.map((r) => ({ ...r }));
    };
    /* What the new goods are called, or what they sell for: "30", "98 ka aata hai, 125 mein bechte hain". */
    if (w.intent === "item.add" && !question && !cust) {
      const named = w.need === "item" ? namedNow(text, look) : [];
      const gap = w.ent?.fresh?.find((f) => f.price === undefined);
      const now = gap && !items.length && numbers.length ? priceFor(gap, text) : undefined;
      if (named.length || now) {
        fill();
        ent.fresh = named.length ? named : w.ent!.fresh!.map((f) => (f === gap ? now! : f));
        ent.money = ent.fresh.length === 1 ? ent.fresh[0].price : undefined;
        return done("item.add", 0.9);
      }
      // Not new after all, but one of those that were offered.
      if (w.was && items.length === 1 && !items[0].missing && !numbers.length) return done(w.was, 0.88);
    }
    // "Sharma ji 250 udhaar" is not the price that was asked for.
    const elsewhere = !!cust && /^(item|price|stock|expense|sale|day|home)\b/.test(w.intent);
    // "Sharma ji ko udhaar", "2 Maggi 1 bread": the goods say how much. "302 ne 2 Maggi liye" is a sentence of its own.
    const byGoods = w.need === "amount" && w.intent.startsWith("udhaar") && ent.money === undefined && !bare.length && items.length > 0 && items.every((r) => r.qty !== undefined);
    if (byGoods && w.intent === "udhaar.add" && !question && (!cust || cust.id === w.customer)) {
      fill();
      return done(w.intent, 0.9);
    }
    if ((w.need === "amount" || w.need === "qty") && amount !== undefined && !byGoods && !question && !elsewhere && items.length <= (w.items ? 1 : 0) && (w.intent !== "item.add" || toks.length <= 4)) {
      fill();
      if (w.need === "qty" && ent.items[0]) ent.items[0].qty = amount;
      else ent.money = amount;
      return done(w.intent, 0.9);
    }
    // "2 Maggi 1 bread kitna hua" is a sum of its own, not the name that was asked for.
    if (w.need === "item" && items.length && !(list && w.intent !== "stock.purchase")) {
      fill();
      return done(w.intent, 0.88);
    }
    if (w.need === "customer" && (cust || toks.length <= 3)) {
      if (!cust) nameNew(findNewName(text, toks, used, tongue));
      if (cust || ent.newName) {
        fill();
        return done(w.intent, 0.88);
      }
    }
    if (toks.length <= 3 && toks.some((t) => NO.has(t))) return done("confirm.no", 0.9);
    if (w.need === "date") {
      const l = later(toks, s.today, true);
      if (l?.on || (l?.at && w.ent?.note)) {
        ent.money = undefined;
        fill();
        if (w.ent?.note) ent.note = { ...w.ent.note, on: l.on, at: l.at };
        else ent.expires = l.on;
        return done(w.intent, 0.9);
      }
    }
    if (w.need === "text" && !question && toks.length > 1) {
      ent.note = { kind: "todo", text: noteFrom(text, s.today).text, on: later(toks, s.today)?.on ?? w.ent?.note?.on, at: later(toks, s.today)?.at ?? w.ent?.note?.at };
      return done("note.add", 0.85);
    }
    if (w.need === "supplier" && from) {
      fill();
      ent.payee = { id: from.id };
      return done(w.intent, 0.9);
    }
  }

  /* "Aaj cash kitna aaya", "aaj kitna udhaar diya": a part of the day's money, not the whole of it. */
  const portion = cust || backCust || items.length || ent.supplier || numbers.length ? undefined : askedPart(ent.date ? toks.filter((t) => !DATE_WORDS.has(t) && weekdayOf(t) < 0) : toks, !!ent.date);
  if (portion) {
    if (portion.part !== "all") ent.part = portion.part;
    ent.box = portion.box || undefined;
    return done(portion.part === "lent" || portion.part === "back" ? "udhaar.list" : "sales.total", 0.93);
  }

  /* "Rahul ke 200 baaki hain", "Rahul ke 200 aa gaye": whose money, and which way. */
  if (numbers.length === 1 && !items.length && !ent.supplier && !backCust) {
    const [n] = numbers;
    const fresh = cust ? undefined : findNewName(text, toks, used, tongue);
    // "Paper Boat aaya 20": people don't come by the dozen. The same as "20 Paper Boat aaye".
    const verb = toks[n.start - 1] ?? "";
    if (fresh && !question && !n.money && !n.unit && n.end === toks.length && fresh.start === 0 && !fresh.titled && !fresh.mark && !fresh.whose && CAME.test(verb) && n.start - 1 === tokenize(fresh.name).length && !givenName(fresh.name) && !NO_PERSON.has(toks[0]))
      return parse(`${n.v} ${fresh.name} ${verb}`, s, idx, ctx);
    const own = fresh && new Set([toks[fresh.start], ...tokenize(fresh.name)]);
    const way = (cust || fresh) && whoseMoney(toks.filter((t, i) => !(i >= n.start && i < n.end) && !(cust ? i >= cust.from && i < cust.end : own!.has(t)) && !HONORIFICS.has(t)));
    // "Gas cylinder 1900 ka aaya" is what it cost: only "Rahul ke 200" says whose the money is.
    const whose = !!fresh && (fresh.titled || fresh.whose || /^(ka|ke|ki|का|के|की|चे|ચા|ના|નું|નો)$/.test(toks[n.start - 1] ?? "")) && !/^(ka|ke|ki|का|के|की)$/.test(toks[n.end] ?? "");
    // "Ram Lal ne 100 diye": by a person not in the khata yet, and nothing else said.
    if (fresh && !way && !question && !NO_PERSON.has(toks[fresh.start])) {
      const rest = toks.map((t, i) => ({ t, i })).filter(({ t, i }) => !(i >= n.start && i < n.end) && !own!.has(t) && !HONORIFICS.has(t) && !TIME_OF_DAY.test(t));
      const by = rest.findIndex(({ t }) => /^(ne|ने|नी|એ|यांनी)$/.test(t));
      const joined = by < 0 && fresh.mark === "by";
      if ((by === 0 || joined) && rest.length > (joined ? 0 : 1) && bareMoney(rest.slice(joined ? 0 : 1).map((x) => x.t), () => false, lang === "en")) {
        nameNew(fresh);
        ent.money = n.v;
        ent.way = "in";
        return done("udhaar.pay", 0.9, "udhaar");
      }
    }
    if (fresh && way === "came" && !question && NO_PERSON.has(toks[fresh.start])) {
      ent.money = n.v;
      ent.unnamed = true;
      return done("udhaar.pay", 0.9);
    }
    if (fresh && way && !NO_PERSON.has(toks[fresh.start]) && (way !== "came" || whose)) {
      nameNew(fresh);
      if (question) return done(way === "came" ? "udhaar.pay" : "udhaar.get", 0.9, "udhaar");
      ent.money = n.v;
      ent.way = way === "came" ? "in" : "out";
      return done(way === "came" ? "udhaar.pay" : "udhaar.add", 0.92, "udhaar");
    }
    if (cust && way === "still" && !question && !ent.maybeNew && !(ent.customerOptions && ent.customerOptions.length > 1)) {
      // What the khata already has is shown, never added a second time.
      if (s.credit.reduce((a, e) => a + (e.customerId === cust.id ? e.amount : 0), 0) > 0) {
        ent.owes = n.v;
        return done("udhaar.get", 0.92, "udhaar");
      }
      ent.money = n.v;
      ent.way = "out";
      return done("udhaar.add", 0.92, "udhaar");
    }
  }

  if (plainly) {
    Object.assign(ent, plainly.ent);
    return done(plainly.intent, 0.93);
  }

  /* "Gupta ji ko 300 diye": handed to somebody by name, and nothing else said. That goes in their khata. */
  if (numbers.length === 1 && !items.length && !ent.supplier && !backCust && !question && !ent.maybeNew) {
    const [n] = numbers;
    const fresh = cust ? undefined : findNewName(text, toks, used, tongue);
    // "Gave Raju 100": English puts the name after the verb, and only a name people have will do there.
    const handed = !!fresh && lang === "en" && /^(gave|lent|handed)$/.test(toks[fresh.start - 1] ?? "") && (fresh.titled || givenName(fresh.name));
    const own = fresh && (fresh.titled || handed) ? new Set([toks[fresh.start], ...tokenize(fresh.name)]) : undefined;
    if ((cust && !(ent.customerOptions && ent.customerOptions.length > 1)) || own) {
      const rest = toks.filter((t, i) => !(i >= n.start && i < n.end) && !(cust ? i >= cust.from && i < cust.end : own!.has(t)) && !HONORIFICS.has(t) && !DATE_WORDS.has(t));
      if ((handed && rest.length === 1) || (/^(ko|को|ला|ને)$/.test(rest[0] ?? "") && bareMoney(rest.slice(1), () => false, lang === "en") === "went")) {
        if (fresh) nameNew(fresh);
        ent.money = n.v;
        ent.way = "out";
        return done("udhaar.add", 0.9, "udhaar");
      }
    }
  }

  /* "500 mile", "500 diye", and nothing else. */
  const lone = !cust && !items.length && !ent.supplier && numbers.length === 1;
  const inSum = (i: number) => i >= numbers[0].start && i < numbers[0].end;
  const only = lone ? bareMoney(toks, inSum, lang === "en") : undefined;
  const told = lone && !question && (!ent.date || /^(today|yesterday|daybefore|weekday)$/.test(ent.date.cue)) ? saleTold(toks, inSum, !!ent.date) : undefined;
  if (told) {
    ent.money = numbers[0].v;
    ent.takings = told === "day" || undefined;
    return done(told === "day" ? "day.close" : "sale.record", 0.92);
  }
  if (only && !(only === "went" && question)) {
    ent.money = numbers[0].v;
    if (question) return done("pay.check", 0.9);
    if (only === "went") return done("expense.add", 0.9);
    ent.unnamed = true;
    return done("udhaar.pay", 0.9);
  }

  // "Mujhe neend aa rahi hai" is about the owner, not the shelf.
  if (toks.length <= 8 && !items.length && !cust && !numbers.length && !ent.supplier && toks.some((t) => FEELS.has(t))) return done("smalltalk", 0.9);

  /* Area scores from cues, nudged by what was found. */
  for (const a of Object.keys(AREA_CUES) as Area[]) {
    const v = cueScore(free, AREA_CUES[a]);
    if (v) sc[a] = v;
  }
  const bump = (a: Area, v: number) => (sc[a] = (sc[a] ?? 0) + v);
  if (!cust && !backCust && (sc.udhaar || ent.money !== undefined || has(CUES.paid) || has(CUES.remind) || has(CUES.info)) && !sc.expense) nameNew(findNewName(text, toks, used, tongue));
  const someone = !!cust || !!ent.newName || backCust;
  /** "Gupta ji ko udhaar", and nothing more: the amount is asked next. */
  const toGive = someone && ent.caseMark === "to" && !question && !numbers.length && toks.length <= 5 && ENTRY.has(toks[toks.length - 1]) && !/^(jama|जमा|જમા)$/.test(toks[toks.length - 1]);

  const withQty = items.filter((r) => r.qty !== undefined).length;
  if (items.length || backItem) {
    bump("stock", 0.5);
    bump("sales", 0.2);
    bump("price", 0.15);
  }
  const amt = ent.money ?? bare[0]?.v;
  // "Safai wale ko 100 diye": work paid for is an expense.
  if (amt !== undefined && !question && !items.length && !cust && toks.some((t, i) => WORK.test(t) && !used.has(i)) && !toks.some((x) => ON_CREDIT.test(x))) {
    bump("expense", 2.4);
    sc.udhaar = 0;
  }
  // "Baaki": owed by a person, or left of an item.
  if (says(CUES.due)) bump(someone ? "udhaar" : items.length || backItem ? "stock" : "udhaar", someone ? 1.6 : 1.2);
  if (says(CUES.account)) bump(someone ? "udhaar" : "sales", someone ? 1.7 : 0.8);
  if (someone && (says(CUES.info) || says(CUES.lapsed))) bump("customers", 1.1);
  // "Aaj galle mein kitna aaya": a question about takings, not a closing note.
  if (sc.close && question && !numbers.length && !says(CLOSING)) {
    bump("sales", sc.close);
    sc.close = 0;
  }
  if (someone && amt !== undefined && says(CUES.got) && !items.length) bump("udhaar", 0.9);
  if (says(CUES.slow)) bump("sales", 1.7);
  if (says(CUES.howMuchIs) && (items.length || backItem || (!someone && !!findUnknownItem(text, toks, used, sized))) && !says(CUES.stillThere)) bump("price", 2);
  if (says(CUES.setHard) && (items.length || backItem)) bump("price", 0.9);
  if (says(CUES.set) && amt !== undefined && (items.length || backItem) && !someone) bump("price", 1.3);
  if (says(CUES.festival) && !someone) bump("season", ent.season ? 0.4 : 1.6);
  if (sc.season && (says(CUES.reorder) || sc.stock || says(CUES.prepare))) bump("season", 1.3);
  if (ent.voice === "off" && sc.voice) bump("voice", 1);
  if (says(CUES.cashBack) && amt !== undefined && !someone) bump("payments", 1.6);
  if (sc.smalltalk && toks.length > 4) sc.smalltalk -= 1.2;
  // "Kitne ka maal bika": how much was sold, not a price.
  if (sc.price && sc.sales && !items.length && !backItem) sc.price -= 1.4;
  if (ent.supplier && sc.udhaar && !someone) sc.udhaar = 0;
  // Two goods with amounts are an order, unless the sentence says they came in or went on somebody's khata.
  const arrived = withQty >= 1 && !question && !someone && says(ARRIVED);
  const onKhata = withQty >= 1 && !question && !!(cust || ent.newName || backCust) && ent.caseMark !== "by" && ent.caseMark !== "from" && (says(CUES.add) || toks.some((x) => ON_KHATA.has(x)));
  if (arrived) bump("stock", 1.4);
  else if (onKhata) bump("udhaar", 1.4);
  else if (withQty >= 2 || items.length >= 3) bump("order", 2.2 + 0.2 * items.length);
  if (someone) {
    bump("udhaar", cust || backCust ? 0.55 : 0.4);
    bump("customers", cust || backCust ? 0.45 : 0.2);
  }
  if (ent.money !== undefined) {
    bump("udhaar", 0.3);
    bump("payments", 0.35);
  }
  if (ent.season) bump("season", 1.8);
  if (ent.supplier) bump("stock", 0.9);
  if (ent.date) {
    bump("sales", 0.35);
    bump("payments", 0.1);
  }
  if (ent.lang && (toks.length <= 3 || sc.language)) bump("language", 1.2);
  if (says(CUES.reorder)) bump("stock", 0.7);
  if (says(CUES.low)) bump("stock", 0.8);
  if (says(CUES.check) && (amt !== undefined || sc.payments)) bump("payments", 0.9);
  if (has(CUES.remind) && (someone || sc.udhaar)) bump("udhaar", 1);
  if (has(CUES.paid) && someone) bump("udhaar", 0.8);
  if (has(CUES.lapsed)) bump("customers", 1);
  if (has(CUES.topCustomers)) bump("customers", 1.5);
  if (has(CUES.top) && !has(CUES.topCustomers)) bump("sales", 0.7);
  if (has(CUES.compare)) bump("sales", 0.6);
  if (has(CUES.sold) && items.length) bump("sales", 0.5);
  // A shelf count: "Maggi 11 bacha hai".
  const counting = items.length > 0 && items.length === withQty && !question && !someone && (says(CUES.count) || says(CUES.due)) && !says(CUES.purchase);
  if (counting) bump("stock", 1.6);
  // "24 Maggi aaya": stock came in.
  if (items.length && withQty && has(CUES.purchase) && !question && !someone) bump("stock", 1.2);
  // Money said with "aaya" and a question is a payment to check.
  if (ent.money !== undefined && question && !someone && !items.length) bump("payments", 0.6);
  // The closing note: cash counted, or what ran out and what people asked for in one breath.
  const closing = closingItems(toks, items, lang === "en");
  const cashNum = moneyNums[0]?.v ?? bare[0]?.v;
  counted = { closing, cash: cashNum };
  if (has(CUES.cash) && cashNum !== undefined && !question && !someone && !has(CUES.sold) && !ent.cashBack) bump("close", items.length ? (closing.any ? 3.4 : 0) : 1.8);
  if (sc.close && cashNum !== undefined) bump("close", 1.4);
  if (sc.close && items.length && closing.any) bump("close", 1);
  // "500 wale recharge 2 bike": sold, not spent.
  if (sc.expense && !question && toks.some((x) => SOLD_WORD.test(x))) sc.expense = 0;
  if (sc.expense) {
    if (cashNum !== undefined) bump("expense", 0.9);
    if (someone && !sc.expense) sc.expense = 0;
  }
  // "Stock market" is not stock.
  if (sc.limits) sc.limits += 1.2;
  if (sc.greet && toks.length > 4) sc.greet -= 0.8;
  if (sc.thanks && toks.length > 5) sc.thanks -= 0.8;
  if (sc.why && toks.length > 4 && Object.keys(sc).length > 1) sc.why -= 0.9;
  // Marathi "का?" alone means "why?".
  if (toks.length === 1 && (toks[0] === "का" || toks[0] === "kyu" || toks[0] === "kyun")) bump("why", 2);
  if (sc.order && !items.length) sc.order -= 1.5;
  if (ent.customer && sc.price && !items.length) sc.price -= 1;
  if (sc.voice && !sc.speed) sc.voice += 0.3;
  if (sc.undo && (items.length || someone || ent.money !== undefined)) sc.undo -= 0.7;

  // "Ek grahak Red Bull maang raha tha": wanted, and not kept. No cash was counted and nothing ran out.
  if (closing.askedAt && !question && !says(CUES.soldout) && !has(CUES.cash) && !moneyNums.length && !bare.some((n) => n.v >= 20 && !askedWord()?.split(" ").includes(String(n.v))) && !toks.some((t) => ON_KHATA.has(t) || /^(pais[ae]|money|discount|chhoot|पैसा|पैसे|छूट|પૈસા)$/.test(t)) && (items.length || askedWord())) {
    ent.wanted = true;
    return done("day.close", 0.9, "close");
  }

  // "Maggi mein kitna munafa hai": what each one earns stands beside its price.
  if (items.length === 1 && !items[0].missing && !numbers.length && !cust && !ent.date && toks.length <= 9 && toks.some((t) => /^(munaf[ae]a?|munaafa|margin|profit|fayda|faayda|faida|nafa|bachta|bachte|bachti|kamai|मुनाफा|मुनाफ़ा|मार्जिन|फायदा|फ़ायदा|नफा|बचता|बचते|सुटतात|નફો|માર્જિન|ફાયદો|બચે)$/.test(t))) return done("price.get", 0.9, "price");

  // "Naya maal aaya": what came, and how many?
  if (!question && !items.length && !someone && !ent.supplier && !numbers.length && toks.length <= 6 && says(ARRIVED) && toks.some((t) => GOODS_WORD.test(t)) && !toks.some((t, i) => !used.has(i) && plain(t) && !NOT_GOODS.test(t))) return done("stock.purchase", 0.85, "stock");

  // "Petrol ka kharcha likho": how much is asked next.
  if (sc.expense && amt === undefined && !question && !ent.date && !items.length && !someone && toks.length <= 7 && toks.some((t) => WRITE.has(t)) && !toks.some((t) => /^(dikha|bata|show|see|list|dekh|दिखा|बता|दाखव|બતાવ)/.test(t))) return done("expense.add", 0.85, "expense");

  // "Uska hisaab", "wo wala khata", when nobody has been named: whose?
  if (!someone && !items.length && !backItem && !ent.supplier && !ent.date && amt === undefined && toks.length <= 6 && toks.some((t, i) => THEIRS.has(t) || (THAT.has(t) && WALA_WORD.test(toks[i + 1] ?? ""))) && (says(CUES.account) || says(CUES.due) || toks.some((t) => ON_KHATA.has(t)))) return done("udhaar.get", 0.8, "udhaar");

  const ranked = (Object.entries(sc) as [Area, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const [top, topV] = ranked[0] ?? [undefined, 0];
  const second = ranked[1]?.[1] ?? 0;

  /* Short follow-ups reuse the last question: "aur Maggi?", "and yesterday?" */
  if ((topV < 1.05 || (followup && FOLLOW.has(toks[0] ?? ""))) && ctx.lastIntent && (followup || backref)) {
    const li = ctx.lastIntent;
    const itemish: IntentId[] = ["stock.level", "sales.item", "price.get"];
    const custish: IntentId[] = ["udhaar.get", "cust.info", "udhaar.remind"];
    const dateish: IntentId[] = ["sales.total", "pay.list", "sales.top", "sales.compare", "sales.item", "expense.list"];
    if (items.length && !withQty) {
      if (itemish.includes(li)) return done(li, 0.8, areaOf(li));
      if (li === "sales.total" || li === "sales.top") return done("sales.item", 0.75, "sales");
      if (li === "stock.low" || li === "stock.reorder" || li === "stock.soldout" || li === "stock.count" || li === "stock.purchase") return done("stock.level", 0.75, "stock");
    }
    if (cust && (li === "udhaar.list" || li === "udhaar.add" || li === "udhaar.pay")) return done("udhaar.get", 0.75, "udhaar");
    if (cust && (li === "cust.lapsed" || li === "cust.top")) return done("cust.info", 0.75, "customers");
    if ((cust || backCust) && custish.includes(li)) return done(li, 0.8, areaOf(li));
    if (ent.date && dateish.includes(li)) return done(li, 0.8, areaOf(li));
    if (ent.supplier && li === "stock.reorder") return done(li, 0.8, "stock");
  }
  // "Make it firm" after a reminder.
  if (ctx.lastIntent === "udhaar.remind" && (ent.tone || (ent.more && toks.length <= 3)) && !cust) return done("udhaar.remind", 0.9, "udhaar");

  // "Haan" with nothing waiting.
  if (toks.length <= 3 && !items.length && !cust && topV < 1.05) {
    if (toks.every((t) => YES.has(t) || HONORIFICS.has(t) || t === "hai" || t === "है")) return done("confirm.yes", 0.8);
    if (toks.every((t) => NO.has(t) || HONORIFICS.has(t))) return done("confirm.no", 0.8);
  }

  // "10 Maggi, 5 bread aaya": a list of goods, closed by the one word that says what happened to them.
  if (withQty >= 2 && withQty === items.length && !question && !someone && ent.money === undefined && !bare.length) {
    const tail = toks.slice(Math.max(...items.map((r) => r.end), ...numbers.map((n) => n.end)));
    const met = (c: string[]) => tail.length > 0 && tail.length <= 3 && hasCue(tail, c);
    const did: IntentId | undefined = met(ARRIVED) || met(CUES.purchase) ? "stock.purchase" : met(CUES.count) ? "stock.count" : met(CUES.soldout) ? "stock.soldout" : met(CUES.sold) || met(WENT) ? "sale.record" : undefined;
    if (did) return done(did, 0.9, did === "sale.record" ? "sales" : "stock");
  }

  /* "Maggi kitni bachi", and then "kitne ka hai", "kab khatam hogi": still Maggi. */
  if (ctx.lastSubject === "item" && ctx.lastItems?.length && !items.length && !someone && !backItem && !ent.supplier && !ent.date && !ent.season && !numbers.length && toks.length <= 5 && !findUnknownItem(text, toks, used, sized)) {
    const when = toks.some((t) => WHEN.test(t)) && (says(CUES.soldout) || says(CUES.low));
    if (when || (top === "price" && !says(CUES.set) && !says(CUES.setHard))) {
      ent.items = [{ ids: ctx.lastItems, word: "", start: -1, end: -1, score: 1 }];
      return done(when ? "stock.level" : "price.get", 0.85, when ? "stock" : "price");
    }
  }

  // "40 kar do" right after a price.
  if (ctx.lastIntent?.startsWith("price") && ctx.lastItems?.length && !items.length && amt !== undefined && toks.length <= 5 && (says(CUES.set) || toks.length === 1)) {
    ent.items = [{ ids: ctx.lastItems, word: "", start: -1, end: -1, score: 1 }];
    ent.money = amt;
    return done("price.set", 0.85, "price");
  }

  if (!top || topV < 0.45) {
    if (items.length) return settle("stock.level", 0.5, "stock");
    if (cust) return settle("cust.info", 0.5, "customers");
    if (ent.supplier) return settle("stock.reorder", 0.6, "stock");
    // "Crocin hai kya": something this shop doesn't list.
    const aboutMe = toks.some((t) => SELF.has(t)) && !question && !toks.some((t) => /^(paas|pass|chahiye|पास|चाहिए|हवे|हवं|કને|પાસે|જોઈએ)$/.test(t));
    ent.unknownItem = !aboutMe && toks.length <= 6 && (question || HAVE.has(toks.at(-1) ?? "")) ? findUnknownItem(text, toks, used, sized) : undefined;
    if (ent.unknownItem) return settle("stock.level", 0.45, "stock");
    if (ent.date) return settle("sales.total", 0.45, "sales");
    return settle("unknown", 0.2);
  }

  const conf = Math.max(0.5, Math.min(0.98, 0.62 + 0.12 * topV + 0.1 * (topV - second)));
  return settle(sub(top), conf, top);

  /* The rules and the trained model each have a say. The rules know this shop and what was said
     before; the model has met far more ways of asking. An intent whose parts are missing is out. */
  function settle(rule: IntentId, conf: number, area?: Area): Parse {
    // "Received 200 from Suresh", "रमेश ने 200 दिये": a person and money, even if the name is new.
    if (!cust && !question && !ent.supplier && ent.newName === undefined && (amt !== undefined || items.length) && !sc.expense && !sc.close && rule !== "pay.check") {
      const n = findNewName(text, toks, used, tongue);
      const said = ` ${toks.join(" ")} `;
      // "Gupta ji ne 3 Maggi liye": goods that somebody new took away.
      if (items.length ? (n?.mark === "by" || n?.titled) && TAKE.test(said) && items.some((r) => r.qty !== undefined) : n?.mark && (GAVE.test(said) || GET.test(said) || TAKE.test(said))) {
        nameNew(n);
        return done(items.length ? "udhaar.add" : "udhaar.pay", 0.8, "udhaar");
      }
      // "Gupta ji ko 300", and nothing more: on the first day everybody is new.
      if (n?.mark && !items.length && nothingElse(n)) {
        nameNew(n);
        return done(n.mark === "to" ? "udhaar.add" : "udhaar.pay", 0.8, "udhaar");
      }
    }
    const taught = s.phrases[mask.join(" ")] as IntentId | undefined;
    if (taught && INTENTS.includes(taught)) return done(taught, 0.97, areaOf(taught));
    if (mask.length < 2 || familiar(mask) < 0.34) return done(rule, conf, area);
    const anItem = items.length > 0 || backItem;
    const who = someone || !!findNewName(text, toks, used, tongue);
    const plain = !items.length && !cust && amt === undefined;
    const stranger = items.length || cust ? undefined : (ent.unknownItem ?? findUnknownItem(text, toks, used, sized));
    // "Colgate 8 hi bache hain", in a shop that never listed it: goods, not somebody's dues.
    const onShelf = !someone && !!stranger && numbers.length > 0 && says(CUES.count);
    const fits: Partial<Record<IntentId, boolean>> = {
      "udhaar.get": who && !toGive && !onShelf,
      "udhaar.add": who && !onShelf && (amt !== undefined || items.length > 0 || toGive),
      "udhaar.pay": who && !onShelf,
      "udhaar.remind": who && !onShelf,
      "cust.info": who,
      "udhaar.list": !cust,
      "cust.lapsed": !cust,
      "cust.top": !cust,
      "sales.item": anItem,
      "sales.total": !items.length,
      "stock.level": anItem,
      "stock.low": !items.length,
      "stock.purchase": items.length > 0 || !!stranger,
      // "Is Maggi finished?" wants the count, not a line in the book.
      "stock.soldout": (items.length > 0 || !!stranger) && !question,
      "stock.count": items.length > 0 && (withQty > 0 || bare.length > 0),
      "price.get": anItem,
      "price.set": anItem && (amt !== undefined || withQty > 0),
      // "Maal aaya: 10 Maggi, 5 bread": it came in. Nobody ordered it.
      "order.read": items.length > 0 && !(arrived && !says(AREA_CUES.order)),
      "sale.record": amt !== undefined || withQty > 0,
      "expense.add": (amt !== undefined || withQty > 0) && !toks.some((x) => SOLD_WORD.test(x)),
      "settings.lang": !!ent.lang,
      "note.add": toks.length >= 3 && !question,
      "note.done": finished(seen) && !!noteLike(s, text),
      "owe.add": amt !== undefined && !cust && !!details("owe.add", seen).payee,
      "owe.pay": amt !== undefined && !cust && !!details("owe.pay", seen).payee,
      "owe.list": !cust && amt === undefined,
      sum: false,
      "item.add": false,
      "log.list": false,
      many: false,
      profit: plain,
      "loss.add": items.length > 0 && !question,
      "loss.list": !cust && amt === undefined,
      "expiry.add": items.length > 0 && !!later(toks, s.today)?.on,
      "expiry.list": !cust && amt === undefined,
      "staff.add": amt !== undefined && !items.length && !ent.supplier && aboutStaff(seen),
      "staff.leave": amt === undefined && !items.length && !cust && aboutStaff(seen, true),
      "staff.list": amt === undefined && !items.length && !cust && aboutStaff(seen, true),
      "home.take": amt !== undefined && !cust && !ent.supplier,
      "shop.health": plain,
      "shop.stuck": plain,
      "shop.quiet": plain,
      "shop.rivals": plain,
      greet: plain,
      thanks: plain,
      smalltalk: plain,
      help: plain,
      briefing: plain,
      why: plain,
    };
    const all = classify(mask);
    const open = all.filter((g) => fits[g.intent] !== false || g.intent === rule);
    const mass = open.reduce((a, g) => a + g.p, 0);
    const guesses = mass > 0.02 ? open.map((g) => ({ intent: g.intent, p: g.p / mass })) : open;
    let best = { intent: rule, s: -Infinity, p: 0 };
    for (const g of guesses) {
      const s = Math.log(g.p + 0.002) + (g.intent === rule ? 0.6 + 4 * Math.max(0, conf - 0.5) : 0);
      if (s > best.s) best = { intent: g.intent, s, p: g.p };
    }
    if (best.intent === rule && (conf > 0.55 || best.p > 0.45)) return done(rule, Math.max(conf, Math.min(0.98, best.p)), area);
    // These change the books, or the list, the moment they are understood: a weak guess is not enough.
    const rash = best.intent !== rule && AT_ONCE.has(best.intent) && best.p < 0.6;
    if (rash || (best.p < 0.36 && (conf <= 0.55 || best.intent !== rule))) {
      if (rule === "stock.level" && ent.unknownItem) return done(rule, conf, area);
      // A coin toss: offer the likeliest instead of picking one.
      options = guesses.filter((g) => fits[g.intent] !== false && g.intent !== "unknown" && g.p > 0.04).slice(0, 3).map((g) => g.intent);
      if (rule !== "unknown" && fits[rule] !== false && !options.includes(rule)) options = [...options.slice(0, 2), rule];
      if (rash && (rule === "unknown" || conf <= 0.55)) return done("unknown", Math.min(0.4, best.p));
      if (best.intent !== rule && conf > 0.55) return done(rule, Math.min(conf, 0.6), area);
      return done(best.p > 0.2 && best.intent !== "unknown" ? best.intent : "unknown", Math.min(0.4, best.p), areaOf(best.intent));
    }
    if (best.intent === rule) return done(rule, conf, area);
    const many = bare.find((n) => n.v < 5 || !isKind(toks[n.end] ?? ""));
    if (items.length === 1 && items[0].qty === undefined && many && ["stock.purchase", "stock.count", "sale.record"].includes(best.intent)) items[0].qty = many.v;
    if (stranger && !items.length && (best.intent === "stock.purchase" || best.intent === "stock.soldout")) ent.unknownItem = stranger;
    if (best.intent === "expense.add") ent.money ??= amt ?? items.find((r) => r.qty !== undefined)?.qty;
    return done(best.intent, Math.min(0.95, best.p), areaOf(best.intent));
  }

  function sub(a: Area): IntentId {
    const anItem = items.length > 0 || backItem;
    switch (a) {
      case "sales":
        if (has(CUES.compare)) return "sales.compare";
        if (has(CUES.top) || ent.slow) return "sales.top";
        if (items.length) return has(CUES.sold) && !question && (withQty || ent.money !== undefined) ? "sale.record" : "sales.item";
        if (has(CUES.sold) && !question && (ent.money ?? bare[0]?.v) !== undefined) return "sale.record";
        if (backItem) return "sales.item";
        if (has(CUES.sold) && question) {
          ent.unknownItem = findUnknownItem(text, toks, used, sized);
          if (ent.unknownItem) return "sales.item";
        }
        return "sales.total";
      case "stock":
        if (ent.season && !items.length) return "stock.season";
        if (items.length) {
          if (has(CUES.purchase) && !question && withQty) return "stock.purchase";
          if (counting) return "stock.count";
          if (has(CUES.soldout) && !question && !has(CUES.low)) return "stock.soldout";
          if (has(CUES.reorder) && !question && withQty) return "stock.purchase";
          if (has(CUES.reorder) && ent.supplier) return "stock.reorder";
          return "stock.level";
        }
        if (backItem && !has(CUES.reorder)) return "stock.level";
        if (has(CUES.reorder) || ent.supplier) return "stock.reorder";
        if (!has(CUES.low)) {
          ent.unknownItem = findUnknownItem(text, toks, used, sized);
          if (ent.unknownItem) return "stock.level";
        }
        return "stock.low";
      case "payments":
        // A named amount means that payment: "someone sent 6000".
        if (says(CUES.check) || ent.cashBack || (amt !== undefined && amt >= 50)) return "pay.check";
        return "pay.list";
      case "customers":
        if (has(CUES.topCustomers)) return "cust.top";
        if (cust || backCust || (ent.newName && has(CUES.info))) return "cust.info";
        return "cust.lapsed";
      case "udhaar":
        if (has(CUES.remind)) return "udhaar.remind";
        if (someone) {
          const amount = ent.money ?? bare[0]?.v;
          if ((ent.caseMark === "by" || ent.caseMark === "from") && amount !== undefined && !has(CUES.add)) return "udhaar.pay";
          if (says(CUES.got) && amount !== undefined && !items.length && ent.caseMark !== "to") return "udhaar.pay";
          if (says(CUES.paid) && ent.caseMark !== "to") return amount !== undefined || !question ? "udhaar.pay" : "udhaar.get";
          if ((amount !== undefined || items.length) && (says(CUES.add) || !question)) return "udhaar.add";
          // "Gupta ji ko udhaar likho": the amount is asked next.
          if (says(CUES.add) && !question && ent.caseMark !== "by" && ent.caseMark !== "from") return "udhaar.add";
          if (toGive) return "udhaar.add";
          return "udhaar.get";
        }
        return has(CUES.add) && !question && (ent.money ?? bare[0]?.v) !== undefined ? "udhaar.add" : "udhaar.list";
      case "price": {
        if (has(CUES.set) && (ent.money !== undefined || bare.length || withQty) && !question) return "price.set";
        if (says(CUES.setHard) && anItem && !question) return "price.set";
        if (!anItem) ent.unknownItem = findUnknownItem(text, toks, used, sized);
        return "price.get";
      }
      case "expense": {
        const amount = ent.money ?? bare[0]?.v ?? items.find((r) => r.qty !== undefined)?.qty;
        if (amount === undefined || question) return "expense.list";
        ent.money = amount;
        return "expense.add";
      }
      case "close":
        return "day.close";
      case "undo":
        return "undo.last";
      case "order":
        return "order.read";
      case "briefing":
        return "briefing";
      case "why":
        return "why";
      case "help":
        return "help";
      case "greet":
        return "greet";
      case "thanks":
        return "thanks";
      case "smalltalk":
        return "smalltalk";
      case "limits":
        return "limits";
      case "language":
        return "settings.lang";
      case "speed":
        return "settings.speed";
      case "voice":
        return "settings.voice";
      case "season":
        return "stock.season";
    }
  }

  /**
   * "Nahi, 400", "Gupta ji ko", "udhaar nahi, jama": one thing about the open draft changes and the rest stays.
   * Only when every word is about that. One other word and it is a sentence of its own: "Raju ko 100 diye", "bijli bill 900".
   */
  function correct(d: NonNullable<Context["pending"]>, yes: boolean, no: boolean): Parse | "same" | undefined {
    if (items.some((r) => r.missing)) return undefined;
    const kind = d.intent.split(".")[0];
    const own = ON_DRAFT[kind];
    if (!own) return undefined;
    const ledger = kind === "udhaar";
    // "Mehta 340" while an order waits is about Mehta aunty, not about the order.
    if (!ledger && cust) return undefined;
    /** "400 nahi, 500" and "not 400, 500": the one refused is not the one meant. */
    const refused = (a: number, b: number) => NO.has(toks[b] ?? "") || toks[a - 1] === "not";

    // Someone else? Look past the name that is being refused or repeated.
    let who = ledger && cust ? cust : undefined;
    const named = new Set<number>();
    const before = idx.customers.find((c) => c.id === d.ent.customer?.id);
    if (before) toks.forEach((t, i) => before.words.some((w, k) => tokScore(t, keys[i], w, before.keys[k]) >= 0.93) && named.add(i));
    if (who && (who.id === before?.id || refused(who.from, who.end))) who = findCustomer(toks, keys, idx, new Set([...used, ...named])) ?? undefined;
    if (who) for (let k = who.from; k < who.end; k++) named.add(k);
    const fresh = ledger && !who ? findNewName(text, toks, new Set([...used, ...named]), tongue) : undefined;
    if (fresh) fresh.name.split(/\s+/).forEach((_, k) => named.add(fresh.start + k));

    const inNumber = (i: number) => numbers.some((n) => i >= n.start && i < n.end);
    if (!toks.every((t, i) => inNumber(i) || used.has(i) || named.has(i) || FIXING.has(t) || YES.has(t) || NO.has(t) || MONEY.has(t) || BACKREF.has(t) || HONORIFICS.has(t) || own.has(t))) return undefined;

    const nums = [...moneyNums, ...bare];
    const kept = nums.length > 1 ? nums.filter((n) => !refused(n.start, n.end)) : nums;
    const costOnly = d.ent.cost !== undefined && d.ent.money === undefined;
    const old = d.ent.money ?? d.ent.cost ?? d.ent.items[0]?.qty;
    const amount = (kept.find((n) => n.v !== old) ?? kept[0])?.v;

    // Money going the other way: "udhaar nahi, wapas diye".
    let intent = d.intent;
    if (ledger) {
      const x = ` ${toks.filter((_, i) => !refused(i, i + 1)).join(" ")} `;
      const back = toks.map(backMark).find(Boolean);
      const into = BACK.test(x) || / (paid|back|deposit|deposited) /.test(x) || (back === "by" && !TAKE.test(x));
      const out = OWES.test(x) || back === "to";
      if (into !== out) intent = into ? "udhaar.pay" : "udhaar.add";
    }

    const person = who?.id ?? fresh?.name;
    const thing = !ledger && items.length === 1 && d.ent.items.length === 1 && items[0].ids[0] !== d.ent.items[0].ids[0] ? items[0] : undefined;
    // A name with an amount, or a name on its own, could just as well be something new.
    if ((person || thing) && !no && (amount !== undefined || !(who ? ent.caseMark : fresh?.mark) || toks.some((t) => ENTRY.has(t)))) return undefined;
    if (!ledger && items.length && !thing) return undefined;
    const e: Entities = { ...d.ent, numbers, wayUnsure: undefined, way: undefined };
    if (person) Object.assign(e, { customer: who && { id: who.id, word: who.word, score: who.score, start: who.start, end: who.end }, customerOptions: who && who.ties.filter((id) => id !== before?.id).length > 1 ? who.ties : undefined, maybeNew: undefined, newName: fresh?.name });
    if (thing) e.items = [{ ...thing, qty: thing.qty ?? d.ent.items[0].qty }];
    if (amount !== undefined) {
      if ((kind === "stock" || kind === "sale" || kind === "loss") && e.items.length) {
        // Which of several items? Not ours to guess.
        if (e.items.length > 1) return undefined;
        e.items = [{ ...e.items[0], qty: amount }];
      } else if (costOnly) e.cost = amount;
      else e.money = amount;
    }
    if (intent === d.intent && !person && !thing) {
      if (amount === undefined) return undefined;
      if (amount === old && yes && !no) return "same";
      if (amount === old && no) return undefined;
    }
    return { text, tokens: toks, lang, script, intent, confidence: 0.9, areaScores: sc, ent: e, question, followup, backref, mask, options: undefined, fix: true };
  }

  /** "Red Bull maang rahe the": an unknown name just before (or, in English, after) the words. */
  function askedWord(): string | undefined {
    if (!closing.askedAt) return undefined;
    const end = closing.askedAt.a;
    const at = lang === "en" ? closing.askedAt.b : Math.max(0, end - 4);
    return findUnknownItem(text, lang === "en" ? toks.slice(at) : toks.slice(at, end), new Set([...used].map((k) => k - at)), true);
  }

  /** Only the name, the amount and the small words between them. */
  function nothingElse(n: NonNullable<ReturnType<typeof findNewName>>): boolean {
    const own = new Set(tokenize(n.name));
    return toks.every((t, i) => own.has(t) || (i === n.start) || numbers.some((x) => i >= x.start && i < x.end) || MONEY.has(t) || HONORIFICS.has(t) || CASE_MARK.has(t) || /^(ka|ke|ki|का|के|की|चे|चा|ની|ના|નું|to|for|from|by)$/.test(t));
  }

  function isGoods(i: number): boolean {
    return items.some((r) => i >= r.start && i < r.end) || [...taken].some((n) => i >= n.start && i < n.end) || !!UNIT_WORDS[toks[i] ?? ""];
  }

  /** Nothing said but the goods, their supplier, the bill and how it was paid. */
  function justGoods(firm?: { start: number; end: number }): boolean {
    return (!cust || !!firm) && onlyDelivery(toks, (i) => (!!firm && i >= firm.start && i < firm.end) || isGoods(i) || numbers.some((n) => i >= n.start && i < n.end) || (!!from && i >= from.start && i < from.end) || HONORIFICS.has(toks[i]));
  }

  /** The figures of a delivery that count money. "125 ka ek" is the rate of one, "125 wale" the kind that sells at 125. */
  function billFigures() {
    return numbers.filter((n) => n.v >= 1 && !taken.has(n) && !ofDay(n) && !n.unit && !(n.v === 1 && PRICE_MARK.test(toks[n.start - 1] ?? "")) && !isKind(toks[n.end] ?? ""));
  }

  function nameNew(n: ReturnType<typeof findNewName>) {
    if (!n) return;
    ent.newName = n.name;
    ent.caseMark = n.mark;
    newAt = n.start;
  }

  function done(intent: IntentId, confidence: number, area?: Area): Parse {
    // Chosen by the model rather than the rules: the details still come from the sentence.
    if (DESK_INTENTS.has(intent) && !plainly) for (const [k, v] of Object.entries(details(intent, seen))) if ((ent as Record<string, unknown>)[k] === undefined) (ent as Record<string, unknown>)[k] = v;
    if (intent === "note.add" && ent.note && ent.note.kind !== "todo" && !ent.customer && !ent.newName) {
      if (backCust) ent.customer = { id: ctx.lastCustomer!, word: "", score: 0.9, start: -1, end: -1 };
      else nameNew(findNewName(text, toks, used, tongue));
    }
    if (intent === "loss.add" && items.length === 1 && items[0].qty === undefined && bare.length) items[0].qty = bare[0].v;
    if ((intent.startsWith("udhaar") || intent === "cust.info") && !ent.customer && backCust) ent.customer = { id: ctx.lastCustomer!, word: "", score: 0.9, start: -1, end: -1 };
    if ((intent.startsWith("udhaar") || intent === "cust.info") && !ent.customer && !ent.newName && !ent.unnamed) nameNew(findNewName(text, toks, used, tongue));
    if (ent.customer) ent.newName = undefined;
    // "Kal" is tomorrow when ordering and yesterday when looking back.
    if (intent === "stock.reorder" && ent.date?.cue === "yesterday" && toks.some((t) => KAL.has(t))) ent.date = { cue: "tomorrow" };
    if (intent === "pay.check" && ent.money === undefined && (bare[0]?.v ?? 0) >= 10) ent.money = bare[0].v;
    if (intent === "stock.season" && !ent.season) ent.festival = toks.find((t) => FESTIVALS.has(t));
    if (["udhaar.add", "udhaar.pay", "price.set", "sale.record"].includes(intent) && ent.money === undefined && ent.cost === undefined && !ent.partly) {
      // In a price change the number beside the item is the price: "Maggi 16 kar do".
      // The "ek" of "ek grahak" is not a rupee.
      ent.money = bare.find((n) => n.v !== 1 || /^\d/.test(toks[n.start]))?.v ?? (intent === "price.set" ? (items[0]?.said ?? items[0]?.qty) : undefined);
    }
    // "20 Maggi aaye 1450 diye": what is left over after the goods is what they came to.
    // "HUL ka maal aaya 1450 ka, 20 Maggi 10 Surf": what came is said too, so it goes on the shelf as well.
    if (intent === "owe.add" && ent.wayUnsure && items.length && items.every((r) => r.qty !== undefined && !r.missing)) [intent, ent.wayUnsure] = ["stock.purchase", undefined];
    if (intent === "stock.purchase" && items.length && items.every((r) => r.qty !== undefined)) {
      const sums = billFigures();
      ent.bill = justGoods() ? settled(toks, sums) : undefined;
      if (ent.bill?.total !== undefined) ent.money = ent.bill.total;
      else if (ent.money === undefined && sums.length === 1) ent.money = sums[0].v;
      // "…, 5 tarikh tak dena hai".
      if (ent.money) ent.due ??= ahead?.on;
    }
    // In "baaki kal" and "kal dena hai", "kal" is tomorrow: it isn't the day the goods came as well.
    if (ent.due && ent.date) {
      const spans = (ahead?.on ? ahead : later(toks, s.today, true))?.spans ?? [];
      const inDue = (i: number) => spans.some(([a, b]) => i >= a && i < b);
      if (!toks.some((t, i) => !inDue(i) && (KAL.has(t) || weekdayOf(t) >= 0 || PARSO.has(t)))) ent.date = undefined;
    }
    // Who gave whom: the grammar decides, whatever else was guessed. A wrong way round costs a friendship.
    if (!ent.way && (intent === "udhaar.add" || intent === "udhaar.pay") && ent.money !== undefined && !question && (cust || newAt >= 0 || (backCust && !ctx.pending))) {
      const back = cust || newAt >= 0 ? undefined : toks.map(backMark).find(Boolean);
      ent.way = wayOf(toks, back ?? ent.caseMark, cust ? cust.from : newAt, lang, says(CUES.add));
      if (ent.way === "out") intent = "udhaar.add";
      else if (ent.way === "in" && !items.length) intent = "udhaar.pay";
      else if (!ent.way && !items.length) ent.wayUnsure = true;
    }
    // Read further down, so an answer to "how much cash?" gets here without it.
    if (intent === "day.close" && counted) {
      ent.money = ent.wanted ? undefined : counted.cash;
      ent.soldout = counted.closing.soldout;
      ent.asked = counted.closing.asked;
      ent.unknownItem = askedWord();
    }
    // An udhaar with nobody found in it is asked about. It is never called an expense.
    if (intent === "expense.add" && !ent.supplier && !question && toks.some((t) => ON_CREDIT.test(t))) {
      intent = "udhaar.add";
      ent.way = "out";
    }
    if (intent === "expense.add") {
      const words = toks.filter((t, k) => !numbers.some((n) => k >= n.start && k < n.end) && !ofDay({ start: k }) && !MONEY.has(t) && !SPENT_SKIP.has(t) && !HANDED_OVER.has(t) && !DATE_WORDS.has(t) && !/^(the|a|an|my|our)$/.test(t));
      ent.spentOn = words.slice(0, 4).map((t) => showWord(text, t)).join(" ") || ent.spentOn;
    }
    // A number with no place in the answer means something was missed.
    const dates = numbers.length ? (later(toks, s.today, intent === "note.add" || intent === "expiry.add" || intent === "owe.add")?.spans ?? []) : [];
    const spare = numbers.some(
      (n) =>
        !taken.has(n) &&
        n.v !== ent.money &&
        n.v !== ent.leave &&
        !ent.items.some((r) => r.qty === n.v) &&
        (n.v > 1 || /\d/.test(toks[n.start] ?? "")) &&
        !dates.some(([a, b]) => n.start >= a && n.start < b) &&
        !ofDay(n) &&
        !(ent.partly && !taken.has(n)) &&
        // "20 Surf aaye, 125 wale": which kind, not a sum left over. In "1450 ke, 500 diye" both figures are used.
        !(intent === "stock.purchase" && isKind(toks[n.end] ?? "")) &&
        !((intent === "stock.purchase" || intent === "owe.add") && (ent.bill?.total !== undefined || (ent.bill?.half && n.v < 1))),
    );
    apartFrom();
    return { text, tokens: toks, lang, script, intent, confidence, area, areaScores: sc, ent, question, followup, backref, mask, options, spare: (intent !== "item.add" && !ent.wanted && spare) || undefined };
  }

  /** Goods that aren't on the list have helped to understand the sentence; from here on they are named on their own. */
  function apartFrom() {
    const all = ent.items;
    const gone = all.filter((r) => r.missing);
    if (!gone.length) return;
    const keep = all.filter((r) => !r.missing);
    const still = (at?: number[]) => at?.map((i) => keep.indexOf(all[i])).filter((i) => i >= 0);
    if (ent.asked) ent.unknownItem ??= gone.find((r) => ent.asked!.includes(all.indexOf(r)))?.missing;
    Object.assign(ent, { items: keep, soldout: still(ent.soldout), asked: still(ent.asked), strays: gone.map((r) => ({ word: r.missing!, qty: r.qty, unit: r.unit, id: r.ids[0].startsWith("?") ? undefined : r.ids[0] })) });
    if (!keep.length) ent.unknownItem ??= gone[0].missing;
  }
}

/** The parts of an order that match nothing in the shop: "2 Red Bull" → { qty: 2, word: "Red Bull" }. */
export function unknownLines(text: string, idx: ShopIndex): { qty: number; word: string }[] {
  const out: { qty: number; word: string }[] = [];
  for (const part of text.split(/[,;\n+&।]|\b(?:and|aur|ane|ani)\b|(?:^|\s)(?:और|आणि|અને)(?=\s)/i)) {
    const toks = tokenize(part);
    if (!toks.length || toks.length > 8) continue;
    const keys = toks.map((t) => phon(t));
    if (findItems(toks, keys, idx).length || findCustomer(toks, keys, idx, new Set())) continue;
    const nums = numbersIn(toks, new Set(), new Set());
    const used = new Set<number>();
    for (const n of nums) for (let k = n.start; k < n.end; k++) used.add(k);
    const word = findUnknownItem(part, toks, used);
    if (word && nums.length) out.push({ qty: nums[0].v, word });
  }
  return out;
}

/** Items whose names are closest to an unknown word, for "did you mean". */
export function nearItems(word: string, idx: ShopIndex, n = 3): string[] {
  const said = tokenize(word).filter((t) => !/\d/.test(t));
  const long = said.filter((t) => t.length > 2);
  const keys = (long.length ? long : said).map((t) => phon(t));
  const best = new Map<string, number>();
  if (!keys.length) return [];
  for (const a of idx.aliases) {
    if (a.kind !== "item") continue;
    let sum = 0;
    let least = 1;
    for (const k of keys) {
      let m = 0;
      for (const w of a.keys) {
        const len = Math.max(k.length, w.length);
        if (len < 3) continue;
        const sim = 1 - lev(k, w, 4) / len;
        const head = k.slice(0, 2) === w.slice(0, 2) ? 0.12 : 0;
        m = Math.max(m, sim + head);
      }
      sum += m;
      least = Math.min(least, m);
    }
    // "Red Bull" and "Red Label" share a word and are not alike.
    const score = least < 0.5 ? 0 : sum / keys.length;
    if (score > (best.get(a.id) ?? 0)) best.set(a.id, score);
  }
  return [...best].filter(([, v]) => v >= 0.62).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id);
}

/** A language's name with any ending: "Hindi", "हिंदीत", "ગુજરાતીમાં". */
const LANG_WORD = new RegExp(`^(${LANG_NAMES.flatMap(([, w]) => w.filter((x) => !x.includes(" ")).map((x) => normalize(x))).join("|")})`);
const DATE_WORDS = new Set(DATE_CUES.flatMap(([, p]) => p.flatMap((x) => normalize(x).split(" "))));

export function areaOf(intent: IntentId): Area | undefined {
  const head = intent.split(".")[0];
  const map: Record<string, Area> = {
    sales: "sales",
    sale: "sales",
    stock: "stock",
    price: "price",
    pay: "payments",
    cust: "customers",
    udhaar: "udhaar",
    order: "order",
    day: "close",
    expense: "expense",
    undo: "undo",
  };
  return map[head];
}
