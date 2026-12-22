import type { CatalogueItem } from "../lib/models";
import { seeded } from "../lib/models";
import type { SourceId } from "../lib/sources";

/* Sample shop: Ramesh Kirana. Every household, item, price and payment is made up. */

export type Household = {
  id: string;
  name: string;
  flat: string;
  /** Visits as days ago, oldest first, with the record each visit left. */
  visits: { ago: number; source: SourceId; amount: number }[];
  /** Usual monthly spend at the shop, from the visits. */
  monthly: number;
};

function visits(agos: number[], sources: SourceId[], amounts: number[]) {
  return agos.map((ago, i) => ({ ago, source: sources[i % sources.length], amount: amounts[i % amounts.length] }));
}

export const HOUSEHOLDS: Household[] = [
  {
    id: "sharma",
    name: "Sharma ji",
    flat: "B-3",
    visits: visits(
      [66, 62, 58, 53, 49, 45, 41, 37, 33, 29, 25, 21, 17, 13],
      ["upi", "upi", "wa", "upi", "khata", "upi", "wa"],
      [212, 480, 365, 520, 290, 610, 395],
    ),
    monthly: 3200,
  },
  {
    id: "mehta",
    name: "Mehta ji",
    flat: "A-12",
    visits: visits([63, 56, 49, 42, 35, 28, 21, 14, 7, 2], ["wa", "wa", "upi"], [137, 162, 118]),
    monthly: 600,
  },
  {
    id: "gupta",
    name: "Gupta ji",
    flat: "C-7",
    visits: visits([65, 56, 47, 38, 29, 20, 10], ["khata", "khata", "upi"], [340, 280, 410]),
    monthly: 1100,
  },
  {
    id: "khan",
    name: "Khan sahab",
    flat: "D-1",
    visits: visits(
      [70, 67, 64, 61, 58, 55, 52, 49, 46, 43, 40, 37, 34, 31, 28, 25, 21],
      ["upi", "upi", "khata"],
      [60, 45, 80, 55],
    ),
    monthly: 600,
  },
];

export type StockItem = {
  id: string;
  name: string;
  short: string;
  packName: string;
  packSize: number;
  /** Units sold per day for the last 42 days, oldest first. */
  sales: number[];
  /** Days the shelf was empty, aligned with sales. */
  stockout: boolean[];
  onShelf: number;
  supplier: string;
  /** JS weekday of the salesman's visit (0 = Sunday). */
  visitDay: number;
  history: { visit: string; bought: string; lasted: string }[];
};

function series(seed: number, days: number, mean: number, zeroChance: number, lumps = 1) {
  const r = seeded(seed);
  return Array.from({ length: days }, (_, i) => {
    if (r() < zeroChance) return 0;
    const weekend = i % 7 === 5 || i % 7 === 6 ? 1.25 : 1;
    const v = mean * weekend * (0.65 + r() * 0.7) * (lumps > 1 && r() < 0.3 ? lumps : 1);
    return Math.max(0, Math.round(v));
  });
}

function withStockouts(sales: number[], days: number[]) {
  const s = [...sales];
  const out = s.map(() => false);
  for (const d of days) {
    s[d] = 0;
    out[d] = true;
  }
  return { sales: s, stockout: out };
}

const maggi = withStockouts(series(11, 42, 17, 0.02), [33, 34]);
const atta = withStockouts(series(23, 42, 1.4, 0.38, 2), []);
const surf = withStockouts(series(37, 42, 2.2, 0.3), [12]);

export const STOCK_ITEMS: StockItem[] = [
  {
    id: "maggi",
    name: "Maggi 70g",
    short: "Maggi",
    packName: "carton",
    packSize: 48,
    ...maggi,
    onShelf: 50,
    supplier: "the Thursday salesman",
    visitDay: 4,
    history: [
      { visit: "3 visits ago", bought: "2 cartons", lasted: "7 days" },
      { visit: "2 visits ago", bought: "2 cartons", lasted: "6 days" },
      { visit: "Last visit", bought: "2 cartons", lasted: "5 days, out on Tuesday" },
    ],
  },
  {
    id: "atta",
    name: "Aashirvaad atta 5 kg",
    short: "Atta 5 kg",
    packName: "bag",
    packSize: 1,
    ...atta,
    onShelf: 6,
    supplier: "the Wednesday salesman",
    visitDay: 3,
    history: [
      { visit: "3 visits ago", bought: "10 bags", lasted: "7 days" },
      { visit: "2 visits ago", bought: "8 bags", lasted: "7 days" },
      { visit: "Last visit", bought: "10 bags", lasted: "7 days" },
    ],
  },
  {
    id: "surf",
    name: "Surf Excel 1 kg",
    short: "Surf 1 kg",
    packName: "box of 6",
    packSize: 6,
    ...surf,
    onShelf: 9,
    supplier: "the Monday salesman",
    visitDay: 1,
    history: [
      { visit: "3 visits ago", bought: "2 boxes", lasted: "7 days" },
      { visit: "2 visits ago", bought: "3 boxes", lasted: "7 days" },
      { visit: "Last visit", bought: "2 boxes", lasted: "6 days" },
    ],
  },
];

