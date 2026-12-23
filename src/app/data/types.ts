/* Shared types for the Galla app. Plain TypeScript (no enums), so Node can run the brain's eval directly. */

/** Languages the owner can use. The first five are complete in the core engine. */
export type LangCode = "en" | "hi" | "hinglish" | "mr" | "gu" | "ta" | "te" | "bn" | "kn" | "ml" | "pa";
export type FullLang = "en" | "hi" | "hinglish" | "mr" | "gu";
export const FULL_LANGS: FullLang[] = ["en", "hi", "hinglish", "mr", "gu"];
export const isFull = (l: LangCode): l is FullLang => (FULL_LANGS as string[]).includes(l);

export type ShopTypeId =
  | "kirana"
  | "stationery"
  | "medical"
  | "hardware"
  | "mobile"
  | "bakery"
  | "dairy"
  | "fruitveg"
  | "general";

export type UnitId =
  | "pc"
  | "pack"
  | "kg"
  | "l"
  | "bag"
  | "box"
  | "bottle"
  | "dozen"
  | "strip"
  | "tube"
  | "m"
  | "bunch"
  | "tray"
  | "coil"
  | "ream"
  | "set"
  | "svc";

export type Item = {
  id: string;
  /** Display name, usually the brand and size as printed: "Aashirvaad Atta 5 kg". */
  name: string;
  /** Short local word for loose items and produce, by language. */
  local?: { hi?: string; mr?: string; gu?: string };
  /** Other spellings and words people use, any script. */
  aliases: string[];
  unit: UnitId;
  cat: string;
  /** Selling price per unit, rupees. */
  price: number;
  /** Purchase cost per unit, rupees. */
  cost: number;
  /** The owner said what it costs. Otherwise it is the usual margin for such goods, and is called a guess. */
  costKnown?: boolean;
  supplier: string;
  /** Units per supplier case, the order multiple. */
  caseSize: number;
  /** Typical units sold per day; used only by the sample generator. */
  rate: number;
  /** Generic word group, e.g. "biscuit", for questions that name no brand. */
  group?: string;
  /** A service (photocopy, recharge): sold, never stocked. */
  service?: boolean;
  /** Added by the owner, not part of the shop type's pack. */
  custom?: boolean;
};

export type SupplierKind = "distributor" | "wholesaler" | "kitchen" | "mandi" | "van";

export type Supplier = {
  id: string;
  name: string;
  deva: string;
  /** Visit weekdays, 0 = Sunday. */
  days: number[];
  kind: SupplierKind;
  /** Other words for this supplier: "salesman", "doodhwala". */
  aliases: string[];
};

export type CustomerKind = "household" | "student" | "contractor" | "office" | "business";

export type Customer = {
  id: string;
  name: string;
  /** The name in Devanagari, for Hindi and Marathi answers. */
  deva: string;
  kind: CustomerKind;
  /** Average spend per visit, rupees. */
  spend: number;
  /** Usual gap between visits, days. */
  gap: number;
  /** Item ids this customer usually buys. */
  usual: string[];
  /** Takes udhaar (credit) sometimes. */
  credit: boolean;
  /** Stopped coming this many days ago (0 = still a regular). Sample data only. */
  lapsedDays: number;
  /** Masked UPI handle shown in payment alerts. */
  vpa: string;
  /** Nicknames this shop uses. */
  aliases?: string[];
};

export type Season = {
  id: string;
  name: Record<FullLang, string>;
  /** Peak days (YYYY-MM-DD, festivals move each year); demand ramps up over `lead` days before and fades over `tail` days after. */
  peaks: string[];
  lead: number;
  tail: number;
  /** Multiplier at the peak, by category id or item id. */
  boost: Record<string, number>;
  /** Words people use for this season or festival, any script. */
  words: string[];
};

export type ShopPack = {
  id: ShopTypeId;
  name: Record<FullLang, string>;
  sampleName: string;
  sampleArea: string;
  /** Average bill, rupees, and bills per day; shape the sample history. */
  avgBill: number;
  billsPerDay: number;
  upiShare: number;
  creditShare: number;
  /** Opening and closing hour. */
  hours: [number, number];
  cats: Record<string, Record<FullLang, string>>;
  groups: Record<string, string[]>;
  items: Item[];
  suppliers: Supplier[];
  customers: Customer[];
  seasons: Season[];
  /** Demand multiplier for the sample history. */
  scale: number;
};

/* ───────── records the shop keeps ───────── */

export type DayRecord = {
  date: string; // YYYY-MM-DD
  qty: Record<string, number>;
  /** Items whose shelf ran empty that day. */
  out: string[];
  upi: number;
  cash: number;
  credit: number;
  bills: number;
};

