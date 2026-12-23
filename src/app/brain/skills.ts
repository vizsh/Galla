/* The shop's arithmetic. Every number Galla says comes from here, never from a language model. */
import type { Basis, Customer, DayRecord, DueEntry, FullLang, Item, LossWhy, Note, Payment, ShopData, Supplier } from "../data/types.ts";
import { addDays, diffDays, monthStart, weekday, weekStart } from "../data/dates.ts";
import { hourShare, seasonFactor } from "../data/generate.ts";
import { pAlive, planStock, raksha, regularsCall, rhythm, sbaRate, usualFor, type RakshaVerdict, type StockPlan, type Usual } from "../../lib/models.ts";
import type { Entities } from "./nlu.ts";
import type { DateCue } from "./lexicon.ts";

const memo = new WeakMap<ShopData, Map<string, unknown>>();
function cached<T>(s: ShopData, key: string, make: () => T): T {
  let m = memo.get(s);
  if (!m) memo.set(s, (m = new Map()));
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}

/* ───────── dates ───────── */

export type Range = { key: DateCue | "weekday"; from: string; to: string; partial: boolean; weekday?: number };

export function rangeOf(s: ShopData, date?: Entities["date"], fallback: DateCue = "today"): Range {
  const t = s.today;
  const key = date?.cue ?? fallback;
  switch (key) {
    case "yesterday":
      return { key, from: addDays(t, -1), to: addDays(t, -1), partial: false };
    case "daybefore":
      return { key, from: addDays(t, -2), to: addDays(t, -2), partial: false };
    case "tomorrow":
      return { key, from: addDays(t, 1), to: addDays(t, 1), partial: false };
    case "this_week":
      return { key, from: weekStart(t), to: t, partial: true };
    case "last_week": {
      const ws = weekStart(t);
      return { key, from: addDays(ws, -7), to: addDays(ws, -1), partial: false };
    }
    case "this_month":
      return { key, from: monthStart(t), to: t, partial: true };
    case "last_month": {
      const ms = monthStart(t);
      return { key, from: monthStart(addDays(ms, -1)), to: addDays(ms, -1), partial: false };
    }
    case "this_year": {
      // From the first day with records: a shop that began in September has no January to show.
      const jan = `${t.slice(0, 4)}-01-01`;
      return { key, from: s.start > jan ? s.start : jan, to: t, partial: true };
    }
    case "last_year": {
      const y = Number(t.slice(0, 4)) - 1;
      return { key, from: `${y}-01-01`, to: `${y}-12-31`, partial: false };
    }
    case "weekday": {
      const wd = date?.weekday ?? weekday(t);
      let d = t;
      for (let i = 0; i < 7 && weekday(d) !== wd; i++) d = addDays(d, -1);
      return { key, from: d, to: d, partial: d === t, weekday: wd };
    }
    default:
      return { key: "today", from: t, to: t, partial: true };
  }
}

const recOn = (s: ShopData, d: string): DayRecord | undefined => (d === s.today ? s.todayRec : dayIndex(s).get(d));
const dayIndex = (s: ShopData) => cached(s, "days", () => new Map(s.days.map((d) => [d.date, d])));

function recsIn(s: ShopData, r: Range): DayRecord[] {
  const out: DayRecord[] = [];
  for (let d = r.from; d <= r.to; d = addDays(d, 1)) {
    const rec = recOn(s, d);
    if (rec) out.push(rec);
  }
  return out;
}

/** True when the shop has records for this period (today always counts). */
/** One day of the last week, as people name it. */
export const rangeOn = (s: ShopData, day: string): Range => {
  const ago = diffDays(s.today, day);
  return rangeOf(s, ago < 1 ? undefined : ago === 1 ? { cue: "yesterday" } : ago === 2 ? { cue: "daybefore" } : { cue: "weekday", weekday: weekday(day) });
};

export const covered = (s: ShopData, r: Range) =>
  (r.to >= s.start && r.from <= s.today && (r.from >= s.start || r.to === s.today || !s.sample)) ||
  // "Kal ki sale 8400 thi", told on the first day, is known from then on.
  (!s.sample && r.to < s.start && recsIn(s, r).some((x) => worth(x) > 0));
const coveredFully = (s: ShopData, r: Range) => r.from >= s.start;
const worth = (r: DayRecord) => r.upi + r.cash + r.credit;

/* ───────── sales ───────── */

export type Totals = { total: number; upi: number; cash: number; credit: number; bills: number; days: number };

function sum(recs: DayRecord[]): Totals {
  const t = { total: 0, upi: 0, cash: 0, credit: 0, bills: 0, days: recs.length };
  for (const r of recs) {
    t.upi += r.upi;
    t.cash += r.cash;
    t.credit += r.credit;
    t.bills += r.bills;
  }
  t.total = t.upi + t.cash + t.credit;
  return t;
}

export type SalesAnswer = Totals & { range: Range; base?: { total: number; kind: "usual_weekday" | "prev_period"; pct: number }; hour: number };

export function salesTotal(s: ShopData, r: Range): SalesAnswer {
  const t = sum(recsIn(s, r));
  return { ...t, range: r, base: baseline(s, r, t.total), hour: s.hour };
}

