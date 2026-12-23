/* The shop, worked out from its ledger. A sample shop also gets 90 days of believable history,
   generated from a seed, so its books look the same on every visit and grow by a day when the
   clock moves. A real shop starts empty on the day it is set up. */
import { seeded } from "../../lib/models.ts";
import { addDays, dayNum, dayOfMonth, diffDays, fromDayNum, localISO, weekday } from "./dates.ts";
import { PACKS } from "./packs/index.ts";
import { cancelled, DICTIONARY_KINDS, sortEntries, type ShopSeed } from "./ledger.ts";
import type {
  Basis,
  CreditEntry,
  Customer,
  DayRecord,
  Delivery,
  DeliveryLine,
  Item,
  Payment,
  ShopData,
  ShopPack,
  ShopTypeId,
  StockInfo,
  Visit,
} from "./types.ts";

export type { ShopSeed } from "./ledger.ts";

export const HISTORY_DAYS = 90;

export function newSeed(type: ShopTypeId, sample: boolean, now = new Date(), own: { id?: string; name?: string; area?: string } = {}): ShopSeed {
  const pack = PACKS[type];
  return {
    id: own.id ?? `sample-${type}`,
    type,
    name: own.name ?? pack.sampleName,
    area: own.area ?? (own.name ? "" : pack.sampleArea),
    seed: 20270 + Object.keys(PACKS).indexOf(type) * 101,
    start: sample ? addDays(localISO(now), -HISTORY_DAYS) : localISO(now),
    sample,
    entries: [],
    clock: { offsetDays: 0 },
  };
}

/* ───────── small random tools ───────── */

function mix(a: number, b: number): number {
  let h = (a ^ 0x9e3779b9) + Math.imul(b, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) | 0;
}

function gauss(r: () => number) {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** Multiplicative noise with mean 1. */
const logn = (r: () => number, s: number) => Math.exp(gauss(r) * s - (s * s) / 2);

function poisson(lambda: number, r: () => number) {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss(r)));
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= r();
  } while (p > L);
  return k - 1;
}

/* ───────── the shape of a day ───────── */

const WEEKDAY = [1.24, 0.88, 0.92, 0.95, 0.97, 1.06, 1.2];

const footfall = (pack: ShopPack, h: number) =>
  1 + 1.2 * Math.exp(-((h - (pack.hours[0] + 2)) ** 2) / 4) + 1.6 * Math.exp(-((h - 19.5) ** 2) / 3);

/** Share of a day's sales done by this hour. */
export function hourShare(pack: ShopPack, hour: number): number {
  const [open, close] = pack.hours;
  if (hour <= open) return 0;
  if (hour >= close) return 1;
  let total = 0;
  let done = 0;
  for (let h = open; h < close; h += 0.25) {
    const x = footfall(pack, h) * 0.25;
    total += x;
    if (h + 0.25 <= hour) done += x;
    else if (h < hour) done += (x * (hour - h)) / 0.25;
  }
  return done / total;
}

/** A time of day, weighted by footfall, no later than `upTo`. */
function pickHour(pack: ShopPack, r: () => number, upTo = 24) {
  const [open, close] = pack.hours;
  const end = Math.max(open + 0.05, Math.min(close, upTo));
  for (let i = 0; i < 40; i++) {
    const h = open + r() * (end - open);
    if (r() * 3.8 < footfall(pack, h)) return h;
  }
  return open + (end - open) / 2;
}