export type Payment = {
  id: string;
  ts: string; // ISO local time
  amount: number;
  payer: string;
  vpa: string;
  customerId?: string;
  newPayer: boolean;
  /** The payer asked for cash back ("sent by mistake"). */
  cashBack?: boolean;
  /** Owner marked it as checked in the bank app. */
  checked?: boolean;
  /** Bank reference number, when the alert has one. */
  ref?: string;
  demo?: boolean;
};

export type DeliveryLine = { itemId: string; qty: number; cost: number };

export type Delivery = {
  id: string;
  date: string;
  supplierId: string;
  billNo: string;
  lines: DeliveryLine[];
  total: number;
  demo?: boolean;
};

export type PayMode = "upi" | "cash" | "credit";

export type Visit = { customerId: string; date: string; amount: number; mode: PayMode };

export type CreditEntry = {
  id: string;
  customerId: string;
  date: string;
  /** Positive: credit given. Negative: money paid back. */
  amount: number;
  /** Free text from a voice or khata entry. */
  what?: string;
  /** Items taken on credit, when known. */
  items?: string[];
  source: "khata" | "app";
};

/** Something to remember: a job, a customer's word on when they will pay, or goods to keep for someone. */
export type Note = {
  id: string;
  /** The day it was said. */
  date: string;
  kind: "todo" | "promise" | "keep";
  /** In the owner's own words. */
  text: string;
  /** The day it is for, and the time if one was said (HH:MM). */
  on?: string;
  at?: string;
  customerId?: string;
  supplierId?: string;
  amount?: number;
  items?: { itemId: string; qty: number }[];
  done?: "done" | "dropped";
};

/** The shop's own udhaar with a supplier. Positive: goods taken on credit. Negative: paid. */
export type DueEntry = { id: string; supplierId: string; date: string; amount: number; due?: string; what?: string; source: "bill" | "app" };

/** Goods that left the shelf without being sold. */
export type LossWhy = "broken" | "spoilt" | "expired" | "stolen" | "home";
export type Loss = { id: string; date: string; itemId: string; qty: number; why: LossWhy };

export type Expiry = { id: string; date: string; itemId: string; qty?: number; on: string };

/** Money given to someone who works in the shop, or a day they were away. */
export type StaffEntry = { id: string; date: string; name: string; amount?: number; pay?: "advance" | "salary"; leave?: number };

/** How sure we are about a selling pace: a typical shop's figure, part own records, or all own. */
export type Basis = "typical" | "blend" | "own";

export type StockInfo = {
  /** False until the shelf is counted or a delivery is entered (real shops only). */
  known: boolean;
  /** Day of the last count or delivery the figure rests on. */
  asOf?: string;
  /** Worked out from the last count and the usual pace, not counted today. */
  estimated: boolean;
};

export type ShopData = {
  pack: ShopPack;
  items: Item[];
  byId: Record<string, Item>;
  suppliers: Supplier[];
  customers: Customer[];
  days: DayRecord[];
  stock: Record<string, number>;
  payments: Payment[];
  deliveries: Delivery[];
  visits: Visit[];
  credit: CreditEntry[];
  /** "Today" for this shop, YYYY-MM-DD, and the hour on the shop's clock. */
  today: string;
  hour: number;
  /** Day records end yesterday; today's partial sales sit here. */
  todayRec: DayRecord;
  decisions: Record<string, "done" | "later">;
  planned: { supplierId: string; itemId: string; qty: number; date: string }[];
  /** `home`: taken for the family, so it is not a cost of running the shop. */
  expenses: { id: string; date: string; what: string; amount: number; home?: boolean }[];
  notes: Note[];
  dues: DueEntry[];
  losses: Loss[];
  expiries: Expiry[];
  staff: StaffEntry[];
  asked: { id: string; date: string; word: string; itemId?: string }[];
  /** Ways of asking this shop has explained, as the model sees them. */
  phrases: Record<string, string>;
  /** Cash counted at closing, by day. */
  closed: Record<string, number>;
  empty: boolean;

  id: string;
  name: string;
  area: string;
  sample: boolean;
  /** First day with records, and how many days that is. */
  start: string;
  historyDays: number;
  stockInfo: Record<string, StockInfo>;
  /** Selling pace per day for real shops; sample shops work it out from their history. */
  pace?: Record<string, { rate: number; basis: Basis }>;
  /** Changes when words, names or items change, so indexes can be reused until then. */
  dictKey: string;
};

/** Eggs are bought by the tray and sold by the piece: how many pieces one tray holds. */
export const piecesIn = (it: Pick<Item, "unit" | "name">): number | undefined => (it.unit === "tray" ? Number(/\(tray of (\d+)\)/i.exec(it.name)?.[1]) || undefined : undefined);