/** A day like this one, from the last four of its kind that have anything written. */
export function usualDay(s: ShopData, date: string): { total: number; n: number; days: { date: string; total: number }[] } | undefined {
  const days: { date: string; total: number }[] = [];
  for (let k = 1; k <= 6 && days.length < 4; k++) {
    const d = addDays(date, -7 * k);
    const rec = d < s.today ? recOn(s, d) : undefined;
    if (rec && worth(rec) > 0) days.push({ date: d, total: Math.round(worth(rec)) });
  }
  if (days.length < 2) return undefined;
  const mean = days.reduce((a, x) => a + x.total, 0) / days.length;
  // An estimate shouldn't look exact.
  return { total: Math.round(mean / 100) * 100, n: days.length, days };
}

/** What this period is usually worth, so a number comes with a sense of good or bad. */
function baseline(s: ShopData, r: Range, total: number): SalesAnswer["base"] {
  const pct = (b: number) => (b > 0 ? (total - b) / b : 0);
  if (r.key === "this_year" || r.key === "last_year") return undefined;
  if (r.from === r.to) {
    const same: number[] = [];
    for (let k = 1; k <= 4; k++) {
      const rec = recOn(s, addDays(r.from, -7 * k));
      // A day with nothing recorded says nothing about what is usual.
      if (rec && worth(rec) > 0) same.push(worth(rec));
    }
    if (same.length < 2) return undefined;
    const share = r.to === s.today ? hourShare(s.pack, s.hour) : 1;
    const b = (same.reduce((a, x) => a + x, 0) / same.length) * share;
    return b > 0 ? { total: Math.round(b), kind: "usual_weekday", pct: pct(b) } : undefined;
  }
  const len = diffDays(r.to, r.from) + 1;
  let prev: Range;
  if (r.key === "this_month" || r.key === "last_month") {
    const pFrom = monthStart(addDays(r.from, -1));
    prev = { key: r.key, from: pFrom, to: r.key === "this_month" ? addDays(pFrom, len - 1) : addDays(r.from, -1), partial: false };
  } else prev = { key: r.key, from: addDays(r.from, -7), to: addDays(r.to, -7), partial: false };
  if (!coveredFully(s, prev)) return undefined;
  let b = sum(recsIn(s, prev)).total;
  if (r.partial && r.to === s.today) {
    // The last day of the comparison counts only up to this hour.
    const last = recOn(s, prev.to);
    if (last) b -= (last.upi + last.cash + last.credit) * (1 - hourShare(s.pack, s.hour));
  }
  return b > 0 ? { total: Math.round(b), kind: "prev_period", pct: pct(b) } : undefined;
}

export type ItemSales = { item: Item; qty: number; revenue: number; days: number };

export function itemSales(s: ShopData, r: Range, ids: string[]): ItemSales[] {
  const recs = recsIn(s, r);
  return ids
    .map((id) => s.byId[id])
    .filter(Boolean)
    .map((item) => {
      const qty = recs.reduce((a, d) => a + (d.qty[item.id] ?? 0), 0);
      return { item, qty, revenue: qty * item.price, days: recs.length };
    });
}

export function topItems(s: ShopData, r: Range, n = 5, slow = false): ItemSales[] {
  const all = itemSales(s, r, s.items.map((i) => i.id));
  if (slow) {
    // Slow movers: stock on the shelf that is not turning.
    return all
      .filter((x) => !x.item.service && s.stockInfo[x.item.id]?.known && (s.stock[x.item.id] ?? 0) > 0)
      .map((x) => ({ ...x, cover: rateOf(s, x.item.id) > 0 ? (s.stock[x.item.id] ?? 0) / rateOf(s, x.item.id) : 999 }))
      .sort((a, b) => b.cover - a.cover || a.revenue - b.revenue)
      .slice(0, n);
  }
  return all.filter((x) => x.qty > 0).sort((a, b) => b.revenue - a.revenue).slice(0, n);
}

export type Compare = { a: SalesAnswer; b: Totals & { range: Range }; pct: number; movers: { item: Item; diff: number }[] };

export function compareSales(s: ShopData, r: Range, against?: Range): Compare {
  const a = salesTotal(s, r);
  let prev: Range;
  if (against) prev = against;
  else if (r.key === "this_week" || r.key === "last_week") prev = { ...r, from: addDays(r.from, -7), to: addDays(r.to, -7), partial: false };
  else if (r.key === "this_month" || r.key === "last_month") {
    const to = addDays(r.from, -1);
    prev = { ...r, from: monthStart(to), to: r.key === "this_month" ? addDays(monthStart(to), diffDays(r.to, r.from)) : to, partial: false };
  } else prev = { ...r, from: addDays(r.from, -7), to: addDays(r.to, -7), partial: false };
  const recA = recsIn(s, r);
  const recB = recsIn(s, prev);
  let bt = sum(recB);
  if (r.partial && r.to === s.today && recB.length) {
    const share = hourShare(s.pack, s.hour);
    const last = recB[recB.length - 1];
    const cut = (last.upi + last.cash + last.credit) * (1 - share);
    bt = { ...bt, total: bt.total - cut };
  }
  const qa: Record<string, number> = {};
  for (const d of recA) for (const [id, q] of Object.entries(d.qty)) qa[id] = (qa[id] ?? 0) + q * (s.byId[id]?.price ?? 0);
  for (const d of recB) for (const [id, q] of Object.entries(d.qty)) qa[id] = (qa[id] ?? 0) - q * (s.byId[id]?.price ?? 0);
  const movers = Object.entries(qa)
    .filter(([id]) => s.byId[id])
    .map(([id, diff]) => ({ item: s.byId[id], diff }))
    .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
    .slice(0, 3);
  return { a, b: { ...bt, range: prev }, pct: bt.total > 0 ? (a.total - bt.total) / bt.total : 0, movers };
}

