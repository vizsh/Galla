/* The ledger. Every change to a shop is an entry that is added and never edited; a mistake is
   fixed by an "undo" entry that points at it. The app, the sync server and the tests all replay
   the same entries through generate.ts, so they always agree on what the shop looks like. */
import type { DeliveryLine, Item, LossWhy, Note, PayMode, Payment, ShopTypeId, Supplier } from "./types.ts";

export type EntryData = {
  /** Udhaar. Positive: given. Negative: paid back. */
  credit: { customerId: string; amount: number; items?: string[]; what?: string };
  sale: { itemId?: string; qty: number; amount: number; mode: PayMode };
  /** End of the day: the cash counted in the box. */
  close: { cash: number };
  purchase: { itemId: string; qty: number };
  delivery: { supplierId: string; billNo: string; lines: DeliveryLine[]; total: number; demo?: boolean };
  /** The shelf was counted. `was` is what Galla showed just before. */
  count: { itemId: string; qty: number; was?: number };
  soldout: { itemId: string; was?: number };
  /** `cost` when the owner also said what it is bought at. */
  price: { itemId: string; price: number; from?: number; cost?: number };
  payment: Omit<Payment, "id">;
  checked: { paymentId: string; ok: boolean };
  /** Add an item, or replace one with the same id. */
  item: Item;
  supplier: Supplier;
  customer: { customerId: string; name: string; deva?: string };
  /** A word this shop uses for an item or a customer. */
  word: { word: string; itemId?: string; customerId?: string };
  /** A way of asking the owner explained by picking what they meant. */
  phrase: { mask: string; intent: string };
  /** Something people asked for that the shop didn't have. */
  asked: { word: string; itemId?: string };
  expense: { what: string; amount: number; home?: boolean };
  /** Something to remember, and later what became of it. */
  note: Omit<Note, "id" | "date" | "done">;
  noted: { id: string; status: "done" | "dropped" };
  /** What the shop owes a supplier. Positive: taken on credit. Negative: paid. */
  owe: { supplierId: string; amount: number; due?: string; what?: string };
  loss: { itemId: string; qty: number; why: LossWhy };
  expiry: { itemId: string; qty?: number; on: string };
  staff: { name: string; amount?: number; pay?: "advance" | "salary"; leave?: number };
  decision: { id: string; status: "done" | "later" };
  planned: { supplierId: string; date: string; lines: { itemId: string; qty: number }[] };
  undo: { id: string };
};

export type EntryKind = keyof EntryData;
export type EntryBy = "owner" | "helper" | "import" | "system";

type Envelope = {
  /** Made on the device that wrote it, unique forever: sending an entry twice changes nothing. */
  id: string;
  shop: string;
  device: string;
  by: EntryBy;
  /** When it was saved (UTC). */
  at: string;
  /** The business day it belongs to. */
  day: string;
};

export type Entry = { [K in EntryKind]: Envelope & { kind: K; data: EntryData[K] } }[EntryKind];
/** An entry before it is saved. */
export type Draft = { [K in EntryKind]: { kind: K; data: EntryData[K]; day?: string } }[EntryKind];

export const ENTRY_KINDS: EntryKind[] = [
  "credit", "sale", "close", "purchase", "delivery", "count", "soldout", "price", "payment", "checked", "item", "supplier",
  "customer", "word", "phrase", "asked", "expense", "note", "noted", "owe", "loss", "expiry", "staff", "decision", "planned", "undo",
];

/** Kinds that change which words and names the brain knows. */
export const DICTIONARY_KINDS = new Set<EntryKind>(["item", "supplier", "customer", "word"]);

/** What a helper's login may write. Money totals, prices and undoing others stay with the owner. */
export const HELPER_KINDS = new Set<EntryKind>(["credit", "sale", "purchase", "delivery", "count", "soldout", "customer", "word", "phrase", "asked", "note", "noted", "loss", "expiry", "planned", "undo"]);

let counter = 0;
/** Sortable by time, unique per device. */
export function newId(device: string, now = Date.now()): string {
  counter = (counter + 1) % 1296;
  const rnd = Math.floor(Math.random() * 1679616).toString(36).padStart(4, "0");
  return `${now.toString(36)}${counter.toString(36).padStart(2, "0")}${rnd}-${device.slice(0, 6)}`;
}

export function toEntry(d: Draft, env: { shop: string; device: string; by: EntryBy; today: string; now?: Date }): Entry {
  const now = env.now ?? new Date();
  return {
    id: newId(env.device, now.getTime()),
    shop: env.shop,
    device: env.device,
    by: env.by,
    at: now.toISOString(),
    day: d.day ?? env.today,
    kind: d.kind,
    data: d.data,
  } as Entry;
}

/** One order on every device: by the time saved, then by id. */
export const sortEntries = (es: Entry[]) => [...es].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1));

/** Ids cancelled by an undo. An undo can itself be undone. */
export function cancelled(sorted: Entry[]): Set<string> {
  const off = new Set<string>();
  for (let i = sorted.length - 1; i >= 0; i--) {
    const e = sorted[i];
    if (e.kind === "undo" && !off.has(e.id)) off.add(e.data.id);
  }
  return off;
}