export const hhmm = (h: number) => {
  // A little is added because 14 + 10/60 comes back as 9.9999 minutes.
  const m = Math.min(59, Math.floor((h % 1) * 60 + 1e-6));
  return `${String(Math.floor(h)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/** Demand multiplier for an item on a date, from the pack's festivals and seasons. */
export function seasonFactor(pack: ShopPack, item: Item, date: string) {
  let f = 1;
  for (const s of pack.seasons) {
    const b = s.boost[item.id] ?? s.boost[item.cat];
    if (b === undefined) continue;
    let w = 0;
    for (const peak of s.peaks) {
      const d = diffDays(date, peak);
      if (d <= 0 && d >= -s.lead) w = Math.max(w, (s.lead + d + 1) / (s.lead + 1));
      else if (d > 0 && d <= s.tail) w = Math.max(w, 1 - d / (s.tail + 1));
    }
    f *= 1 + (b - 1) * w * w;
  }
  return f;
}

function nextGap(days: number[], wd: number) {
  for (let g = 1; g <= 7; g++) if (days.includes((wd + g) % 7)) return g;
  return 7;
}

const PAYER_NAMES = [
  "Ramesh K", "Sunita P", "Mohd Arif", "Kavita S", "Anil M", "Pooja R", "Vikas T", "Neelam D", "Suresh B", "Farida K",
  "Ganesh P", "Lata J", "Rohit S", "Meera N", "Irfan A", "Seema G", "Deepak Y", "Ayesha F", "Prakash L", "Rekha V",
  "Sachin W", "Nisha C", "Imtiaz H", "Shalini M", "Manoj D", "Usha B", "Kiran T", "Salma Q", "Vinod R", "Archana S",
];
const HANDLES = ["ybl", "oksbi", "okaxis", "okhdfc", "paytm", "ibl", "okicici", "axl"];

function maskedVpa(r: () => number) {
  const a = 6 + Math.floor(r() * 4);
  const b = String(100 + Math.floor(r() * 900));
  return `${a}${Math.floor(r() * 10)}•••••${b}@${HANDLES[Math.floor(r() * HANDLES.length)]}`;
}

const blankDay = (date: string): DayRecord => ({ date, qty: {}, out: [], upi: 0, cash: 0, credit: 0, bills: 0 });

/* ───────── the sample history ───────── */

type Planned = { customer: Customer; day: number; hour: number; amount: number; mode: Visit["mode"] };

type Base = {
  days: DayRecord[];
  todayRec: DayRecord;
  stock: Record<string, number>;
  payments: Payment[];
  deliveries: Delivery[];
  visits: Visit[];
  credit: CreditEntry[];
} & Extras;
type Extras = Pick<ShopData, "dues" | "notes" | "expiries" | "staff" | "expenses">;

const noExtras = (): Extras => ({ dues: [], notes: [], expiries: [], staff: [], expenses: [] });
const emptyBase = (today: string): Base => ({ days: [], todayRec: blankDay(today), stock: {}, payments: [], deliveries: [], visits: [], credit: [], ...noExtras() });

/** Days of credit a supplier gives, in the sample. */
const TERM: Partial<Record<string, number>> = { distributor: 7, wholesaler: 14 };
/** Goods with a date on them, by shop type. */
const DATED = /milk|dahi|curd|paneer|bread|bun|biscuit|cake|butter|cheese|juice|syrup|tablet|capsule|drops|cream|rusk|khari|toast/i;

/** The rest of a shop's memory for the sample: bills owed, promises, a helper, rent. Nothing here changes the sales above. */
function extras(seed: ShopSeed, pack: ShopPack, today: string, b: Omit<Base, keyof Extras>): Extras {
  const out = noExtras();
  const todayN = dayNum(today);
  const joinN = dayNum(seed.start) + HISTORY_DAYS;

  /* Bills are paid the day they fall due, except by the shop's biggest supplier, who waits two days more. */
  const worth: Record<string, number> = {};
  for (const d of b.deliveries) worth[d.supplierId] = (worth[d.supplierId] ?? 0) + d.total;
  const late = pack.suppliers.filter((s) => TERM[s.kind]).sort((x, y) => (worth[y.id] ?? 0) - (worth[x.id] ?? 0))[0]?.id;
  for (const d of b.deliveries) {
    const term = TERM[pack.suppliers.find((s) => s.id === d.supplierId)?.kind ?? ""];
    const n = dayNum(d.date);
    if (!term || n < todayN - term - 40) continue;
    out.dues.push({ id: `o-${d.id}`, supplierId: d.supplierId, date: d.date, amount: d.total, due: fromDayNum(n + term), what: d.billNo, source: "bill" });
    const paid = n + term + (d.supplierId === late ? 2 : 0);
    if (paid < todayN) out.dues.push({ id: `o-${d.id}-p`, supplierId: d.supplierId, date: fromDayNum(paid), amount: -d.total, source: "bill" });
  }
  out.dues.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));

  /* What the owner had asked Galla to remember on the day the sample begins. */
  const said = fromDayNum(joinN - 1);
  if (joinN - 1 <= todayN) {
    const owed: Record<string, number> = {};
    for (const c of b.credit) if (dayNum(c.date) < joinN) owed[c.customerId] = (owed[c.customerId] ?? 0) + c.amount;
    const old = (id: string) => b.credit.some((c) => c.customerId === id && c.amount > 0 && dayNum(c.date) <= todayN - 30);
    const people = pack.customers.filter((c) => !c.lapsedDays);
    const pays = people.filter((c) => (owed[c.id] ?? 0) > 50 && !old(c.id)).sort((x, y) => owed[y.id] - owed[x.id])[0];
    if (pays) out.notes.push({ id: "n-promise", date: said, kind: "promise", text: `${pays.name} paise denge`, on: fromDayNum(joinN + 1), customerId: pays.id, amount: Math.round(owed[pays.id]) });
    const goods = (c: Customer) => c.usual.map((id) => pack.items.find((i) => i.id === id)).find((i) => i && !i.service);
    const wants = people.find((c) => c.id !== pays?.id && goods(c));
    if (wants) out.notes.push({ id: "n-keep", date: said, kind: "keep", text: `${wants.name} ke liye rakhna`, on: fromDayNum(joinN + 1), customerId: wants.id, items: [{ itemId: goods(wants)!.id, qty: 2 }] });
    out.notes.push({ id: "n-bill", date: said, kind: "todo", text: "Bijli ka bill bharna", on: fromDayNum(joinN + 2) });
    out.staff.push({ id: "s-adv", date: fromDayNum(joinN - 6), name: "Mahesh", amount: 500, pay: "advance" }, { id: "s-off", date: fromDayNum(joinN - 3), name: "Mahesh", leave: 1 });
    pack.items
      .filter((i) => DATED.test(i.name) && !i.service)
      .sort((x, y) => x.rate - y.rate)
      .slice(0, 2)
      .forEach((i, k) => out.expiries.push({ id: `x-${i.id}`, date: said, itemId: i.id, on: fromDayNum(joinN + 3 + k * 6) }));
  }

  /* Rent on the 1st, the light bill on the 10th and a tempo each week, in proportion to the shop. */
  const day = pack.avgBill * pack.billsPerDay;
  const near = (v: number, to: number) => Math.max(to, Math.round(v / to) * to);
  for (let n = Math.max(dayNum(seed.start), todayN - 70); n <= todayN; n++) {
    const date = fromDayNum(n);
    const dom = dayOfMonth(date);
    if (dom === 1) out.expenses.push({ id: `e-rent-${n}`, date, what: "Dukaan ka kiraya", amount: near(day * 1.1, 500) });
    if (dom === 10) out.expenses.push({ id: `e-light-${n}`, date, what: "Bijli bill", amount: near(day * 0.18, 50) });
    if (weekday(date) === 6) out.expenses.push({ id: `e-tempo-${n}`, date, what: "Tempo", amount: near(day * 0.015, 50) });
  }
  return out;
}

function simulate(seed: ShopSeed, pack: ShopPack, today: string, hour: number): Base {
  const items = pack.items;
  const customers = pack.customers;
  const stock: Record<string, number> = Object.fromEntries(items.map((i) => [i.id, 0]));
  const days: DayRecord[] = [];
  let todayRec = blankDay(today);
  const payments: Payment[] = [];
  const deliveries: Delivery[] = [];
  const visits: Visit[] = [];
  const credit: CreditEntry[] = [];

  const startN = dayNum(seed.start);
  const todayN = dayNum(today);
  const share = hourShare(pack, hour);
  for (const it of items) if (!it.service) stock[it.id] = Math.round(it.rate * pack.scale * 6);

  /* Customer visits, planned per household so each keeps its own rhythm. */
  const byDay = new Map<number, Planned[]>();
  const creditors = customers.filter((c) => c.credit);
  const overdue =
    [...creditors].sort((a, b) => b.spend - a.spend).find((c) => c.kind !== "household" && c.kind !== "student") ?? creditors[0];
  customers.forEach((c, ci) => {
    const r = seeded(mix(seed.seed, 7919 + ci));
    const stopN = c.lapsedDays > 0 ? todayN - c.lapsedDays : todayN + 1;
    const list: number[] = [];
    let d = startN + Math.floor(r() * c.gap);
    while (d < stopN) {
      list.push(d);
      d += Math.max(1, Math.round(c.gap * (0.65 + r() * 0.7)));
    }
    if (c.lapsedDays > 0 && list[list.length - 1] !== stopN) list.push(stopN);
    for (const day of list) {
      const amount = Math.max(10, Math.round((c.spend * logn(r, 0.28)) / 5) * 5);
      const u = r();
      // The overdue account stops buying on credit for the last 40 days but never clears the old balance.
      const onCredit = c.credit && u < 0.3 && !(c === overdue && day > todayN - 40);
      const mode: Visit["mode"] = onCredit ? "credit" : u < Math.min(0.92, pack.upiShare + 0.18) ? "upi" : "cash";
      const p: Planned = { customer: c, day, hour: pickHour(pack, r), amount, mode };
      const at = byDay.get(day);
      if (at) at.push(p);
      else byDay.set(day, [p]);
    }
  });

  /* A pool of walk-in payers who pay by UPI again and again. */
  const pr = seeded(mix(seed.seed, 31337));
  const pool = PAYER_NAMES.map((name) => ({ name, vpa: maskedVpa(pr) }));
  const balance: Record<string, number> = {};

  for (let dn = startN; dn <= todayN; dn++) {
    const date = fromDayNum(dn);
    const wd = weekday(date);
    const r = seeded(mix(seed.seed, dn));
    const isToday = dn === todayN;
    const f = isToday ? share : 1;

    /* Morning deliveries and kitchen batches. */
    for (const s of pack.suppliers) {
      if (!s.days.includes(wd)) continue;
      const arrived = !isToday || hour >= pack.hours[0] - 0.5;
      const g = nextGap(s.days, wd);
      const daily = s.kind === "kitchen" || s.kind === "mandi";
      const lines: DeliveryLine[] = [];
      for (const it of items) {
        if (it.supplier !== s.id || it.service) continue;
        const u = r();
        const rate = it.rate * pack.scale * seasonFactor(pack, it, date);
        const target = rate * (daily ? 1.12 : g + 2.5);
        if (stock[it.id] >= target * (daily ? 0.95 : 0.7)) continue;
        let need = target - stock[it.id];
        if (!daily) {
          if (u < 0.06) continue;
          if (u < 0.2) need *= 0.55;
        }
        const qty = Math.ceil(need / it.caseSize) * it.caseSize;
        if (qty > 0) lines.push({ itemId: it.id, qty, cost: Math.round(qty * it.cost) });
      }
      if (lines.length && arrived) {
        for (const l of lines) stock[l.itemId] += l.qty;
        deliveries.push({
          id: `d${dn}-${s.id}`,
          date,
          supplierId: s.id,
          billNo: `${s.id.slice(0, 3).toUpperCase()}-${(dn * 7 + s.id.length) % 9000 + 1000}`,
          lines,
          total: lines.reduce((a, l) => a + l.cost, 0),
        });
      }
    }

    /* Sales. Loose items sell in whole units here; the day's total is what matters. */
    const W = WEEKDAY[wd];
    const dom = dayOfMonth(date);
    const M = dom <= 5 ? 1.12 : dom >= 26 ? 0.94 : 1;
    const dayNoise = logn(r, 0.1);
    const rec = blankDay(date);
    let revenue = 0;
    for (const it of items) {
        const lam = it.rate * pack.scale * W * M * dayNoise * logn(r, 0.22) * seasonFactor(pack, it, date);
      // Today so far: each unit of the day's demand is sold by now with the chance f, so totals only grow as the day goes on.
      let want = poisson(lam, r);
      if (f < 1) {
        let k = 0;
        for (let u = 0; u < want; u++) if (r() < f) k++;
        want = k;
      }
      let sold = want;
      if (!it.service) {
        sold = Math.min(stock[it.id], want);
        if (want > 0 && want >= stock[it.id]) rec.out.push(it.id);
        stock[it.id] -= sold;
      }
      if (sold > 0) {
        rec.qty[it.id] = sold;
        revenue += sold * it.price;
      }
    }

    /* Households, khata and repayments. */
    const planned = (byDay.get(dn) ?? []).filter((v) => !isToday || v.hour <= hour);
    let creditToday = 0;
    const upiVisits: Planned[] = [];
    for (const v of planned) {
      const c = v.customer;
      visits.push({ customerId: c.id, date, amount: v.amount, mode: v.mode });
      if (v.mode === "credit") {
        credit.push({ id: `k${dn}-${c.id}`, customerId: c.id, date, amount: v.amount, items: c.usual.slice(0, 2), source: "khata" });
        balance[c.id] = (balance[c.id] ?? 0) + v.amount;
        creditToday += v.amount;
        continue;
      }
      if (v.mode === "upi") upiVisits.push(v);
      const owed = balance[c.id] ?? 0;
      const holdBack = c === overdue && dn > todayN - 40;
      if (c.credit && owed > 0 && !holdBack && r() < 0.45) {
        const pay = r() < 0.2 ? Math.max(50, Math.round(owed / 2 / 10) * 10) : owed;
        credit.push({ id: `k${dn}-${c.id}-r`, customerId: c.id, date, amount: -pay, source: "khata" });
        balance[c.id] = owed - pay;
      }
    }

    revenue = Math.max(revenue, planned.reduce((a, v) => a + v.amount, 0) * 1.2);
    rec.credit = Math.min(creditToday, Math.round(revenue * 0.5));
    rec.upi = Math.round(Math.min(revenue * pack.upiShare * logn(r, 0.08), revenue - rec.credit));
    rec.cash = Math.max(0, Math.round(revenue - rec.upi - rec.credit));
    rec.bills = Math.max(planned.length, Math.round((revenue / pack.avgBill) * logn(r, 0.06)));

    /* UPI alerts for the last two weeks: households first, then walk-ins. */
    if (dn >= todayN - 13) {
      let sum = 0;
      for (const v of upiVisits) {
        payments.push({
          id: `p${dn}-${v.customer.id}`,
          ts: `${date}T${hhmm(v.hour)}:00`,
          amount: v.amount,
          payer: v.customer.name,
          vpa: v.customer.vpa,
          customerId: v.customer.id,
          newPayer: false,
        });
        sum += v.amount;
      }
      const mean = pack.avgBill * 1.05;
      for (let k = 0; sum < rec.upi - 5 && k < 600; k++) {
        let a = Math.max(5, Math.round(mean * logn(r, 0.85)));
        if (a > 3500) a = Math.round(a / 3);
        if (sum + a > rec.upi) a = Math.max(5, Math.round(rec.upi - sum));
        const fresh = r() < 0.1;
        const who = pool[Math.floor(r() * pool.length)];
        const h = pickHour(pack, r, isToday ? hour : 24);
        payments.push({
          id: `p${dn}-${k}`,
          ts: `${date}T${hhmm(h)}:00`,
          amount: a,
          payer: fresh ? "New number" : who.name,
          vpa: fresh ? maskedVpa(r) : who.vpa,
          newPayer: fresh,
        });
        sum += a;
      }
    }

    if (isToday) todayRec = rec;
    else days.push(rec);
  }

  /* One payment the evening before the shop joined Galla that deserves a second look. */
  const flagN = startN + HISTORY_DAYS - 1;
  if (flagN >= todayN - 13 && flagN <= todayN && (flagN < todayN || hour >= 20.7)) {
    payments.push({
      id: "p-flag",
      ts: `${fromDayNum(flagN)}T20:40:00`,
      amount: Math.round((pack.avgBill * 13) / 50) * 50,
      payer: "New number",
      vpa: "70•••••913@axl",
      newPayer: true,
    });
  }

  /* The overdue account: credit given a month or more ago, nothing paid since. */
  if (overdue) {
    const old = credit.filter((e) => e.customerId === overdue.id && e.amount > 0 && dayNum(e.date) <= todayN - 30 && dayNum(e.date) >= todayN - 45);
    if (old.reduce((a, e) => a + e.amount, 0) < overdue.spend) {
      credit.push({
        id: `k-overdue-${overdue.id}`,
        customerId: overdue.id,
        date: fromDayNum(todayN - 34),
        amount: Math.round((overdue.spend * 1.4) / 10) * 10,
        items: overdue.usual.slice(0, 2),
        source: "khata",
      });
    }
  }
  payments.sort((a, b) => (a.ts < b.ts ? -1 : 1));
  credit.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const made = { days, todayRec, stock, payments, deliveries, visits, credit };
  return { ...made, ...extras(seed, pack, today, made) };
}

/* The sample history is the same for the same shop, day and five minutes, so work it out once. */
const bases = new Map<string, Base>();
function baseFor(seed: ShopSeed, pack: ShopPack, today: string, hour: number): Base {
  if (!seed.sample) return emptyBase(today);
  const slot = Math.floor(hour * 12);
  const key = `${seed.type}|${seed.seed}|${seed.start}|${today}|${slot}`;
  let b = bases.get(key);
  if (!b) {
    b = simulate(seed, pack, today, slot / 12);
    if (bases.size > 6) bases.delete(bases.keys().next().value!);
    bases.set(key, b);
  }
  return b;
}

/* ───────── build: history + ledger ───────── */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function buildShop(seed: ShopSeed, now: Date = new Date()): ShopData {
  const pack = PACKS[seed.type];
  const moment = new Date(now.getTime() + seed.clock.offsetDays * 86_400_000);
  const today = localISO(moment);
  const hour = seed.clock.hour ?? moment.getHours() + moment.getMinutes() / 60;
  const todayN = dayNum(today);
  const base = baseFor(seed, pack, today, hour);

  const sorted = sortEntries(seed.entries);
  const off = cancelled(sorted);
  const live = sorted.filter((e) => !off.has(e.id) && e.kind !== "undo" && e.day <= today);

  /* Lists first, so later entries can point at new items and people. */
  const items = new Map<string, Item>((seed.sample ? pack.items : []).map((i) => [i.id, i]));
  const suppliers = new Map(pack.suppliers.map((s) => [s.id, s]));
  const customers = new Map<string, Customer>((seed.sample ? pack.customers : []).map((c) => [c.id, c]));
  const dict: string[] = [];
  for (const e of live) {
    if (DICTIONARY_KINDS.has(e.kind)) dict.push(e.id);
    if (e.kind === "item") items.set(e.data.id, { ...e.data, custom: true });
    else if (e.kind === "supplier") suppliers.set(e.data.id, e.data);
    else if (e.kind === "customer") {
      const old = customers.get(e.data.customerId);
      customers.set(e.data.customerId, {
        ...(old ?? { id: e.data.customerId, kind: "household", spend: pack.avgBill * 2, gap: 7, usual: [], credit: true, lapsedDays: 0, vpa: "" }),
        name: e.data.name,
        deva: e.data.deva ?? old?.deva ?? "",
      });
    } else if (e.kind === "word") {
      const it = e.data.itemId ? items.get(e.data.itemId) : undefined;
      const cu = e.data.customerId ? customers.get(e.data.customerId) : undefined;
      if (it) items.set(it.id, { ...it, aliases: [...it.aliases, e.data.word] });
      if (cu) customers.set(cu.id, { ...cu, aliases: [...(cu.aliases ?? []), e.data.word] });
    } else if (e.kind === "price") {
      const it = items.get(e.data.itemId);
      if (it) items.set(it.id, { ...it, price: e.data.price, ...(e.data.cost === undefined ? {} : { cost: e.data.cost, costKnown: true }) });
    }
  }
  const byId: Record<string, Item> = Object.fromEntries(items);

  /* Copy on write: the base is shared between rebuilds. */
  const days = base.days.slice();
  if (!seed.sample) {
    // "Kal ki sale 8400 thi", said on the first day, still has a day to go to.
    const told = seed.entries.flatMap((e) => (e.kind === "close" ? [dayNum(e.day)] : []));
    const from = Math.max(dayNum(seed.start) - 31, Math.min(dayNum(seed.start), ...told));
    for (let n = from; n < todayN; n++) days.push(blankDay(fromDayNum(n)));
  }
  let todayRec: DayRecord = { ...base.todayRec, date: today, qty: { ...base.todayRec.qty }, out: base.todayRec.out.slice() };
  const at = new Map(days.map((d, i) => [d.date, i]));
  const touched = new Set<string>();
  const recFor = (date: string): DayRecord | undefined => {
    if (date === today) return todayRec;
    const i = at.get(date);
    if (i === undefined) return undefined;
    if (!touched.has(date)) {
      touched.add(date);
      days[i] = { ...days[i], qty: { ...days[i].qty }, out: days[i].out.slice() };
    }
    return days[i];
  };
  const stock: Record<string, number> = { ...base.stock };
  const payments = base.payments.slice();
  const deliveries = base.deliveries.slice();
  const credit = base.credit.slice();
  const visits = base.visits.slice();
  const decisions: ShopData["decisions"] = {};
  const planned: ShopData["planned"] = [];
  const expenses = base.expenses.slice();
  const notes = base.notes.map((n) => ({ ...n }));
  const dues = base.dues.slice();
  const expiries = base.expiries.slice();
  const staff = base.staff.slice();
  const losses: ShopData["losses"] = [];
  const asked: ShopData["asked"] = [];
  const phrases: ShopData["phrases"] = {};
  for (const e of live) if (e.kind === "phrase") phrases[e.data.mask] = e.data.intent;
  const closed: Record<string, number> = {};

  /* Real shops: shelf counts are the only truth about stock, so track what each figure rests on. */
  type Shelf = { qty: number; day: number; asOf: string; sold: number; used: number; usedDays: number };
  const shelf = new Map<string, Shelf>();
  const lastDelivery: Record<string, string> = {};
  const lastCount: Record<string, string> = {};
  const deliver = (id: string, qty: number, day: string) => {
    // "Kal 20 Surf aaye the", told after today's count: they were on the shelf when it was counted.
    if ((lastCount[id] ?? "") > day) return;
    stock[id] = (stock[id] ?? 0) + qty;
    lastDelivery[id] = day;
    const s = shelf.get(id);
    if (s) s.qty += qty;
    else shelf.set(id, { qty, day: dayNum(day), asOf: day, sold: 0, used: 0, usedDays: 0 });
  };
  const count = (id: string, qty: number, day: string, was?: number) => {
    // In a sample shop the history runs on underneath, so a count moves it by the difference.
    stock[id] = seed.sample && was !== undefined ? (stock[id] ?? 0) + qty - was : qty;
    lastCount[id] = day;
    const n = dayNum(day);
    const s = shelf.get(id);
    if (s) {
      const gap = n - s.day;
      if (gap >= 1) {
        s.used += Math.max(0, s.qty - qty);
        s.usedDays += gap;
      }
      Object.assign(s, { qty, day: n, asOf: day, sold: 0 });
    } else shelf.set(id, { qty, day: n, asOf: day, sold: 0, used: 0, usedDays: 0 });
  };

  for (const e of live) {
    switch (e.kind) {
      case "credit": {
        credit.push({ id: e.id, customerId: e.data.customerId, date: e.day, amount: e.data.amount, items: e.data.items, what: e.data.what, source: "app" });
        const rec = recFor(e.day);
        if (rec && e.data.amount > 0) {
          rec.credit += e.data.amount;
          rec.bills += 1;
          visits.push({ customerId: e.data.customerId, date: e.day, amount: e.data.amount, mode: "credit" });
        }
        break;
      }
      case "sale": {
        const { itemId, qty, amount, mode } = e.data;
        const rec = recFor(e.day);
        if (rec) {
          if (itemId) rec.qty[itemId] = (rec.qty[itemId] ?? 0) + qty;
          rec[mode] += amount;
          rec.bills += 1;
        }
        if (itemId && byId[itemId] && !byId[itemId].service) {
          stock[itemId] = (stock[itemId] ?? 0) - qty;
          const s = shelf.get(itemId);
          if (s) s.sold += qty;
        }
        break;
      }
      case "close": {
        const rec = recFor(e.day);
        if (rec) rec.cash = e.data.cash;
        closed[e.day] = e.data.cash;
        break;
      }
      case "purchase": {
        const it = byId[e.data.itemId];
        if (!it) break;
        deliver(it.id, e.data.qty, e.day);
        const cost = Math.round(e.data.qty * it.cost);
        deliveries.push({ id: e.id, date: e.day, supplierId: it.supplier, billNo: "", lines: [{ itemId: it.id, qty: e.data.qty, cost }], total: cost });
        break;
      }
      case "delivery":
        deliveries.push({ id: e.id, date: e.day, ...e.data });
        for (const l of e.data.lines) if (byId[l.itemId]) deliver(l.itemId, l.qty, e.day);
        break;
      case "count":
        if (byId[e.data.itemId]) count(e.data.itemId, e.data.qty, e.day, e.data.was);
        break;
      case "soldout": {
        if (!byId[e.data.itemId]) break;
        count(e.data.itemId, 0, e.day, e.data.was);
        const rec = recFor(e.day);
        if (rec && !rec.out.includes(e.data.itemId)) rec.out.push(e.data.itemId);
        break;
      }
      case "payment": {
        payments.push({ ...e.data, id: e.id });
        // "Sent by mistake, give me cash" money isn't a sale until the owner has seen it in the bank.
        const rec = e.data.cashBack && !e.data.checked ? undefined : recFor(e.data.ts.slice(0, 10));
        if (rec) {
          rec.upi += e.data.amount;
          rec.bills += 1;
        }
        if (e.data.customerId) visits.push({ customerId: e.data.customerId, date: e.data.ts.slice(0, 10), amount: e.data.amount, mode: "upi" });
        break;
      }
      case "checked": {
        const i = payments.findIndex((x) => x.id === e.data.paymentId);
        if (i < 0 || payments[i].checked) break;
        const rec = payments[i].cashBack && e.data.ok ? recFor(payments[i].ts.slice(0, 10)) : undefined;
        if (rec) {
          rec.upi += payments[i].amount;
          rec.bills += 1;
        }
        payments[i] = { ...payments[i], checked: true };
        break;
      }
      case "decision":
        decisions[e.data.id] = e.data.status;
        break;
      case "planned":
        for (const l of e.data.lines) if (e.data.date >= today) planned.push({ supplierId: e.data.supplierId, itemId: l.itemId, qty: l.qty, date: e.data.date });
        break;
      case "expense":
        expenses.push({ id: e.id, date: e.day, ...e.data });
        break;
      case "note":
        notes.push({ id: e.id, date: e.day, ...e.data });
        break;
      case "noted": {
        const n = notes.find((x) => x.id === e.data.id);
        if (n) n.done = e.data.status;
        break;
      }
      case "owe":
        dues.push({ id: e.id, date: e.day, ...e.data, source: "app" });
        break;
      case "loss": {
        losses.push({ id: e.id, date: e.day, ...e.data });
        const it = byId[e.data.itemId];
        if (!it || it.service) break;
        // Off the shelf, but not sold: the pace must not count it.
        stock[it.id] = (stock[it.id] ?? 0) - e.data.qty;
        const s = shelf.get(it.id);
        if (s) s.qty = Math.max(0, s.qty - e.data.qty);
        break;
      }
      case "expiry":
        expiries.push({ id: e.id, date: e.day, ...e.data });
        break;
      case "staff":
        staff.push({ id: e.id, date: e.day, ...e.data });
        break;
      case "asked":
        asked.push({ id: e.id, date: e.day, word: e.data.word, itemId: e.data.itemId });
        break;
    }
  }
  payments.sort((a, b) => (a.ts < b.ts ? -1 : 1));

  /* Stock and pace. */
  const historyDays = Math.max(0, todayN - dayNum(seed.start));
  const stockInfo: Record<string, StockInfo> = {};
  let pace: ShopData["pace"];
  if (seed.sample) {
    for (const it of items.values()) {
      const known = !it.custom || lastCount[it.id] !== undefined || lastDelivery[it.id] !== undefined;
      stockInfo[it.id] = { known, asOf: lastCount[it.id], estimated: false };
      stock[it.id] = Math.max(0, stock[it.id] ?? 0);
    }
  } else {
    pace = {};
    for (const it of items.values()) {
      // An item saved to a shop carries that shop's own expected pace.
      const typical = it.rate;
      const s = shelf.get(it.id);
      let own = 0;
      let ownDays = 0;
      if (s && s.usedDays > 0) {
        own = s.used / s.usedDays;
        ownDays = s.usedDays;
      }
      const w = clamp01((ownDays - 13) / 15);
      const rate = own * w + typical * (1 - w);
      const basis: Basis = w <= 0 ? "typical" : w < 1 ? "blend" : "own";
      pace[it.id] = { rate, basis };
      if (it.service) {
        stockInfo[it.id] = { known: true, estimated: false };
        continue;
      }
      if (!s) {
        stockInfo[it.id] = { known: false, estimated: false };
        stock[it.id] = 0;
        continue;
      }
      const gone = todayN - s.day;
      const est = Math.max(0, s.qty - Math.max(s.sold, rate * gone));
      stock[it.id] = it.unit === "kg" || it.unit === "l" || it.unit === "m" ? Math.round(est * 10) / 10 : Math.round(est);
      stockInfo[it.id] = { known: true, asOf: s.asOf, estimated: gone > 0 && s.qty > 0 };
    }
  }

  return {
    pack,
    items: [...items.values()],
    byId,
    suppliers: [...suppliers.values()],
    customers: [...customers.values()],
    days,
    stock,
    payments,
    deliveries,
    visits,
    credit,
    today,
    hour,
    todayRec,
    decisions,
    planned,
    expenses,
    notes,
    dues,
    losses,
    expiries,
    staff,
    asked,
    phrases,
    closed,
    empty: items.size === 0,
    id: seed.id,
    name: seed.name,
    area: seed.area,
    sample: seed.sample,
    start: seed.start,
    historyDays,
    stockInfo,
    pace,
    dictKey: `${seed.id}|${seed.type}|${seed.sample}|${dict.join()}|${[...new Set(staff.map((x) => x.name))].join()}`,
  };
}