/* ───────── stock ───────── */

/** Units sold per day. Real shops start from a typical figure and move to their own as counts come in. */
export function rateOf(s: ShopData, id: string): number {
  if (s.pace) return s.pace[id]?.rate ?? 0;
  return cached(s, `rate:${id}`, () => {
    const recent = s.days.slice(-56);
    const it = s.byId[id];
    if (!recent.length || it?.custom) return it?.rate ?? 0;
    return sbaRate(
      recent.map((d) => d.qty[id] ?? 0),
      recent.map((d) => d.out.includes(id)),
    );
  });
}

export const basisOf = (s: ShopData, id: string): Basis => s.pace?.[id]?.basis ?? "own";

export type Visit = { supplier: Supplier; date: string; inDays: number; cycle: number };

export function nextVisit(s: ShopData, sup: Supplier): Visit {
  const wd = weekday(s.today);
  let inDays = 7;
  for (let g = 1; g <= 7; g++)
    if (sup.days.includes((wd + g) % 7)) {
      inDays = g;
      break;
    }
  let cycle = 7;
  for (let g = 1; g <= 7; g++)
    if (sup.days.includes((wd + inDays + g) % 7)) {
      cycle = g;
      break;
    }
  return { supplier: sup, date: addDays(s.today, inDays), inDays, cycle };
}

export type ItemPlan = {
  item: Item;
  onShelf: number;
  rate: number;
  plan: StockPlan;
  visit?: Visit;
  verdict: "ok" | "order" | "short" | "out";
  /** False when the shelf was never counted, so the stock figure means nothing yet. */
  known: boolean;
  basis: Basis;
  /** Rupees of sales lost if nothing is done before the next visit. */
  stake: number;
  units: number;
  cost: number;
  planned: number;
};

export function planItem(s: ShopData, id: string): ItemPlan | undefined {
  const item = s.byId[id];
  if (!item || item.service) return undefined;
  return cached(s, `plan:${id}`, () => {
    const sup = s.suppliers.find((x) => x.id === item.supplier);
    const known = s.stockInfo[id]?.known ?? true;
    const onShelf = s.stock[id] ?? 0;
    const rate = rateOf(s, id);
    const visit = sup ? nextVisit(s, sup) : undefined;
    const daily = (sup?.days.length ?? 0) >= 6;
    const plan = planStock({
      rate,
      onShelf,
      toVisit: visit?.inDays ?? 3,
      cycle: visit?.cycle ?? 7,
      packSize: daily ? 1 : Math.max(1, item.caseSize),
      safety: daily ? 0.5 : 2,
    });
    const units = plan.suggested * (daily ? 1 : Math.max(1, item.caseSize));
    const shortDays = plan.runsOutDay !== null && visit ? Math.max(0, visit.inDays - plan.runsOutDay) : 0;
    const verdict: ItemPlan["verdict"] = !known ? "ok" : onShelf <= 0 ? "out" : shortDays > 0.25 ? "short" : units > 0 ? "order" : "ok";
    const stake = (verdict === "out" ? (visit?.inDays ?? 1) : shortDays) * rate * item.price;
    const planned = s.planned.filter((p) => p.itemId === id).reduce((a, p) => a + p.qty, 0);
    return { item, onShelf, rate, plan, visit, verdict, stake, units: known ? units : 0, cost: (known ? units : 0) * item.cost, planned, known, basis: basisOf(s, id) };
  });
}

export function lowStock(s: ShopData): ItemPlan[] {
  return s.items
    .map((i) => planItem(s, i.id))
    .filter((p): p is ItemPlan => !!p && p.known && p.rate > 0 && (p.verdict === "short" || p.verdict === "out" || p.plan.cover < 1.5))
    .sort((a, b) => b.stake - a.stake || a.plan.cover - b.plan.cover);
}

export type Reorder = { visit: Visit; lines: ItemPlan[]; total: number; stake: number };

export function reorderFor(s: ShopData, supplierId: string): Reorder | undefined {
  const sup = s.suppliers.find((x) => x.id === supplierId);
  if (!sup) return undefined;
  const lines = s.items
    .filter((i) => i.supplier === sup.id)
    .map((i) => planItem(s, i.id))
    .filter((p): p is ItemPlan => !!p && p.units > 0)
    .sort((a, b) => b.stake - a.stake || b.cost - a.cost);
  return { visit: nextVisit(s, sup), lines, total: lines.reduce((a, l) => a + l.cost, 0), stake: lines.reduce((a, l) => a + l.stake, 0) };
}

/** The supplier to talk about: the one named, else the next visit with the most at stake. */
export function pickSupplier(s: ShopData, named?: string, tomorrow = false): Reorder | undefined {
  if (named) return reorderFor(s, named);
  const all = s.suppliers.map((x) => reorderFor(s, x.id)).filter((r): r is Reorder => !!r && r.lines.length > 0);
  const pool = tomorrow ? all.filter((r) => r.visit.inDays === 1) : all;
  return (pool.length ? pool : all).sort((a, b) => a.visit.inDays - b.visit.inDays || b.stake - a.stake || b.total - a.total)[0];
}

/* ───────── seasons ───────── */