export type ShopSeed = {
  id: string;
  type: ShopTypeId;
  name: string;
  area: string;
  seed: number;
  /** First day of the shop's records. */
  start: string;
  /** A sample shop has 90 days of generated history; a real one starts empty. */
  sample: boolean;
  entries: Entry[];
  clock: { offsetDays: number; hour?: number };
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown, max = 200): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Rejects anything malformed before it reaches the ledger: used on import and on the server. */
export function checkEntry(e: unknown): string | undefined {
  if (!e || typeof e !== "object") return "not an entry";
  const x = e as Record<string, unknown>;
  if (!isStr(x.id, 64)) return "bad id";
  if (!isStr(x.device, 64)) return "bad device";
  if (!["owner", "helper", "import", "system"].includes(x.by as string)) return "bad author";
  if (!isStr(x.at, 40) || Number.isNaN(Date.parse(x.at))) return "bad time";
  if (!isStr(x.day, 10) || !DAY.test(x.day)) return "bad day";
  if (!ENTRY_KINDS.includes(x.kind as EntryKind)) return "unknown kind";
  const d = x.data as Record<string, unknown>;
  if (!d || typeof d !== "object") return "no data";
  const amount = (v: unknown) => isNum(v) && Math.abs(v) <= 10_000_000;
  const qty = (v: unknown) => isNum(v) && v >= 0 && v <= 1_000_000;
  switch (x.kind as EntryKind) {
    case "credit":
      return isStr(d.customerId) && amount(d.amount) && d.amount !== 0 ? undefined : "bad udhaar entry";
    case "sale":
      return qty(d.qty) && amount(d.amount) && ["cash", "upi", "credit"].includes(d.mode as string) ? undefined : "bad sale";
    case "close":
      return amount(d.cash) && (d.cash as number) >= 0 ? undefined : "bad closing";
    case "purchase":
    case "count":
      return isStr(d.itemId) && qty(d.qty) ? undefined : "bad quantity";
    case "soldout":
      return isStr(d.itemId) ? undefined : "no item";
    case "price":
      return isStr(d.itemId) && amount(d.price) && (d.price as number) > 0 && (d.cost === undefined || amount(d.cost)) ? undefined : "bad price";
    case "delivery":
      return isStr(d.supplierId) && Array.isArray(d.lines) && d.lines.length <= 500 && d.lines.every((l) => l && isStr(l.itemId) && qty(l.qty) && isNum(l.cost)) && amount(d.total)
        ? undefined
        : "bad delivery";
    case "payment":
      return amount(d.amount) && (d.amount as number) > 0 && isStr(d.ts, 30) && typeof d.payer === "string" && typeof d.vpa === "string" ? undefined : "bad payment";
    case "checked":
      return isStr(d.paymentId) ? undefined : "no payment";
    case "item":
      return isStr(d.id) && isStr(d.name) && isNum(d.price) && Array.isArray(d.aliases) ? undefined : "bad item";
    case "supplier":
      return isStr(d.id) && isStr(d.name) && Array.isArray(d.days) ? undefined : "bad supplier";
    case "customer":
      return isStr(d.customerId) && isStr(d.name) ? undefined : "bad customer";
    case "word":
    case "asked":
      return isStr(d.word) ? undefined : "no word";
    case "phrase":
      return isStr(d.mask) && isStr(d.intent) && /^[a-z]+(\.[a-z]+)?$/.test(d.intent as string) ? undefined : "no phrase";
    case "expense":
      return isStr(d.what) && amount(d.amount) ? undefined : "bad expense";
    case "note":
      return isStr(d.text, 300) && ["todo", "promise", "keep"].includes(d.kind as string) && (d.on === undefined || (isStr(d.on, 10) && DAY.test(d.on))) && (d.at === undefined || /^\d{2}:\d{2}$/.test(String(d.at))) && (d.amount === undefined || amount(d.amount)) && (d.items === undefined || (Array.isArray(d.items) && d.items.length <= 100 && d.items.every((l) => l && isStr(l.itemId) && qty(l.qty))))
        ? undefined
        : "bad note";
    case "noted":
      return isStr(d.id, 64) && ["done", "dropped"].includes(d.status as string) ? undefined : "bad note";
    case "owe":
      return isStr(d.supplierId) && amount(d.amount) && d.amount !== 0 && (d.due === undefined || (isStr(d.due, 10) && DAY.test(d.due))) ? undefined : "bad supplier entry";
    case "loss":
      return isStr(d.itemId) && qty(d.qty) && (d.qty as number) > 0 && ["broken", "spoilt", "expired", "stolen", "home"].includes(d.why as string) ? undefined : "bad loss";
    case "expiry":
      return isStr(d.itemId) && (d.qty === undefined || qty(d.qty)) && isStr(d.on, 10) && DAY.test(d.on) ? undefined : "bad expiry date";
    case "staff":
      return isStr(d.name, 60) && (d.amount === undefined || (amount(d.amount) && (d.amount as number) > 0)) && (d.leave === undefined || (isNum(d.leave) && d.leave > 0 && d.leave <= 60)) && (d.amount !== undefined || d.leave !== undefined)
        ? undefined
        : "bad helper entry";
    case "decision":
      return isStr(d.id) && ["done", "later"].includes(d.status as string) ? undefined : "bad decision";
    case "planned":
      return isStr(d.supplierId) && Array.isArray(d.lines) ? undefined : "bad order list";
    case "undo":
      return isStr(d.id, 64) ? undefined : "nothing to undo";
  }
}