/** The sample shop's last 240 UPI payments, in rupees. */
export const PAYMENTS: number[] = (() => {
  const r = seeded(4242);
  const out: number[] = [];
  for (let i = 0; i < 240; i++) {
    // Box-Muller, log-normal around a ₹160 median.
    const u = Math.max(1e-9, r());
    const v = r();
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    out.push(Math.max(10, Math.round(Math.exp(Math.log(160) + 0.78 * z) / 5) * 5));
  }
  return out;
})();

export type PaymentPreset = {
  id: string;
  label: string;
  amount: number;
  newPayer: boolean;
  hour: number;
  cashBack: boolean;
  payer: string;
};

export const PAYMENT_PRESETS: PaymentPreset[] = [
  { id: "rahul", label: "Rahul, morning milk", amount: 240, newPayer: false, hour: 7, cashBack: false, payer: "RAHUL S" },
  {
    id: "trap",
    label: "Stranger, 7:32 PM",
    amount: 4800,
    newPayer: true,
    hour: 19,
    cashBack: true,
    payer: "+91 98••• ••412",
  },
  {
    id: "bulk",
    label: "New family, monthly ration",
    amount: 1850,
    newPayer: true,
    hour: 11,
    cashBack: false,
    payer: "PRIYA K",
  },
];

export const CATALOGUE: CatalogueItem[] = [
  { id: "maggi", name: "Maggi 70g", unit: "pack", price: 15, aliases: ["maggi", "maggie", "magi", "noodles"] },
  {
    id: "atta",
    name: "Aashirvaad atta",
    unit: "kg",
    price: 62,
    aliases: ["atta", "aata", "aataa", "gehu atta", "aashirvaad"],
  },
  { id: "soap", name: "Soap", unit: "pack", price: 0, aliases: ["sabun", "saabun", "soap"], category: "soap" },
  { id: "lifebuoy", name: "Lifebuoy 125g", unit: "pack", price: 45, aliases: ["lifebuoy", "lifeboy", "soap"] },
  { id: "dettol", name: "Dettol soap 125g", unit: "pack", price: 55, aliases: ["dettol", "soap"] },
  { id: "parle", name: "Parle-G 100g", unit: "pack", price: 10, aliases: ["parle g", "parleg", "parle", "biscuit", "biskut"] },
  { id: "milk", name: "Amul Taaza 500 ml", unit: "pack", price: 28, aliases: ["doodh", "dudh", "milk", "taaza"] },
  { id: "dahi", name: "Dahi 400 g", unit: "pack", price: 35, aliases: ["dahi", "curd"] },
  { id: "sugar", name: "Sugar", unit: "kg", price: 46, aliases: ["cheeni", "chini", "shakkar", "sugar"] },
  { id: "tea", name: "Tata Tea Premium 250g", unit: "pack", price: 130, aliases: ["chai patti", "chai", "tea", "patti"] },
  { id: "oil", name: "Fortune sunflower oil 1 L", unit: "pack", price: 155, aliases: ["tel", "oil", "fortune"] },
  { id: "eggs", name: "Eggs", unit: "piece", price: 7, aliases: ["anda", "ande", "egg", "eggs"] },
  { id: "bread", name: "Bread 400 g", unit: "pack", price: 45, aliases: ["bread", "double roti"] },
  { id: "salt", name: "Tata Salt 1 kg", unit: "pack", price: 28, aliases: ["namak", "salt"] },
  { id: "dal", name: "Toor dal", unit: "kg", price: 160, aliases: ["toor dal", "tuvar dal", "dal", "daal", "toor", "tuvar"] },
  { id: "rice", name: "Rice", unit: "kg", price: 60, aliases: ["chawal", "chaawal", "rice"] },
  { id: "jam", name: "Kissan jam 200g", unit: "pack", price: 75, aliases: ["kissan jam", "jam", "kissan"] },
];

export const ORDER_HOUSEHOLDS = [
  { id: "mehta", name: "Mehta ji", usual: { soap: "lifebuoy" } as Record<string, string> },
  { id: "gupta", name: "Gupta ji", usual: { soap: "dettol" } as Record<string, string> },
  { id: "new", name: "A new number", usual: {} as Record<string, string> },
];

export const ORDER_SAMPLES = [
  { label: "Mehta ji's message", household: "mehta", text: "Bhaiya 2 Maggi, 1 kilo aata aur vo wala sabun bhej do" },
  { label: "A longer one", household: "gupta", text: "do kilo cheeni, chai patti, ek darjan ande aur 2 dahi" },
  { label: "A new customer", household: "new", text: "5 kg atta, tel 1, sabun and kurkure please" },
];

export type Udhaar = { id: string; name: string; amount: number; days: number; since: string; what: string };

export const UDHAAR: Udhaar[] = [
  { id: "pinto", name: "Pinto aunty", amount: 260, days: 47, since: "groceries, early November", what: "November ke saamaan" },
  { id: "khan", name: "Khan sahab", amount: 520, days: 32, since: "a month's milk and bread", what: "doodh aur bread" },
  { id: "joshi", name: "Joshi ji", amount: 1100, days: 18, since: "Diwali sweets order", what: "Diwali ki mithai" },
  { id: "gupta", name: "Gupta ji", amount: 340, days: 1, since: "atta and dal, yesterday", what: "atta aur dal" },
  { id: "verma", name: "Verma ji", amount: 180, days: 4, since: "milk and eggs", what: "doodh aur ande" },
];