export type SeasonPrep = { id: string; name: string; peak: string; inDays: number; lines: { item: Item; extra: number; onShelf: number }[] };

export function seasonPrep(s: ShopData, id?: string, lang: FullLang = "en"): SeasonPrep | undefined {
  const cands: SeasonPrep[] = [];
  for (const se of s.pack.seasons) {
    if (id && se.id !== id) continue;
    const peak = se.peaks.filter((p) => diffDays(p, s.today) >= -se.tail).sort()[0];
    if (!peak) continue;
    const inDays = diffDays(peak, s.today);
    if (!id && inDays > se.lead + 14) continue;
    const window = Math.max(3, Math.min(14, inDays + 1));
    const start = inDays > se.lead ? addDays(peak, -se.lead) : s.today;
    const lines = s.items
      .filter((it) => (se.boost[it.id] ?? se.boost[it.cat]) !== undefined)
      .map((it) => {
        const r = rateOf(s, it.id);
        let extra = 0;
        for (let k = 0; k < window; k++) extra += r * (seasonFactor(s.pack, it, addDays(start, k)) - 1);
        return { item: it, extra: Math.round(extra), onShelf: s.stock[it.id] ?? 0 };
      })
      .filter((l) => l.extra > 0)
      .sort((a, b) => b.extra * b.item.price - a.extra * a.item.price)
      .slice(0, 6);
    cands.push({ id: se.id, name: se.name[lang], peak, inDays, lines });
  }
  return cands.sort((a, b) => a.inDays - b.inDays)[0];
}

/* ───────── payments ───────── */

export type PayCheck = { payment: Payment; verdict: RakshaVerdict; usual: number; hour: number; cashBack: boolean };

const payHour = (p: Payment) => Number(p.ts.slice(11, 13)) + Number(p.ts.slice(14, 16)) / 60;

/** The last 30 days' other payments. They are sorted once for the shop, not again for every payment. */
function usualPay(s: ShopData, p: Payment): Usual {
  const { sorted, ids } = cached(s, "amounts", () => {
    const since = addDays(s.today, -30);
    const recent = s.payments.filter((x) => x.ts.slice(0, 10) >= since);
    return { sorted: recent.map((x) => x.amount).sort((a, b) => a - b), ids: new Set(recent.map((x) => x.id)) };
  });
  let below = 0;
  for (let hi = sorted.length; below < hi; ) {
    const mid = (below + hi) >> 1;
    if (sorted[mid] < p.amount) below = mid + 1;
    else hi = mid;
  }
  const self = ids.has(p.id) ? below : Infinity;
  const n = sorted.length - (self < Infinity ? 1 : 0);
  if (n < 10) return usualFor(p.amount, [s.pack.avgBill]);
  const at = (i: number) => sorted[i < self ? i : i + 1];
  return { usual: n % 2 ? at(n >> 1) : (at((n >> 1) - 1) + at(n >> 1)) / 2, percentile: below / n };
}

export function checkPayment(s: ShopData, p: Payment, cashBack?: boolean): PayCheck {
  const cb = !!(cashBack ?? p.cashBack);
  const hour = payHour(p);
  const usual = usualPay(s, p);
  return { payment: p, verdict: raksha({ amount: p.amount, newPayer: p.newPayer, hour, cashBack: cb, hours: s.pack.hours }, usual), usual: usual.usual, hour, cashBack: cb };
}

/** Money asked back in cash is left out of totals until it has been checked in the bank. */
export const counted = (p: Payment) => !p.cashBack || !!p.checked;

export function paymentsIn(s: ShopData, r: Range): Payment[] {
  return s.payments.filter((p) => p.ts.slice(0, 10) >= r.from && p.ts.slice(0, 10) <= r.to);
}

/** The payment the owner most likely means. */
export function findPayment(s: ShopData, amount?: number): Payment | undefined {
  const recent = s.payments.filter((p) => p.ts.slice(0, 10) >= addDays(s.today, -14));
  if (amount !== undefined) {
    const hits = recent.filter((p) => Math.abs(p.amount - amount) <= 1);
    return hits[hits.length - 1];
  }
  const flagged = recent.filter((p) => !p.checked && checkPayment(s, p).verdict.level !== "normal");
  return flagged[flagged.length - 1] ?? recent[recent.length - 1];
}

export function flaggedPayments(s: ShopData, days = 3): PayCheck[] {
  const since = addDays(s.today, -days);
  return s.payments
    .filter((p) => p.ts.slice(0, 10) >= since && !p.checked)
    .map((p) => checkPayment(s, p))
    .filter((c) => c.verdict.level !== "normal");
}

/* ───────── customers ───────── */

export type CustomerView = {
  c: Customer;
  visits: number;
  lastAgo: number;
  usualGap: number;
  avgSpend: number;
  monthly: number;
  pAlive: number;
  status: "usual" | "remind" | "call";
  lapsed: boolean;
};

export function customerView(s: ShopData, id: string): CustomerView | undefined {
  return cached(s, `cust:${id}`, () => {
    const c = s.customers.find((x) => x.id === id);
    if (!c) return undefined;
    const vs = s.visits.filter((v) => v.customerId === id);
    if (!vs.length) return { c, visits: 0, lastAgo: 999, usualGap: c.gap, avgSpend: c.spend, monthly: 0, pAlive: 0, status: "call" as const, lapsed: false };
    const ago = vs.map((v) => diffDays(s.today, v.date));
    const rh = rhythm(ago);
    const p = pAlive(rh.x, rh.tx, rh.firstAgo);
    const usualGap = Math.max(1, rh.usualGap || c.gap);
    const avgSpend = vs.reduce((a, v) => a + v.amount, 0) / vs.length;
    const lapsed = rh.lastAgo > Math.max(1.5 * usualGap, usualGap + 3) && regularsCall(p) !== "usual";
    return { c, visits: vs.length, lastAgo: rh.lastAgo, usualGap, avgSpend, monthly: (avgSpend * 30) / usualGap, pAlive: p, status: regularsCall(p), lapsed };
  });
}

export function lapsedCustomers(s: ShopData): CustomerView[] {
  return s.customers
    .map((c) => customerView(s, c.id))
    .filter((v): v is CustomerView => !!v && v.lapsed)
    .sort((a, b) => b.monthly - a.monthly);
}

export function topCustomers(s: ShopData, n = 5): (CustomerView & { last30: number })[] {
  const since = addDays(s.today, -30);
  return s.customers
    .map((c) => {
      const v = customerView(s, c.id)!;
      const last30 = s.visits.filter((x) => x.customerId === c.id && x.date >= since).reduce((a, x) => a + x.amount, 0);
      return { ...v, last30 };
    })
    .filter((v) => v.last30 > 0)
    .sort((a, b) => b.last30 - a.last30)
    .slice(0, n);
}

/* ───────── udhaar ───────── */

export type Account = {
  id: string;
  name: string;
  deva?: string;
  /** Below zero when they have left money in advance. */
  balance: number;
  advance: number;
  oldest?: string;
  ageDays: number;
  lastPaid?: { date: string; amount: number };
  given: number;
  open: { date: string; amount: number; items?: string[] }[];
  /** Every entry, newest first. */
  log: { id: string; date: string; amount: number; items?: string[]; what?: string }[];
};

export function accounts(s: ShopData): Account[] {
  return cached(s, "accounts", () => {
    const by = new Map<string, Account>();
    for (const e of [...s.credit].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
      let a = by.get(e.customerId);
      if (!a) {
        const c = s.customers.find((x) => x.id === e.customerId);
        a = { id: e.customerId, name: c?.name ?? e.customerId, deva: c?.deva, balance: 0, ageDays: 0, given: 0, advance: 0, open: [], log: [] };
        by.set(e.customerId, a);
      }
      a.log.unshift({ id: e.id, date: e.date, amount: e.amount, items: e.items, what: e.what });
      if (e.amount > 0) {
        // Money left with the shop earlier is used up first.
        const used = Math.min(a.advance, e.amount);
        a.advance -= used;
        if (e.amount - used > 0.5) a.open.push({ date: e.date, amount: e.amount - used, items: e.items });
        a.given += e.amount;
      } else {
        // Repayments clear the oldest entries first.
        let left = -e.amount;
        while (left > 0 && a.open.length) {
          const o = a.open[0];
          const take = Math.min(left, o.amount);
          o.amount -= take;
          left -= take;
          if (o.amount <= 0.5) a.open.shift();
        }
        a.advance += left;
        a.lastPaid = { date: e.date, amount: -e.amount };
      }
      a.balance += e.amount;
    }
    for (const a of by.values()) {
      a.oldest = a.open[0]?.date;
      a.ageDays = a.oldest ? diffDays(s.today, a.oldest) : 0;
      a.balance = Math.round(a.balance);
    }
    return [...by.values()];
  });
}

/** UPI money from a customer that exactly matches what they owe: probably a repayment, so ask. */
export type Match = { payment: Payment; account: Account; full: boolean };
export function udhaarMatches(s: ShopData, days = 3): Match[] {
  const since = addDays(s.today, -days);
  const out: Match[] = [];
  for (const p of s.payments) {
    if (!p.customerId || p.ts.slice(0, 10) < since || p.checked) continue;
    const a = accountOf(s, p.customerId);
    if (!a || a.balance <= 0) continue;
    const day = p.ts.slice(0, 10);
    // Already written as paid back on or after that day.
    if (a.lastPaid && a.lastPaid.date >= day) continue;
    const full = Math.abs(p.amount - a.balance) < 1;
    if (full || a.open.some((o) => o.date < day && Math.abs(o.amount - p.amount) < 1)) out.push({ payment: p, account: a, full });
  }
  return out;
}

export const owing = (s: ShopData) => accounts(s).filter((a) => a.balance > 0).sort((a, b) => b.balance - a.balance);
export const accountOf = (s: ShopData, id: string) => accounts(s).find((a) => a.id === id);

/* ───────── orders ───────── */

export type PackLine = { item: Item; qty: number; amount: number; onShelf: number; short: boolean; alt?: Item; options?: Item[] };

export function readOrderLines(s: ShopData, refs: Entities["items"]): { lines: PackLine[]; total: number } {
  const lines: PackLine[] = refs.map((r) => {
    const opts = r.ids.map((id) => s.byId[id]).filter(Boolean);
    // A brand family ("Parle", "dal") defaults to its best seller.
    const item = opts.length > 1 ? [...opts].sort((a, b) => rateOf(s, b.id) * b.price - rateOf(s, a.id) * a.price)[0] : opts[0];
    const qty = r.qty ?? 1;
    const known = item.service || (s.stockInfo[item.id]?.known ?? true);
    const onShelf = item.service || !known ? Infinity : (s.stock[item.id] ?? 0);
    const short = onShelf < qty;
    const alt = short && item.group ? s.items.find((x) => x.group === item.group && x.id !== item.id && (s.stock[x.id] ?? 0) >= qty) : undefined;
    return { item, qty, amount: Math.round(qty * item.price), onShelf, short, alt, options: opts.length > 1 ? opts.slice(0, 4) : undefined };
  });
  return { lines, total: lines.reduce((a, l) => a + l.amount, 0) };
}

/* ───────── things to remember ───────── */

const late = "9999";
/** Still to be done: the nearest day first, the ones without a day last. */
export const openNotes = (s: ShopData): Note[] =>
  cached(s, "notes", () => s.notes.filter((n) => !n.done).sort((a, b) => `${a.on ?? late}${a.at ?? "99"}`.localeCompare(`${b.on ?? late}${b.at ?? "99"}`)));
/** A customer's word that they will pay on a day still to come. */
export const promiseOf = (s: ShopData, customerId: string) => openNotes(s).find((n) => n.kind === "promise" && n.customerId === customerId && n.on && n.on > s.today);

/* ───────── what the shop owes ───────── */

export type Due = {
  supplier: Supplier;
  balance: number;
  /** Bills still open, oldest first. */
  open: { id: string; date: string; amount: number; due?: string }[];
  /** The next amount to pay, and when. */
  next?: { amount: number; on: string };
  overdue: number;
  since?: string;
  lastPaid?: { date: string; amount: number };
  log: DueEntry[];
};

export function dues(s: ShopData): Due[] {
  return cached(s, "dues", () => {
    const by = new Map<string, Due>();
    for (const e of [...s.dues].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.amount - a.amount))) {
      const supplier = s.suppliers.find((x) => x.id === e.supplierId);
      if (!supplier) continue;
      let d = by.get(e.supplierId);
      if (!d) by.set(e.supplierId, (d = { supplier, balance: 0, open: [], overdue: 0, log: [] }));
      d.log.unshift(e);
      if (e.amount > 0) d.open.push({ id: e.id, date: e.date, amount: e.amount, due: e.due });
      else {
        d.lastPaid = { date: e.date, amount: -e.amount };
        let left = -e.amount;
        while (left > 0 && d.open.length) {
          const take = Math.min(left, d.open[0].amount);
          d.open[0].amount -= take;
          left -= take;
          if (d.open[0].amount <= 0.5) d.open.shift();
        }
      }
    }
    for (const d of by.values()) {
      d.balance = Math.round(d.open.reduce((a, o) => a + o.amount, 0));
      const gone = d.open.filter((o) => o.due && o.due < s.today);
      d.overdue = Math.round(gone.reduce((a, o) => a + o.amount, 0));
      d.since = gone.map((o) => o.due!).sort()[0];
      const on = d.open.map((o) => o.due).filter((x): x is string => !!x && x >= s.today).sort()[0];
      if (on) d.next = { on, amount: Math.round(d.open.filter((o) => o.due === on).reduce((a, o) => a + o.amount, 0)) };
    }
    const first = (d: Due) => d.since ?? d.next?.on ?? late;
    return [...by.values()].sort((a, b) => (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : b.balance - a.balance));
  });
}
export const owed = (s: ShopData) => dues(s).filter((d) => d.balance > 0);
export const dueOf = (s: ShopData, supplierId: string) => dues(s).find((d) => d.supplier.id === supplierId);

/* ───────── goods lost, and dates ───────── */

export type Lost = { item: Item; qty: number; why: LossWhy; date: string; worth: number };
export function lossesIn(s: ShopData, r: Range): { list: Lost[]; total: number; home: number } {
  const all = s.losses.filter((x) => x.date >= r.from && x.date <= r.to && s.byId[x.itemId]).map((x) => ({ item: s.byId[x.itemId], qty: x.qty, why: x.why, date: x.date, worth: x.qty * s.byId[x.itemId].cost }));
  const sumOf = (xs: Lost[]) => Math.round(xs.reduce((a, x) => a + x.worth, 0));
  const list = all.filter((x) => x.why !== "home");
  return { list, total: sumOf(list), home: sumOf(all) - sumOf(list) };
}

export type Expiring = { id: string; item: Item; on: string; inDays: number; qty?: number; unsold: number };
/** Dated goods still on the shelf, and how many of them the usual pace won't sell in time. */
export function expiring(s: ShopData, within = 60): Expiring[] {
  return cached(s, `expiring:${within}`, () => {
    const out: Expiring[] = [];
    for (const e of s.expiries) {
      const item = s.byId[e.itemId];
      if (!item || s.losses.some((l) => l.itemId === e.itemId && l.why === "expired" && l.date >= e.date)) continue;
      const known = s.stockInfo[item.id]?.known;
      const shelf = Math.max(0, s.stock[item.id] ?? 0);
      if (known && shelf <= 0) continue;
      const inDays = diffDays(e.on, s.today);
      if (inDays > within || inDays < -60) continue;
      const qty = known ? Math.min(e.qty ?? shelf, shelf) : e.qty;
      out.push({ id: e.id, item, on: e.on, inDays, qty, unsold: qty === undefined ? 0 : Math.max(0, Math.round(qty - rateOf(s, item.id) * Math.max(0, inDays))) });
    }
    return out.sort((a, b) => a.inDays - b.inDays);
  });
}

export type Return = { item: Item; qty: number; why: LossWhy; worth: number };
/** Expired and damaged goods a distributor may take back, by supplier. */
export function toReturn(s: ShopData): { supplier: Supplier; lines: Return[]; total: number }[] {
  const since = addDays(s.today, -45);
  const by = new Map<string, Return[]>();
  const add = (item: Item, qty: number, why: LossWhy) => {
    const sup = s.suppliers.find((x) => x.id === item.supplier);
    if (!sup || sup.kind === "kitchen" || sup.kind === "mandi" || qty <= 0) return;
    const list = by.get(sup.id) ?? [];
    list.push({ item, qty, why, worth: qty * item.cost });
    by.set(sup.id, list);
  };
  for (const l of s.losses) if (l.date >= since && (l.why === "broken" || l.why === "expired" || l.why === "spoilt") && s.byId[l.itemId]) add(s.byId[l.itemId], l.qty, l.why);
  for (const e of expiring(s)) if (e.inDays < 0 && e.qty) add(e.item, e.qty, "expired");
  return [...by.entries()]
    .map(([id, lines]) => ({ supplier: s.suppliers.find((x) => x.id === id)!, lines, total: Math.round(lines.reduce((a, x) => a + x.worth, 0)) }))
    .sort((a, b) => b.total - a.total);
}

/* ───────── the helper ───────── */

export type StaffTotal = { name: string; advance: number; salary: number; leave: number; log: ShopData["staff"] };
export function staffIn(s: ShopData, r: Range): StaffTotal[] {
  const by = new Map<string, StaffTotal>();
  for (const e of s.staff) {
    if (e.date < r.from || e.date > r.to) continue;
    const k = e.name.toLowerCase();
    const x = by.get(k) ?? { name: e.name, advance: 0, salary: 0, leave: 0, log: [] };
    if (e.amount) x[e.pay === "salary" ? "salary" : "advance"] += e.amount;
    x.leave += e.leave ?? 0;
    x.log.unshift(e);
    by.set(k, x);
  }
  return [...by.values()].sort((a, b) => b.advance + b.salary - a.advance - a.salary);
}

/* ───────── what is left for the owner ───────── */

export type Profit = {
  range: Range;
  sales: number;
  /** What the goods sold cost, and the share of sales kept after it. */
  cost: number;
  margin: number;
  spent: number;
  staff: number;
  lost: number;
  home: number;
  net: number;
  /** Worked out from what was sold, rather than from a typical basket. */
  own: boolean;
  top: { item: Item; earned: number }[];
};

export function profitOf(s: ShopData, r: Range): Profit {
  return cached(s, `profit:${r.from}:${r.to}`, () => {
    const sales = salesTotal(s, r).total;
    const sold = itemSales(s, r, s.items.map((i) => i.id)).filter((x) => x.qty > 0);
    const known = sold.reduce((a, x) => a + x.revenue, 0);
    const own = known >= sales * 0.5 && known > 0;
    const basket = own ? sold.map((x) => ({ item: x.item, qty: x.qty })) : s.items.map((item) => ({ item, qty: rateOf(s, item.id) || item.rate }));
    const worthOf = basket.reduce((a, x) => a + x.qty * x.item.price, 0);
    const margin = worthOf > 0 ? basket.reduce((a, x) => a + x.qty * (x.item.price - x.item.cost), 0) / worthOf : 0;
    const spentAll = s.expenses.filter((e) => e.date >= r.from && e.date <= r.to);
    const total = (xs: { amount?: number }[]) => Math.round(xs.reduce((a, e) => a + (e.amount ?? 0), 0));
    const loss = lossesIn(s, r);
    const spent = total(spentAll.filter((e) => !e.home));
    const staff = total(s.staff.filter((e) => e.date >= r.from && e.date <= r.to));
    const cost = Math.round(sales * (1 - margin));
    const top = sold.map((x) => ({ item: x.item, earned: Math.round(x.qty * (x.item.price - x.item.cost)) })).sort((a, b) => b.earned - a.earned).slice(0, 5);
    return { range: r, sales: Math.round(sales), cost, margin, spent, staff, lost: loss.total, home: total(spentAll.filter((e) => e.home)) + loss.home, net: Math.round(sales) - cost - spent - staff - loss.total, own, top };
  });
}

/** Money that isn't moving: goods beyond a month's need, and udhaar older than 30 days. */
export function stuckMoney(s: ShopData) {
  return cached(s, "stuck", () => {
    const goods = s.items
      .filter((i) => !i.service && s.stockInfo[i.id]?.known)
      .map((item) => {
        const qty = s.stock[item.id] ?? 0;
        const rate = rateOf(s, item.id);
        return { item, qty, days: rate > 0 ? qty / rate : 999, worth: Math.max(0, qty - rate * 30) * item.cost };
      })
      .filter((x) => x.worth >= 50)
      .sort((a, b) => b.worth - a.worth);
    const old = owing(s)
      .map((a) => ({ account: a, amount: Math.min(a.balance, a.open.filter((o) => diffDays(s.today, o.date) > 30).reduce((x, o) => x + o.amount, 0)) }))
      .filter((x) => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    const stock = Math.round(goods.reduce((a, x) => a + x.worth, 0));
    const udhaar = Math.round(old.reduce((a, x) => a + x.amount, 0));
    return { goods, old, stock, udhaar, total: stock + udhaar };
  });
}

/** Why a day may be slower: only what the books can show. */
export function quietDay(s: ShopData) {
  const today = salesTotal(s, rangeOf(s, undefined));
  const month = (d: string) => d.slice(0, 7);
  const out = lowStock(s).filter((p) => p.verdict === "out" || p.onShelf <= 0).slice(0, 3);
  return { today, base: today.base, out, gone: lapsedCustomers(s), monthEnd: month(addDays(s.today, 4)) !== month(s.today) || Number(s.today.slice(8)) >= 27 };
}

/* ───────── briefing ───────── */

export type Decision =
  | { id: string; kind: "note"; stake: number; note: Note }
  | { id: string; kind: "owe"; stake: number; due: Due }
  | { id: string; kind: "expiry"; stake: number; lot: Expiring }
  | { id: string; kind: "stock"; stake: number; reorder: Reorder; short: ItemPlan[] }
  | { id: string; kind: "regular"; stake: number; view: CustomerView }
  | { id: string; kind: "udhaar"; stake: number; account: Account }
  | { id: string; kind: "payment"; stake: number; check: PayCheck }
  | { id: string; kind: "season"; stake: number; prep: SeasonPrep }
  | { id: string; kind: "match"; stake: number; match: Match };

export function decisions(s: ShopData, lang: FullLang = "en"): Decision[] {
  const out: Decision[] = [];
  for (const sup of s.suppliers) {
    const r = reorderFor(s, sup.id);
    if (!r || !r.lines.length || r.visit.inDays > 2) continue;
    const short = r.lines.filter((l) => l.verdict === "short" || l.verdict === "out");
    if (!short.length) continue;
    out.push({ id: `stock:${sup.id}:${r.visit.date}`, kind: "stock", stake: r.stake, reorder: r, short });
  }
  for (const v of lapsedCustomers(s).slice(0, 2)) {
    if (v.status !== "call") continue;
    const last = s.visits.filter((x) => x.customerId === v.c.id).map((x) => x.date).sort().pop() ?? "";
    out.push({ id: `regular:${v.c.id}:${last}`, kind: "regular", stake: v.monthly, view: v });
  }
  for (const n of openNotes(s)) if (n.on && n.on <= s.today) out.push({ id: `note:${n.id}`, kind: "note", stake: n.amount ?? 0, note: n });
  for (const d of owed(s)) {
    const on = d.since ?? d.next?.on;
    if (on && diffDays(on, s.today) <= 1) out.push({ id: `owe:${d.supplier.id}:${on}`, kind: "owe", stake: d.overdue || d.next!.amount, due: d });
  }
  for (const e of expiring(s, 7)) if (e.inDays < 0 || e.unsold > 0) out.push({ id: `expiry:${e.id}`, kind: "expiry", stake: (e.unsold || e.qty || 1) * e.item.cost, lot: e });
  for (const a of owing(s)) {
    // They have given a day: leave them alone till then.
    if (a.ageDays < 30 || a.balance < 300 || openNotes(s).some((n) => n.kind === "promise" && n.customerId === a.id)) continue;
    out.push({ id: `udhaar:${a.id}:${a.oldest}`, kind: "udhaar", stake: a.balance, account: a });
  }
  for (const c of flaggedPayments(s, 3)) out.push({ id: `payment:${c.payment.id}`, kind: "payment", stake: c.payment.amount * (c.verdict.level === "stop" ? 3 : 2), check: c });
  for (const m of udhaarMatches(s)) out.push({ id: `match:${m.payment.id}`, kind: "match", stake: m.payment.amount * 1.5, match: m });
  const se = seasonPrep(s, undefined, lang);
  if (se && se.lines.length && se.inDays <= 21 && se.inDays >= 0) {
    const stake = se.lines.reduce((a, l) => a + l.extra * l.item.price, 0) * 0.3;
    out.push({ id: `season:${se.id}:${se.peak}`, kind: "season", stake, prep: se });
  }
  const status = s.decisions;
  // What has a day on it comes first, then whatever is worth the most.
  const dated = (d: Decision) => (d.kind === "note" ? 0 : d.kind === "owe" ? 1 : 2);
  return out
    .filter((d) => status[d.id] !== "done")
    .sort((a, b) => (status[a.id] === "later" ? 1 : 0) - (status[b.id] === "later" ? 1 : 0) || dated(a) - dated(b) || b.stake - a.stake);
}

/* ───────── money out, cash box, demand ───────── */

/** What running the shop cost, or what was taken home. */
export function expensesIn(s: ShopData, r: Range, home = false) {
  const list = s.expenses.filter((e) => e.date >= r.from && e.date <= r.to && !!e.home === home);
  return { list, total: list.reduce((a, e) => a + e.amount, 0) };
}

/** What people asked for that the shop didn't have, most asked first. */
export function askedFor(s: ShopData, days = 30) {
  const since = addDays(s.today, -days);
  const by = new Map<string, { word: string; itemId?: string; times: number; last: string }>();
  for (const a of s.asked) {
    if (a.date < since) continue;
    const k = a.itemId ?? a.word.toLowerCase();
    const x = by.get(k);
    if (x) {
      x.times++;
      x.last = a.date;
    } else by.set(k, { word: a.word, itemId: a.itemId, times: 1, last: a.date });
  }
  return [...by.values()].sort((a, b) => b.times - a.times || (a.last < b.last ? 1 : -1));
}
