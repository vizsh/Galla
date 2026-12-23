/* From an understood question to a finished answer. Every figure comes from skills.ts; this file
   only decides what to say first, what to show, and what to ask next. */
import { addDays, diffDays, localISO } from "../data/dates.ts";
import type { Draft, Entry } from "../data/ledger.ts";
import { isFull, type Customer, type FullLang, type Item, type LangCode, type PayMode, type ShopData, type UnitId } from "../data/types.ts";
import type { Answer, Bars, Card, Choice, DecisionView, Pending, Row, Source, Tone } from "./answer.ts";
import * as F from "./format.ts";
import { t, type Key, type Params } from "./format.ts";
import { CUES, HONORIFICS } from "./lexicon.ts";
import { earlier } from "./later.ts";
import { FEELS, hasCue, nearItems, unknownLines, type Context, type IntentId, type ItemRef, type Parse, type ShopIndex } from "./nlu.ts";
import { billOf, paidOf } from "./bill.ts";
import { DESK_INTENTS, noteLike } from "./desk.ts";
import { STRENGTHS } from "./numbers.ts";
import { addGoods, forOne, goodsAdded, strayName, strayText } from "./newgoods.ts";
import { dayWords, ownerAnswer, ownerDecision, ownerEntry, ownerSaved, useTitles } from "./owner.ts";
import { capital, coverText, customer, itemList, mid, MODE_KEY, nm, OWNER_ONLY, OWNER_WRITES, Reply, slug, supplierOf, verdictTone, who, type Options } from "./reply.ts";
import * as K from "./skills.ts";
import type { Range } from "./skills.ts";
import { about } from "./spending.ts";
import { normalize, phon, tokenize } from "./text.ts";
import { readable } from "./wrote.ts";

/* ───────── small pieces ───────── */

function weekBars(s: ShopData, L: FullLang, r: Range): Bars {
  const single = r.from === r.to;
  const from = single ? addDays(r.to, -6) : r.from;
  const items: Bars["items"] = [];
  for (let d = from; d <= r.to && items.length < 31; d = addDays(d, 1)) {
    const v = K.salesTotal(s, { key: "weekday", from: d, to: d, partial: d === s.today }).total;
    items.push({ label: F.dayShort(L, d), value: v, text: `${F.dayName(L, d)}, ${F.dateText(L, d)}: ${F.rupees(v)}`, now: single ? d === r.from : d === s.today });
  }
  return { label: single ? t(L, "l_week") : F.rangeText(L, r), items, ends: items.length > 8 ? [F.dateText(L, from), F.dateText(L, addDays(from, items.length - 1))] : undefined };
}

/** The entries behind a period's sales. */
function salesSources(s: ShopData, L: FullLang, r: Range): Source[] {
  const pays = K.paymentsIn(s, r);
  const khata = s.credit.filter((e) => e.amount > 0 && e.date >= r.from && e.date <= r.to);
  const days: Row[] = [];
  for (let d = r.to; d >= r.from && days.length < 7; d = addDays(d, -1)) {
    const tt = K.salesTotal(s, { key: "weekday", from: d, to: d, partial: false });
    if (tt.total > 0 || d === r.to) days.push({ label: `${F.dayShort(L, d)}, ${F.dateText(L, d)}`, value: F.rupees(tt.total), sub: t(L, "close_split", { upi: F.rupees(tt.upi), cash: F.rupees(tt.cash), credit: F.rupees(tt.credit) }) });
  }
  return [
    { label: t(L, "src_sales"), rows: days },
    { label: t(L, "src_upi"), rows: pays.slice(-6).reverse().map((p) => ({ label: p.payer, sub: F.moment(L, s, p.ts), value: F.rupees(p.amount) })), more: pays.length > 6 ? t(L, "l_more", { n: pays.length - 6 }) : undefined },
    {
      label: t(L, "src_khata"),
      rows: khata.slice(-5).reverse().map((e) => ({ label: who(L, customer(s, e.customerId) ?? { name: e.customerId }), sub: F.dateText(L, e.date), value: F.rupees(e.amount) })),
      more: khata.length > 5 ? t(L, "l_more", { n: khata.length - 5 }) : undefined,
    },
  ];
}

function baseLabel(l: FullLang, a: K.SalesAnswer): string {
  if (a.base!.kind === "usual_weekday") {
    const day = F.dayName(l, a.range.from);
    return t(l, a.range.partial ? "base_usual" : "base_usual_full", { day });
  }
  if (a.range.key === "last_month") return t(l, "base_month_before");
  if (a.range.key === "last_week") return t(l, "base_week_before");
  return t(l, "base_prev", { period: t(l, a.range.key.includes("month") ? "p_month" : "p_week").toLowerCase() });
}
function salesCard(s: ShopData, L: FullLang, a: K.SalesAnswer, r: Range): Card {
  const share = (x: number) => (a.total > 0 ? x / a.total : 0);
  return {
    kind: "stat",
    label: capital(L, F.rangeText(L, r)),
    value: F.rupees(a.total),
    delta: a.base && Math.abs(a.base.pct) >= 0.03 ? { up: a.base.pct > 0, text: `${F.percent(a.base.pct)} ${t(L, "l_vs")} ${mid(L, baseLabel(L, a))}` } : undefined,
    split: [
      { key: "upi", label: t(L, "l_upi"), value: F.rupees(a.upi), share: share(a.upi) },
      { key: "cash", label: t(L, "l_cash"), value: F.rupees(a.cash), share: share(a.cash) },
      { key: "credit", label: t(L, "l_credit"), value: F.rupees(a.credit), share: share(a.credit) },
    ],
    bars: weekBars(s, L, r),
  };
}
function stockCard(s: ShopData, L: FullLang, p: K.ItemPlan): Card {
  const days = p.rate > 0 ? p.onShelf / p.rate : null;
  return {
    kind: "stock",
    name: F.itemName(L, p.item),
    qty: F.qty(L, p.item, p.onShelf),
    days,
    horizon: p.visit?.inDays ?? 3,
    lasts: days === null ? "" : t(L, "l_days", { n: coverText(L, days) }),
    visit: p.visit ? `${F.supplierName(L, p.visit.supplier)}, ${F.when(L, s, p.visit.date)}` : "",
    tone: verdictTone(p),
  };
}

function stockWhy(s: ShopData, L: FullLang, p: K.ItemPlan): { rows: Row[]; sources: Source[] } {
  const last = s.deliveries.filter((d) => d.lines.some((l) => l.itemId === p.item.id)).slice(-3).reverse();
  const info = s.stockInfo[p.item.id];
  const sold: Row[] = [];
  for (let k = 0; k < 7; k++) {
    const d = addDays(s.today, -k);
    const q = K.itemSales(s, { key: "weekday", from: d, to: d, partial: k === 0 }, [p.item.id])[0]?.qty ?? 0;
    if (q > 0) sold.push({ label: `${F.dayShort(L, d)}, ${F.dateText(L, d)}`, value: F.qty(L, p.item, q) });
  }
  return {
    rows: [
      { label: t(L, "l_on_shelf"), value: F.qty(L, p.item, p.onShelf), sub: info?.asOf ? t(L, "stock_est", { date: F.dateText(L, info.asOf) }) : undefined },
      { label: t(L, "l_rate"), value: `${F.qty(L, p.item, Math.max(p.rate, 0))} ${t(L, "l_per_day").toLowerCase()}`, sub: t(L, `l_basis_${p.basis}` as Key) },
      ...(p.visit ? [{ label: t(L, "l_visit"), value: capital(L, F.when(L, s, p.visit.date)), sub: F.supplierName(L, p.visit.supplier) }] : []),
    ],
    sources: [
      { label: t(L, "l_top"), rows: sold },
      { label: t(L, "src_bills"), rows: last.map((d) => ({ label: supplierOf(L, s, d.supplierId), sub: F.dateText(L, d.date), value: F.qty(L, p.item, d.lines.find((l) => l.itemId === p.item.id)!.qty) })) },
    ].map((x, i) => (i === 0 ? { ...x, label: t(L, "src_sales") } : x)),
  };
}

function reorderCard(s: ShopData, L: FullLang, r: K.Reorder, plain = false): Card {
  const make = r.visit.supplier.kind === "kitchen";
  const approved = s.planned.some((p) => p.supplierId === r.visit.supplier.id && p.date === r.visit.date);
  return {
    kind: "reorder",
    title: make ? t(L, "l_make") : F.supplierName(L, r.visit.supplier),
    when: capital(L, F.when(L, s, r.visit.date)),
    lines: r.lines.slice(0, 40).map((x) => ({
      itemId: x.item.id,
      name: F.itemName(L, x.item),
      qty: F.orderQty(L, x.item, x.units),
      units: x.units,
      cost: plain ? "" : F.rupees(x.cost),
      tone: x.verdict === "out" ? "bad" : x.verdict === "short" ? "warn" : undefined,
    })),
    total: plain ? "" : F.rupees(r.total),
    approved,
  };
}
const planDraft = (r: K.Reorder): Draft => ({ kind: "planned", data: { supplierId: r.visit.supplier.id, date: r.visit.date, lines: r.lines.map((l) => ({ itemId: l.item.id, qty: l.units })) } });

const REASON: Record<string, [Key, Key]> = {
  amount: ["pay_reason_amount_hit", "pay_reason_amount"],
  new: ["pay_reason_new_hit", "pay_reason_new"],
  cash: ["pay_reason_cash_hit", "pay_reason_cash"],
};
export function payReasons(L: FullLang, c: K.PayCheck): { text: string; hit: boolean }[] {
  return c.verdict.reasons.map((r) => {
    if (r.id === "hour") {
      const key: Key = c.hour >= 19 && c.hour < 22 && r.hit ? "pay_reason_rush" : r.hit ? "pay_reason_late" : "pay_reason_quiet";
      return { text: t(L, key), hit: r.hit };
    }
    const [hit, miss] = REASON[r.id];
    const near = r.id === "amount" && !r.hit && c.verdict.ratio >= 2;
    return { text: t(L, r.hit || near ? hit : miss, { usual: F.rupees(c.usual), times: Math.max(2, Math.round(c.verdict.ratio)) }), hit: r.hit };
  });
}
export function payCard(s: ShopData, L: FullLang, c: K.PayCheck): Card {
  return {
    kind: "payment",
    id: c.payment.id,
    amount: F.rupees(c.payment.amount),
    payer: c.payment.newPayer ? c.payment.vpa : c.payment.payer,
    when: capital(L, F.moment(L, s, c.payment.ts)),
    level: c.verdict.level,
    levelText: t(L, `l_level_${c.verdict.level}` as Key),
    reasons: payReasons(L, c),
    checked: !!c.payment.checked,
  };
}

/** A decision in words, for the Today screen and the briefing. */
export function decisionView(s: ShopData, L: FullLang, d: K.Decision): DecisionView {
  switch (d.kind) {
    case "note":
    case "owe":
    case "expiry":
      return ownerDecision(s, L, d);
    case "stock": {
      const make = d.reorder.visit.supplier.kind === "kitchen";
      const supplier = F.supplierName(L, d.reorder.visit.supplier);
      const w = F.when(L, s, d.reorder.visit.date);
      return {
        id: d.id,
        kind: d.kind,
        title: t(L, make ? "d_make_title" : "d_stock_title", { supplier, when: w }),
        detail: t(L, "d_stock_detail", { items: itemList(L, false, s, d.short.map((x) => x.item.id), 2), n: d.short.length, count: d.reorder.lines.length, total: F.rupees(d.reorder.total) }),
        ask: t(L, "d_stock_ask"),
        askText: t(L, "f_reorder_from", { supplier }),
      };
    }
    case "regular": {
      const name = who(L, d.view.c);
      return {
        id: d.id,
        kind: d.kind,
        title: t(L, "d_regular_title", { name, days: d.view.lastAgo }),
        detail: t(L, "d_regular_detail", { gap: Math.round(d.view.usualGap), monthly: F.rupees(d.view.monthly) }),
        ask: t(L, "d_regular_ask"),
        askText: t(L, "f_message", { name }),
      };
    }
    case "udhaar": {
      const name = who(L, d.account);
      return {
        id: d.id,
        kind: d.kind,
        title: t(L, "d_udhaar_title", { name, amount: F.rupees(d.account.balance) }),
        detail: t(L, "d_udhaar_detail", { days: d.account.ageDays }),
        ask: t(L, "d_udhaar_ask"),
        askText: t(L, "f_remind", { name }),
      };
    }
    case "payment": {
      const amount = F.rupees(d.check.payment.amount);
      return {
        id: d.id,
        kind: d.kind,
        title: t(L, "d_payment_title", { amount }),
        detail: t(L, "d_payment_detail", { when: capital(L, F.moment(L, s, d.check.payment.ts)), times: Math.max(2, Math.round(d.check.verdict.ratio)) }),
        ask: t(L, "d_payment_ask"),
        askText: t(L, "f_check_amount", { amount }),
      };
    }
    case "season": {
      const name = K.seasonPrep(s, d.prep.id, L)?.name ?? d.prep.name;
      return {
        id: d.id,
        kind: d.kind,
        title: t(L, "d_season_title", { name, days: d.prep.inDays }),
        detail: t(L, "d_season_detail", { items: itemList(L, false, s, d.prep.lines.map((x) => x.item.id), 3) }),
        ask: t(L, "d_season_ask"),
        askText: t(L, "f_season"),
      };
    }
    case "match": {
      const name = who(L, d.match.account);
      const amount = F.rupees(d.match.payment.amount);
      return { id: d.id, kind: d.kind, title: t(L, "d_match_title", { name, amount }), detail: t(L, "d_match_detail"), ask: t(L, "d_match_ask"), askText: t(L, "f_paid", { name, amount }) };
    }
  }
}

useTitles((s, l, d) => decisionView(s, l, d).title);

/** One ledger entry in words, for the history list and for undo. */
export function entryText(s: ShopData, L: FullLang, e: Entry): string {
  const item = (id: string | undefined) => (id && s.byId[id] ? F.itemName(L, s.byId[id]) : "");
  const name = (id: string) => who(L, customer(s, id) ?? { name: "" });
  const sup = (id: string) => {
    const x = s.suppliers.find((v) => v.id === id);
    return x ? F.supplierName(L, x) : "";
  };
  switch (e.kind) {
    case "credit":
      return t(L, e.data.amount > 0 ? "e_credit" : "e_paid", { name: name(e.data.customerId), amount: F.rupees(Math.abs(e.data.amount)) });
    case "sale":
      return t(L, "e_sale", { what: e.data.itemId ? `${F.qty(L, s.byId[e.data.itemId] ?? { unit: "pc" } as Item, e.data.qty)} ${item(e.data.itemId)}` : t(L, MODE_KEY[e.data.mode]), amount: F.rupees(e.data.amount) });
    case "close":
      return t(L, "e_close", { amount: F.rupees(e.data.cash) });
    case "purchase":
      return t(L, "e_purchase", { item: item(e.data.itemId), qty: s.byId[e.data.itemId] ? F.qty(L, s.byId[e.data.itemId], e.data.qty) : e.data.qty, n: e.data.qty });
    case "delivery":
      return t(L, "e_delivery", { supplier: sup(e.data.supplierId), amount: F.rupees(e.data.total) });
    case "count":
      return t(L, "e_count", { item: item(e.data.itemId), qty: s.byId[e.data.itemId] ? F.qty(L, s.byId[e.data.itemId], e.data.qty) : e.data.qty });
    case "soldout":
      return t(L, "e_soldout", { item: item(e.data.itemId) });
    case "price":
      return t(L, "e_price", { item: item(e.data.itemId), amount: F.rupees(e.data.price) });
    case "payment":
      return t(L, "e_payment", { amount: F.rupees(e.data.amount), name: e.data.customerId ? name(e.data.customerId) : e.data.payer });
    case "checked":
      return t(L, "e_checked");
    case "item":
      return t(L, "e_item", { item: F.itemName(L, e.data) });
    case "supplier":
      return t(L, "e_supplier", { supplier: F.supplierName(L, e.data) });
    case "customer":
      return t(L, "e_customer", { name: who(L, e.data) });
    case "phrase":
      return t(L, "e_phrase");
    case "word":
      return t(L, "e_word", { word: `${e.data.word} = ${e.data.itemId ? item(e.data.itemId) : e.data.customerId ? name(e.data.customerId) : ""}` });
    case "asked":
      return t(L, "e_asked", { word: e.data.itemId ? item(e.data.itemId) : e.data.word });
    case "note":
    case "noted":
    case "owe":
    case "loss":
    case "expiry":
    case "staff":
      return ownerEntry(s, L, e);
    case "expense":
      return e.data.home ? t(L, "e_home", { amount: F.rupees(e.data.amount) }) : t(L, "e_expense", { what: e.data.what, amount: F.rupees(e.data.amount) });
    case "decision":
      return t(L, "e_decision");
    case "planned":
      return t(L, "e_planned", { supplier: sup(e.data.supplierId) });
    case "undo":
      return t(L, "e_undo");
  }
}

/* ───────── the answer ───────── */

/** Questions this shop can really answer, for when a message wasn't understood. */
function examplesFor(s: ShopData, L: FullLang): string[] {
  const it = s.items.find((i) => !i.service && s.stockInfo[i.id]?.known);
  return [t(L, "f_sales_today"), it && t(L, "f_stock_item", { item: F.itemName(L, it) }), t(L, "f_udhaar"), t(L, "f_reorder")].filter((x): x is string => !!x);
}

const UPI_WORDS = ["upi", "gpay", "phonepe", "paytm", "online", "यूपीआई", "ऑनलाइन", "યુપીઆઈ", "ઓનલાઇન", "यूपीआय"];
/** What else a sale is called, for "sale hai" in answer to "who gave it?". */
const SALE_WORDS = "sale sell bikri bikree becha biki counter vikri sold बिक्री सेल बेचा विक्री વેચાણ વકરો vechan";

export function respond(p: Parse, s: ShopData, idx: ShopIndex, ctx: Context, opt: Options = {}): Answer {
  const want = opt.fixed ?? p.lang;
  const L: FullLang = isFull(want) ? want : ctx.lang && isFull(ctx.lang) ? ctx.lang : "en";
  const { ent } = p;
  const R = new Reply({ lang: want, L, s, intent: p.intent, confidence: p.confidence });
  const past = p.question ? undefined : (earlier(p.tokens, s.today)?.on ?? (/^(yesterday|daybefore|weekday)$/.test(p.ent.date?.cue ?? "") ? K.rangeOf(s, p.ent.date).from : undefined));
  if (past && past < s.today) R.on = past;
  const tr = (k: Key, v: Params = {}) => t(L, k, v);
  const pend = (x: Omit<Pending, "yes" | "no" | "intent"> & { yes?: string }) => {
    R.pending = { intent: p.intent, yes: tr(p.intent === "undo.last" ? "l_undo" : "l_yes"), no: tr("l_no"), ...x };
  };

  // Tamil, Telugu and other scripts the rules don't cover: say so instead of guessing.
  if (!isFull(p.lang) && p.confidence < 0.9 && p.intent !== "settings.lang") {
    const a = new Reply({ lang: L, L, s, intent: "unknown", confidence: p.confidence });
    return a.say("script_unread", { name: F.langLabel(p.lang) }).card({ kind: "examples", items: examplesFor(s, L) }).build();
  }

  if (opt.role === "helper" && (OWNER_ONLY.has(p.intent) || ent.part || ent.tally || ent.paidBack) && !ent.wanted) return R.say(OWNER_WRITES.has(p.intent) ? "owner_writes" : "owner_only").build();

  /* Who and what we are talking about, falling back on the conversation. */
  const custId = ent.customer?.id ?? (p.backref && ctx.lastSubject !== "item" ? ctx.lastCustomer : undefined);
  // "Maggi khatam", then "Gupta ji 120": the 120 is not for the Maggi unless they say so.
  // Goods that were named and aren't on the list are never the ones spoken of before.
  const refs: ItemRef[] = ent.items.length ? ent.items : (p.backref || (p.followup && !p.intent.startsWith("udhaar") && !ent.unknownItem && !ent.strays?.length)) && ctx.lastItems?.length && !p.intent.startsWith("cust") ? [{ ids: ctx.lastItems, word: "", start: -1, end: -1, score: 1 }] : [];
  const date = ent.date ?? (p.followup && !ent.date ? ctx.lastDate : undefined);

  /** Goods the shop doesn't list. Said wrongly, or new? With a price they go on the list, and what was said about them is done as well. */
  const chooseItem = (word: string, then: string): Answer => {
    const stray = ent.strays?.find((x) => x.word === word);
    const shown = stray ? strayName(L, s, stray) : word;
    const near = stray?.id ? [] : nearItems(word, idx);
    const options: Choice[] = near.map((id) => ({ label: F.itemName(L, s.byId[id]), learn: { word, itemId: id, then } }));
    const card = () => R.card(options.length > 0 && { kind: "choose", word, options, none: near.length ? tr("l_none_these") : undefined });
    // Prices are the owner's to set.
    if (opt.role === "helper") {
      R.say(near.length ? "item_which" : "item_unknown", { word });
      card();
      R.wait = { intent: p.intent, need: "item", word, then };
      if (!near.length) R.ask(tr("f_low"), tr("f_help"));
      return R.build();
    }
    if (near.length) R.say("item_which", { word }).say("item_or_new");
    else R.say("item_new_ask", { word: shown });
    const usual = s.pack.items.find((i) => i.id === stray?.id);
    if (usual && usual.price > 0) options.push({ label: tr("l_usual_price", { price: F.rupees(usual.price) }), say: F.rupees(usual.price), plus: true });
    else if (near.length) options.push({ label: tr("l_add_new", { item: word }), say: tr("f_new_item", { item: word }), plus: true });
    card();
    // Once it is on the list its price has been said, so "kitne ka hai" needs no answer of its own.
    R.wait = { intent: "item.add", need: "amount", word, then: p.intent === "price.get" ? undefined : then, was: p.intent, ent: { fresh: [{ name: word, id: stray?.id, unit: unitOf(stray?.unit) }] } };
    return R.build();
  };
  const chooseCustomer = (ids: string[]): Answer => {
    const list = ids.slice(0, 4).map((id) => customer(s, id)).filter((c): c is Customer => !!c);
    R.say("cust_which", (l) => ({ options: F.join(l, list.map((c) => who(l, c)), "or") }));
    R.card({ kind: "choose", options: list.map((c) => ({ label: who(L, c), is: { id: c.id, then: p.text, wait: ctx.await } })) });
    return R.build();
  };

  if (s.empty && !ent.strays?.length && !ent.unknownItem && !["item.add", "stock.purchase", "greet", "thanks", "smalltalk", "help", "limits", "why", "settings.lang", "settings.speed", "settings.voice", "confirm.yes", "confirm.no", "undo.last", "expense.add", "expense.list", "day.close", "udhaar.add", "udhaar.pay", "udhaar.get", "udhaar.list", "udhaar.remind", "pay.list", "pay.check", "sales.total", "note.add", "note.list", "note.done", "owe.add", "owe.pay", "owe.list", "sum", "profit", "staff.add", "staff.leave", "staff.list", "home.take"].includes(p.intent)) {
    return R.say("empty").build();
  }

  // A close call: ask, and remember the pick for next time.
  if (p.options && p.confidence < 0.42) {
    const picks = p.options.flatMap((intent) => {
      const say = asking(intent);
      return say ? [{ label: say, say, teach: { mask: p.mask.join(" "), intent } }] : [];
    });
    if (picks.length > 1) return R.say("unsure").card({ kind: "choose", options: picks }).build();
    p = { ...p, intent: "unknown" };
  }

  if (DESK_INTENTS.has(p.intent)) {
    const a = ownerAnswer({ p, s, ctx, opt, L, R, tr, pend, best, needItem, chooseItem, chooseCustomer, custId, refs, date });
    if (a) return a;
  }

  /** Goods with a quantity that the shop doesn't list, as they were said: "2 Crocin". */
  const strays = (ent.strays ?? []).filter((x) => x.qty !== undefined);
  const goodsSaid = (l: FullLang) => F.join(l, strays.map((x) => strayText(l, s, x)));

  switch (p.intent) {
    case "item.add":
      return addGoods({
        p, s, ctx, L, R, tr, pend,
        change: (it, price, cost) => respond({ ...p, intent: "price.set", ent: { ...ent, fresh: undefined, items: [{ ids: [it.id], word: "", start: -1, end: -1, score: 1 }], money: price, cost } }, s, idx, ctx, opt),
      });

    /* ── talk ── */
    case "greet":
      R.say(s.hour < 12 ? "greet_morning" : s.hour < 17 ? "greet_afternoon" : "greet_evening");
      return R.ask(tr("f_brief"), tr("f_sales_today"), tr("f_low")).build();
    case "thanks":
      return R.say("thanks").build();
    case "smalltalk": {
      const name = hasCue(p.tokens, ["who are you", "your name", "robot", "human", "are you ai", "kaun", "naam", "कौन", "नाम", "कोण", "नाव", "કોણ", "નામ"]);
      const low = p.tokens.some((x) => FEELS.has(x));
      return R.say(name ? "who" : low ? "low" : "how").ask(tr("f_brief"), low ? undefined : tr("f_help")).build();
    }
    case "help": {
      const it = K.topItems(s, K.rangeOf(s, { cue: "this_month" }), 1)[0]?.item ?? s.items.find((i) => !i.service && s.stockInfo[i.id]?.known) ?? s.items[0];
      const owes = K.owing(s)[0];
      const known = owes ?? s.customers[0];
      R.say("help").card({
        kind: "examples",
        items: [
          known && it && !s.empty && tr("f_breath", { name: who(L, known), item: F.itemName(L, it) }),
          tr("f_change"),
          it && tr("f_stock_item", { item: F.itemName(L, it) }),
          tr("f_reorder"),
          owes ? tr("f_remind", { name: who(L, owes) }) : tr("f_udhaar"),
          tr("f_owe"),
          tr("f_profit"),
        ].filter((x): x is string => !!x),
      });
      return R.build();
    }
    case "limits": {
      const has = (xs: string[]) => hasCue(p.tokens, xs);
      const k: Key = has(["freez*", "frozen", "froze", "unfreeze", "account", "lien", "bank ne", "फ्रीज*", "फ़्रीज़*", "अनफ्रीज*", "अकाउंट", "बैंक ने", "गोठव*", "એકાઉન્ટ", "અકાઉન્ટ", "ફ્રીઝ*"]) && !has(["loan", "लोन", "લોન"])
        ? "limits_freeze"
        : has(["income tax", "tax", "gst", "itr", "टैक्स", "जीएसटी", "ટેક્સ", "टॅक्स"])
        ? "limits_tax"
        : has(["medicine", "dose", "doctor", "prescription", "dawai", "dawa", "goli", "दवा", "दवाई", "डॉक्टर", "औषध", "गोळी", "દવા", "ડોક્ટર"])
          ? "limits_medicine"
          : has(["lawyer", "legal", "court", "police", "vakil", "वकील", "कोर्ट", "पुलिस", "વકીલ", "पोलीस"])
            ? "limits_legal"
            : "limits_money";
      return R.say(k).ask(tr(k === "limits_freeze" ? "f_payments" : "f_sales_today"), tr("f_udhaar")).build();
    }
    case "why": {
      const w = opt.last?.why;
      if (!w) return R.say("why_none").ask(tr("f_sales_today"), tr("f_low")).build();
      R.say("why_intro");
      const a = R.card({ kind: "rows", rows: w.rows }).build();
      a.text = `${a.text} ${w.text}`;
      a.speak = `${a.speak} ${F.toSpeech(F.spokenLang(L), t(F.spokenLang(L), w.key as Key))}`;
      a.why = w;
      a.followups = opt.last?.followups.slice(0, 2) ?? [];
      return a;
    }
    case "briefing": {
      const all = K.decisions(s, L);
      const y = K.salesTotal(s, K.rangeOf(s, { cue: "yesterday" }));
      if (y.total > 0) R.say("brief_yday", { total: F.rupees(y.total) });
      R.facts.yesterday = y.total;
      const top = all.slice(0, 3);
      R.facts.count = top.length;
      if (!top.length) return R.say("brief_none").ask(tr("f_sales_today"), tr("f_reorder")).build();
      R.say("brief", { count: top.length });
      for (const d of top) R.aloudText((l) => decisionView(s, l, d).title);
      R.card({ kind: "decisions", items: top.map((d) => decisionView(s, L, d)) });
      R.how("why_brief", top.map((d) => ({ label: decisionView(s, L, d).title, value: F.rupees(d.stake), sub: tr("l_at_stake") })), []);
      return R.ask(tr("f_sales_yday"), tr("f_low"), tr("f_udhaar")).build();
    }

    /* ── sales ── */
    case "sales.total": {
      if (ent.expected) {
        const usual = K.usualDay(s, addDays(s.today, 1));
        if (!usual) return R.say("expect_none").ask(tr("f_sales_today"), tr("f_reorder")).build();
        R.facts.total = usual.total;
        const day = (l: FullLang) => F.dayName(l, addDays(s.today, 1));
        R.say("expect", (l) => ({ day: day(l), n: usual.n, amount: F.rupees(usual.total) }));
        R.how("why_expect", usual.days.map((d) => ({ label: F.dateText(L, d.date), value: F.rupees(d.total) })), salesSources(s, L, K.rangeOf(s, { cue: "last_week" })));
        return R.ask(tr("f_reorder"), tr("f_sales_today"), tr("f_compare")).build();
      }
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date);
      if (!K.covered(s, r)) {
        if (s.sample) R.say("sales_nodata", (l) => ({ range: F.rangeText(l, r) }));
        else R.say("sales_before", (l) => ({ range: F.rangeText(l, r), date: F.dateText(l, s.start) }));
        return R.ask(tr("f_sales_today")).build();
      }
      const a = K.salesTotal(s, r);
      Object.assign(R.facts, { total: a.total, upi: a.upi, cash: a.cash, credit: a.credit, bills: a.bills });
      if (a.total <= 0) {
        R.say("sales_none", (l) => ({ range: F.rangeText(l, r) }));
        if (r.to === s.today && !s.sample) R.say("sales_so_far");
        return R.ask(tr("f_close"), tr("f_payments"), tr("f_sales_yday")).build();
      }
      if (ent.part === "cash") {
        R.say(a.cash ? "cash_part" : "cash_none", (l) => ({ range: F.rangeText(l, r), cash: F.rupees(a.cash) }));
        // Sales alone can't tell what the box held before, or what was paid out of it.
        if (ent.box && s.closed[r.to] === undefined) R.say("cash_box_note");
        R.card(a.total > 0 && salesCard(s, L, a, r));
        return R.ask(tr("f_sales_today"), r.to === s.today && s.closed[s.today] === undefined && tr("f_close")).build();
      }
      if (ent.cashGoods) {
        R.say("cash_goods", (l) => ({ range: F.rangeText(l, r), cash: F.rupees(a.cash) }));
        R.card(salesCard(s, L, a, r));
        return R.ask(tr("f_top"), tr("f_close")).build();
      }
      // A day told as one figure says nothing about how many bills it was.
      const lump = !s.sample && Object.keys(s.closed).some((d) => d >= r.from && d <= r.to);
      if (ent.tally === "bills" || ent.tally === "people") {
        if (lump || !a.bills) R.say("bills_unknown", (l) => ({ range: F.rangeText(l, r), total: F.rupees(a.total) }));
        else R.say("bills_n", (l) => ({ range: F.rangeText(l, r), n: a.bills, avg: F.rupees(a.total / a.bills) }));
        if (ent.tally === "people") {
          const known = new Set(s.visits.filter((v) => v.date >= r.from && v.date <= r.to).map((v) => v.customerId)).size;
          R.say("people_note");
          if (known) R.say("people_known", { n: known });
        }
        R.card(salesCard(s, L, a, r));
        return R.ask(tr("f_sales_today"), tr("f_top"), ent.tally === "people" && tr("f_lapsed")).build();
      }
      R.say(lump || !a.bills ? "sales_lump" : "sales_total", (l) => ({ range: F.rangeText(l, r), total: F.rupees(a.total), bills: a.bills }));
      if (a.base) {
        R.facts.base = a.base.total;
        const k: Key = Math.abs(a.base.pct) < 0.03 ? "sales_same" : a.base.pct > 0 ? "sales_up" : "sales_down";
        R.say(k, (l) => ({ pct: F.percent(a.base!.pct), base: mid(l, baseLabel(l, a)) }));
      } else if (!s.sample && r.to === s.today && s.closed[s.today] === undefined) R.say("sales_so_far");
      // "Kitna kamaya?" means what is left, as much as what came in.
      const earned = hasCue(p.tokens, ["kama*", "earn*", "कमा*", "કમા*"]) ? K.profitOf(s, r).net : 0;
      if (earned > 0) R.say("profit_line", { profit: F.rupees(earned) });
      R.card(salesCard(s, L, a, r));
      R.how("why_sales", [
        { label: tr("l_upi"), value: F.rupees(a.upi) },
        { label: tr("l_cash"), value: F.rupees(a.cash) },
        { label: tr("l_credit"), value: F.rupees(a.credit) },
        ...(a.base ? [{ label: capital(L, baseLabel(L, a)), value: F.rupees(a.base.total) }] : []),
      ], salesSources(s, L, r));
      return R.ask(earned > 0 && tr("f_profit"), r.key === "today" && tr("f_top"), r.key !== "yesterday" && tr("f_sales_yday"), tr("f_compare"), tr("f_payments")).build();
    }
    case "sales.item": {
      if (!refs.length) return ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date);
      const ids = refs.flatMap((x) => x.ids);
      const xs = K.itemSales(s, r, ids).sort((a, b) => b.revenue - a.revenue);
      if (refs.length === 1 && xs.length === 1) {
        const x = xs[0];
        Object.assign(R.facts, { qty: x.qty, revenue: x.revenue });
        if (x.qty <= 0) R.say("sales_item_none", (l, sp) => ({ item: nm(l, sp, x.item), range: F.rangeText(l, r) }));
        else R.say("sales_item", (l, sp) => ({ item: nm(l, sp, x.item), qty: F.qty(l, x.item, x.qty), range: F.rangeText(l, r), amount: F.rupees(x.revenue) }));
        const rate = K.rateOf(s, x.item.id);
        if (rate > 0) R.say("sales_item_rate", (l) => ({ rate: F.qty(l, x.item, Math.max(1, rate)) }));
        const plan = K.planItem(s, x.item.id);
        if (plan?.known) {
          const w = stockWhy(s, L, plan);
          R.how("why_sales", w.rows, w.sources);
        }
        return R.ask(plan && tr("f_stock_item", { item: F.itemName(L, x.item) }), tr("f_price_item", { item: F.itemName(L, x.item) }), tr("f_top")).build();
      }
      const total = xs.reduce((a, x) => a + x.revenue, 0);
      R.facts.revenue = total;
      const sold = xs.filter((x) => x.qty > 0);
      if (!sold.length) R.say("sales_item_none", (l) => ({ item: itemList(l, false, s, ids), range: F.rangeText(l, r) }));
      else R.say("sales_top", (l, sp) => ({ range: F.rangeText(l, r), item: nm(l, sp, sold[0].item), amount: F.rupees(sold[0].revenue) }));
      R.card({ kind: "rows", title: capital(L, F.rangeText(L, r)), rows: xs.slice(0, 6).map((x) => ({ label: F.itemName(L, x.item), sub: F.qty(L, x.item, x.qty), value: F.rupees(x.revenue), ask: tr("f_stock_item", { item: F.itemName(L, x.item) }) })) });
      return R.ask(tr("f_top"), tr("f_low")).build();
    }
    case "sales.top": {
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date, ent.slow ? "this_month" : "today");
      const slow = !!ent.slow;
      const xs = K.topItems(s, r, 5, slow) as (K.ItemSales & { cover?: number })[];
      if (!xs.length) return R.say("sales_none", (l) => ({ range: F.rangeText(l, r) })).ask(tr("f_sales_yday"), tr("f_low")).build();
      const first = xs[0];
      if (slow) R.say("sales_slow", (l, sp) => ({ item: nm(l, sp, first.item), days: coverText(l, first.cover ?? 0) }));
      else {
        R.facts.revenue = first.revenue;
        R.say("sales_top", (l, sp) => ({ range: F.rangeText(l, r), item: nm(l, sp, first.item), amount: F.rupees(first.revenue) }));
      }
      R.card({
        kind: "rows",
        title: tr(slow ? "l_slow" : "l_top"),
        rows: xs.map((x) => ({
          label: F.itemName(L, x.item),
          sub: slow ? F.qty(L, x.item, s.stock[x.item.id] ?? 0) : F.qty(L, x.item, x.qty),
          value: slow ? tr("l_days", { n: coverText(L, x.cover ?? 0) }) : F.rupees(x.revenue),
          ask: tr("f_stock_item", { item: F.itemName(L, x.item) }),
        })),
      });
      R.how(slow ? "why_stock" : "why_sales", xs.map((x) => ({ label: F.itemName(L, x.item), value: F.qty(L, x.item, x.qty) })), salesSources(s, L, r));
      return R.ask(!slow && tr("f_slow"), tr("f_reorder"), tr("f_compare")).build();
    }
    case "sales.compare": {
      const cue = date?.cue;
      if (cue === "this_year" || cue === "last_year") {
        // Only days that were written can be compared.
        const last = K.rangeOf(s, { cue: "last_year" });
        if (!K.covered(s, last)) return R.say(s.sample ? "sales_nodata" : "sales_before", (l) => ({ range: F.rangeText(l, last), date: F.dateText(l, s.start) })).ask(tr("f_compare"), tr("f_sales_today")).build();
      }
      const r = K.rangeOf(s, cue === "last_month" || cue === "this_month" ? { cue: "this_month" } : cue === "today" || cue === "yesterday" ? { cue: "today" } : { cue: "this_week" });
      const against = cue === "yesterday" ? K.rangeOf(s, { cue: "yesterday" }) : undefined;
      const c = K.compareSales(s, r, against);
      Object.assign(R.facts, { a: c.a.total, b: Math.round(c.b.total) });
      const bLabel = (l: FullLang) => mid(l, against ? F.rangeText(l, against) : c.a.base ? baseLabel(l, c.a) : F.rangeText(l, c.b.range));
      if (c.b.total <= 0) return R.say("sales_total", (l) => ({ range: F.rangeText(l, r), total: F.rupees(c.a.total), bills: c.a.bills })).card(salesCard(s, L, c.a, r)).build();
      R.say(Math.abs(c.pct) < 0.02 ? "compare_same" : c.pct > 0 ? "compare_up" : "compare_down", (l) => ({ a: F.rangeText(l, r), b: bLabel(l), pct: F.percent(c.pct) }));
      const m = c.movers[0];
      if (m) R.say("compare_mover", (l, sp) => ({ item: nm(l, sp, m.item), diff: `${m.diff >= 0 ? "+" : "−"}${F.rupees(Math.abs(m.diff))}` }));
      R.card({
        kind: "rows",
        rows: [
          { label: capital(L, F.rangeText(L, r)), value: F.rupees(c.a.total) },
          { label: capital(L, bLabel(L)), value: F.rupees(c.b.total) },
          ...c.movers.map((x) => ({ label: F.itemName(L, x.item), value: `${x.diff >= 0 ? "+" : "−"}${F.rupees(Math.abs(x.diff))}`, tone: (x.diff >= 0 ? "good" : "warn") as Tone })),
        ],
      });
      R.how("why_sales", [{ label: capital(L, F.rangeText(L, r)), value: F.rupees(c.a.total) }, { label: capital(L, bLabel(L)), value: F.rupees(c.b.total) }], salesSources(s, L, r));
      return R.ask(tr("f_top"), tr("f_slow"), tr("f_low")).build();
    }
    case "sale.record": {
      const mode: PayMode = hasCue(p.tokens, UPI_WORDS) ? "upi" : hasCue(p.tokens, ["udhaar", "udhar", "credit", "उधार", "ઉધાર"]) ? "credit" : "cash";
      // "Maggi 30 ka bika", at ₹15 each: two of them.
      const whole = refs.length === 1 && refs[0].qty === undefined && ent.money ? ent.money / best(refs[0]).price : 1;
      const lines = refs.map((x) => ({ it: best(x), qty: x.qty ?? (Number.isInteger(whole) && whole <= 200 ? whole : 1) }));
      const worth = lines.reduce((a, x) => a + x.qty * x.it.price, 0);
      if (!lines.length && strays.length && ent.money === undefined) return chooseItem(strays[0].word, p.text);
      const amount = Math.round(ent.money ?? worth);
      if (!amount) {
        R.wait = { intent: "sale.record", need: "amount" };
        return R.say("sale_need").build();
      }
      R.facts.amount = amount;
      const loose = ent.money !== undefined ? strays : [];
      const what = (l: FullLang, sp: boolean) => (lines.length || loose.length ? F.join(l, [...lines.map((x) => `${F.qty(l, x.it, x.qty)} ${nm(l, sp, x.it)}`), ...loose.map((x) => strayText(l, s, x))]) : t(l, MODE_KEY[mode]));
      R.say("sale_confirm", (l, sp) => ({ what: what(l, sp), amount: F.rupees(amount), mode: t(l, MODE_KEY[mode]) }));
      R.card({ kind: "confirm", rows: [...lines.map((x) => ({ label: F.itemName(L, x.it), sub: F.qty(L, x.it, x.qty), value: F.rupees(x.qty * x.it.price) })), ...loose.map((x) => ({ label: strayName(L, s, x), sub: tr("l_not_in_list"), value: x.qty !== undefined ? `× ${x.qty}` : undefined })), { label: tr("l_total"), value: F.rupees(amount), sub: tr(MODE_KEY[mode]) }] });
      if (strays.length && !loose.length) leftOut("sale");
      const drafts: Draft[] = lines.length
        ? lines.map((x) => ({ kind: "sale", data: { itemId: x.it.id, qty: x.qty, amount: worth ? Math.round((amount * x.qty * x.it.price) / worth) : 0, mode } }))
        : [{ kind: "sale", data: { qty: 1, amount, mode } }];
      // "2 Crocin becha 60 mein" also says what one costs.
      pend({ drafts, items: ent.items, mode, note: !lines.length ? priced(loose, amount) : undefined });
      return R.build();
    }

    /* ── stock ── */
    case "stock.level": {
      if (!refs.length) return ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const ids = [...new Set(refs.flatMap((x) => x.ids))];
      if (ids.length > 1) {
        const plans = ids.map((id) => K.planItem(s, id)).filter((x): x is K.ItemPlan => !!x && x.known).sort((a, b) => a.plan.cover - b.plan.cover);
        if (!plans.length) return R.say("stock_uncounted", (l, sp) => ({ item: itemList(l, sp, s, ids), example: t(l, "f_example_count", { item: F.itemName(l, s.byId[ids[0]]) }) })).build();
        const low = plans[0];
        R.facts.qty = low.onShelf;
        R.say("stock_group", (l, sp) => ({ count: plans.length, item: nm(l, sp, low.item), qty: F.qty(l, low.item, low.onShelf) }));
        if (low.verdict === "short" || low.verdict === "out") stockVerdict(low);
        R.card({ kind: "rows", title: tr("l_on_shelf"), rows: plans.slice(0, 8).map((x) => ({ label: F.itemName(L, x.item), sub: x.rate > 0 ? `${tr("l_lasts")} ${tr("l_days", { n: coverText(L, x.plan.cover) })}` : undefined, value: F.qty(L, x.item, x.onShelf), tone: verdictTone(x), ask: tr("f_stock_item", { item: F.itemName(L, x.item) }) })) });
        return R.ask(tr("f_reorder"), tr("f_low")).build();
      }
      const it = s.byId[ids[0]];
      if (!it) return needItem();
      if (it.service) return R.say("stock_service", (l, sp) => ({ item: nm(l, sp, it) })).ask(tr("f_price_item", { item: F.itemName(L, it) }), tr("f_top")).build();
      const plan = K.planItem(s, it.id)!;
      if (!plan.known) {
        R.say("stock_uncounted", (l, sp) => ({ item: nm(l, sp, it), example: t(l, "f_example_count", { item: F.itemName(l, it) }) }));
        R.wait = { intent: "stock.count", need: "qty", items: [{ ids: [it.id], word: "", start: -1, end: -1, score: 1 }] };
        return R.build();
      }
      R.facts.qty = plan.onShelf;
      if (plan.verdict !== "out") {
        R.say("stock_level", (l, sp) => ({ item: nm(l, sp, it), qty: F.qty(l, it, plan.onShelf) }));
        if (plan.rate > 0 && plan.plan.cover < 90) R.say("stock_cover", { days: Math.max(1, Math.round(plan.plan.cover)) });
      }
      stockVerdict(plan);
      if (plan.planned > 0) R.say("stock_planned", (l) => ({ planned: F.qty(l, it, plan.planned) }));
      const info = s.stockInfo[it.id];
      if (info?.estimated && info.asOf) R.say("stock_est", (l) => ({ date: F.dateText(l, info.asOf!) }));
      R.card(stockCard(s, L, plan));
      const w = stockWhy(s, L, plan);
      R.how(s.sample ? "why_stock" : "why_count", w.rows, w.sources);
      return R.ask(tr("f_reorder"), tr("f_price_item", { item: F.itemName(L, it) }), tr("f_low")).build();
    }
    case "stock.low": {
      const low = K.lowStock(s);
      R.facts.count = low.length;
      if (!low.length) return R.say("stock_low_none").ask(tr("f_reorder"), tr("f_slow")).build();
      R.say("stock_low", (l, sp) => ({ count: low.length, item: nm(l, sp, low[0].item) }));
      if (low.length > 1) R.aloudText((l) => F.join(l, low.slice(1, 4).map((x) => F.itemSpoken(l, x.item))) + (l === "hi" ? "।" : "."));
      R.card({
        kind: "rows",
        title: tr("l_low"),
        rows: low.slice(0, 5).map((x) => ({
          label: F.itemName(L, x.item),
          sub: x.visit ? `${F.supplierName(L, x.visit.supplier)}, ${F.when(L, s, x.visit.date)}` : undefined,
          value: F.qty(L, x.item, x.onShelf),
          tone: verdictTone(x),
          ask: tr("f_stock_item", { item: F.itemName(L, x.item) }),
        })),
        more: low.length > 5 ? tr("l_more", { n: low.length - 5 }) : undefined,
      });
      R.how(s.sample ? "why_stock" : "why_count", low.slice(0, 5).map((x) => ({ label: F.itemName(L, x.item), value: `${F.qty(L, x.item, Math.max(x.rate, 0))} ${tr("l_per_day").toLowerCase()}`, sub: tr(`l_basis_${x.basis}` as Key) })), []);
      return R.ask(tr("f_reorder"), low[0] && tr("f_stock_item", { item: F.itemName(L, low[0].item) }), tr("f_slow")).build();
    }
    case "stock.reorder": {
      const tomorrow = date?.cue === "tomorrow" || hasCue(p.tokens, CUES.tomorrow);
      const named = ent.supplier ?? (refs.length ? s.byId[refs[0].ids[0]]?.supplier : undefined);
      const r = K.pickSupplier(s, named, tomorrow);
      if (!r) return R.say("stock_low_none").ask(tr("f_low")).build();
      const sup = r.visit.supplier;
      const w = (l: FullLang) => F.when(l, s, r.visit.date);
      if (!r.lines.length) return R.say("reorder_none", (l) => ({ supplier: F.supplierName(l, sup), when: w(l) })).ask(tr("f_low"), tr("f_reorder")).build();
      Object.assign(R.facts, { total: r.total, count: r.lines.length });
      // A helper's phone doesn't know what goods cost, and the list is the owner's to approve.
      const plain = opt.role === "helper";
      R.say(sup.kind === "kitchen" ? (plain ? "reorder_make_plain" : "reorder_make") : plain ? "reorder_plain" : "reorder", (l) => ({ supplier: F.supplierName(l, sup), when: w(l), count: r.lines.length, total: F.rupees(r.total) }));
      const short = r.lines.filter((x) => x.verdict === "short" || x.verdict === "out").length;
      if (short) R.say("reorder_short", { short });
      const card = reorderCard(s, L, r, plain);
      R.card(card);
      if (card.kind === "reorder" && !card.approved && !plain) pend({ drafts: [planDraft(r)], yes: tr("l_approve"), note: { supplier: sup.id, date: r.visit.date } });
      R.how(s.sample ? "why_stock" : "why_count", r.lines.slice(0, 5).map((x) => ({ label: F.itemName(L, x.item), value: F.qty(L, x.item, x.onShelf), sub: `${F.qty(L, x.item, x.rate)} ${tr("l_per_day").toLowerCase()}` })), []);
      const other = s.suppliers.map((x) => K.reorderFor(s, x.id)).filter((x): x is K.Reorder => !!x && x.lines.length > 0 && x.visit.supplier.id !== sup.id).sort((a, b) => a.visit.inDays - b.visit.inDays)[0];
      return R.ask(other && tr("f_reorder_from", { supplier: F.supplierName(L, other.visit.supplier) }), tr("f_low")).build();
    }
    case "stock.purchase": {
      const lines = refs.filter((x) => x.qty !== undefined).map((x) => ({ it: best(x), qty: x.qty! })).filter((x) => !x.it.service);
      if (!lines.length) {
        if (!refs.length && ent.unknownItem) return chooseItem(ent.unknownItem, p.text);
        if (!refs.length) {
          R.wait = { intent: "stock.purchase", need: "item" };
          return R.say("purchase_need").build();
        }
        const it = best(refs[0]);
        R.wait = { intent: "stock.purchase", need: "qty", items: [{ ...refs[0], ids: [it.id] }] };
        return R.say("qty_need", (l, sp) => ({ item: nm(l, sp, it) })).build();
      }
      // "20 Maggi aaye, 1450 udhaar": the goods and what they came to.
      const from = ent.supplier ?? (new Set(lines.map((x) => x.it.supplier)).size === 1 ? lines[0].it.supplier : undefined);
      const seller = s.suppliers.find((v) => v.id === from && v.kind !== "kitchen");
      const bill = ent.money && ent.money > 0 ? billOf(lines, ent.money, p.tokens) : undefined;
      const { paid, owed, some } = paidOf(bill?.total ?? 0, bill ? ent.bill : ent.bill && { way: ent.bill.way });
      const mine = opt.role !== "helper";
      if (bill && mine && !(seller && (paid || owed)) && (seller || s.suppliers.some((v) => v.kind !== "kitchen"))) {
        // The amount is never left out: whose bill it is, and whether it is paid, take one tap each.
        const goods = (l: FullLang, sp?: boolean) => F.join(l, lines.map((x) => `${F.qty(l, x.it, x.qty)} ${nm(l, !!sp, x.it)}`));
        const sum = (sp?: boolean) => (bill.rate && !sp ? `${F.rupees(bill.total)} (${lines[0].qty} × ${F.rupees(bill.rate)})` : F.rupees(bill.total));
        R.facts.amount = bill.total;
        if (seller) {
          const then = { then: p.text, supplier: seller.id };
          R.say("bill_ask", (l, sp) => ({ supplier: F.supplierName(l, seller), goods: goods(l, sp), amount: sum(sp) }));
          return R.card({ kind: "choose", options: [{ label: tr("l_on_credit"), way: "given", bill: { ...then, way: "given" } }, { label: tr("l_paid_off"), way: "paid", bill: { ...then, way: "paid" } }] }).build();
        }
        const likely = lines.map((x) => x.it.supplier);
        const sellers = s.suppliers.filter((v) => v.kind !== "kitchen").sort((x, y) => Number(likely.includes(y.id)) - Number(likely.includes(x.id)));
        R.say("bill_whose", (l, sp) => ({ goods: goods(l, sp), amount: sum(sp) }));
        return R.card({ kind: "choose", options: sellers.slice(0, 6).map((v) => ({ label: F.supplierName(L, v), bill: { then: p.text, supplier: v.id } })) }).build();
      }
      R.facts.qty = lines[0].qty;
      if (lines.length === 1) R.say("purchase_confirm", (l, sp) => ({ item: nm(l, sp, lines[0].it), qty: F.qty(l, lines[0].it, lines[0].qty), n: lines[0].qty }));
      else R.say("purchase_confirm_n", (l, sp) => ({ count: lines.length, items: itemList(l, sp, s, lines.map((x) => x.it.id), 6) }));
      const rows: Row[] = lines.map((x) => ({ label: F.itemName(L, x.it), value: `+${F.qty(L, x.it, x.qty)}`, sub: `${tr("l_stock_after")}: ${F.qty(L, x.it, (s.stock[x.it.id] ?? 0) + x.qty)}` }));
      const drafts: Draft[] = lines.map((x) => ({ kind: "purchase", data: { itemId: x.it.id, qty: x.qty } }));
      if (bill && seller && mine) {
        const amount = bill.total;
        R.facts.amount = amount;
        const rest = amount - (some ?? 0);
        R.say(paid ? "bill_paid" : some === undefined ? "bill_owed" : rest > 0 ? "bill_part" : "bill_over", (l) => ({ supplier: F.supplierName(l, seller), amount: F.rupees(amount), paid: F.rupees(some ?? 0), rest: F.rupees(rest) }));
        const due = paid || rest <= 0 ? undefined : ent.due;
        if (due) R.say("owe_due", (l) => ({ when: dayWords(l, s, due) }));
        const when = due && capital(L, dayWords(L, s, due));
        rows.push({ label: F.supplierName(L, seller), sub: some !== undefined ? tr("l_bill_from") : (when ?? tr(paid ? "l_paid_out" : "l_to_pay")), value: F.rupees(amount) });
        if (some !== undefined) rows.push({ label: tr("l_paid_out"), value: F.rupees(some) }, ...(rest > 0 ? [{ label: tr("l_left_to_pay"), sub: when, value: F.rupees(rest) }] : []));
        drafts.push({ kind: "owe", data: { supplierId: seller.id, amount, due, ...(paid ? { what: "cash" } : {}) } });
        if (paid || some !== undefined) drafts.push({ kind: "owe", data: { supplierId: seller.id, amount: -(some ?? amount) } });
        // The bill also tells what one costs now, so the profit stays right without anybody typing it.
        const { it } = lines[0];
        const each = bill.each;
        const known = it.costKnown || s.sample;
        if (each !== undefined && (!known || Math.abs(each - it.cost) >= 0.01 * it.cost)) {
          R.say(known ? "bill_each" : "bill_first", (l) => ({ unit: mid(l, F.unitName(l, it)), each: F.rupees(each), was: F.rupees(it.cost) }));
          if (each >= it.price) R.say("cost_over");
          rows.push({ label: tr("l_buy"), sub: F.unitName(L, it), value: known ? `${F.rupees(it.cost)} → ${F.rupees(each)}` : F.rupees(each), tone: each >= it.price * 0.97 ? "warn" : undefined });
          drafts.push({ kind: "price", data: { itemId: it.id, price: it.price, from: it.price, cost: each } });
        }
      } else if (bill && !mine) R.say("bill_owner", { amount: F.rupees(bill.total) });
      R.card({ kind: "confirm", rows });
      if (strays.length) leftOut("came");
      pend({ drafts, items: refs });
      return R.build();
    }
    case "stock.count": {
      const lines = refs.filter((x) => x.qty !== undefined).map((x) => ({ it: best(x), qty: x.qty! })).filter((x) => !x.it.service);
      if (!lines.length) return !refs.length && ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const x = lines[0];
      R.facts.qty = x.qty;
      const known = s.stockInfo[x.it.id]?.known;
      const had = s.stock[x.it.id] ?? 0;
      if (lines.length > 1) R.say("count_confirm_n", (l, sp) => ({ count: lines.length, items: F.join(l, lines.map((y) => `${nm(l, sp, y.it)} ${F.qty(l, y.it, y.qty)}`)) }));
      else R.say("count_confirm", (l, sp) => ({ item: nm(l, sp, x.it), qty: F.qty(l, x.it, x.qty) }));
      if (known && lines.length === 1 && Math.abs(had - x.qty) > 0.5) R.say(x.qty < had ? "count_less" : "count_more", (l) => ({ diff: F.qty(l, x.it, Math.abs(had - x.qty)) }));
      R.card({ kind: "confirm", rows: lines.map((y) => ({ label: F.itemName(L, y.it), value: F.qty(L, y.it, y.qty), sub: s.stockInfo[y.it.id]?.known ? `${tr("l_expected")}: ${F.qty(L, y.it, s.stock[y.it.id] ?? 0)}` : undefined })) });
      pend({ drafts: lines.map((y) => ({ kind: "count", data: { itemId: y.it.id, qty: y.qty, was: s.stock[y.it.id] ?? 0 } })), items: refs });
      return R.build();
    }
    case "stock.soldout": {
      if (!refs.length) return ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const its = refs.map((x) => best(x)).filter((x) => !x.service);
      if (!its.length) return R.say("stock_service", (l, sp) => ({ item: nm(l, sp, best(refs[0])) })).build();
      R.say("soldout_confirm", (l, sp) => ({ item: F.join(l, its.map((x) => nm(l, sp, x))) }));
      R.card({ kind: "confirm", rows: its.map((x) => ({ label: F.itemName(L, x), value: tr("l_soldout"), sub: s.stockInfo[x.id]?.known ? `${tr("l_expected")}: ${F.qty(L, x, s.stock[x.id] ?? 0)}` : undefined })) });
      pend({ drafts: its.map((x) => ({ kind: "soldout", data: { itemId: x.id, was: s.stock[x.id] ?? 0 } })), items: refs });
      return R.build();
    }
    case "stock.season": {
      const se = K.seasonPrep(s, ent.season, L);
      if (!se || !se.lines.length) return R.say("season_none").ask(tr("f_reorder"), tr("f_top")).build();
      R.facts.days = se.inDays;
      const top = se.lines[0].item;
      const nameIn = (l: FullLang) => K.seasonPrep(s, se.id, l)?.name ?? se.name;
      if (se.inDays <= 0) R.say("season_now", (l, sp) => ({ name: nameIn(l), item: nm(l, sp, top) }));
      else R.say("season", (l, sp) => ({ name: nameIn(l), days: se.inDays, item: nm(l, sp, top), count: Math.max(0, se.lines.length - 1) }));
      R.card({ kind: "rows", title: `${se.name}, ${F.dateText(L, se.peak)}`, rows: se.lines.map((x) => ({ label: F.itemName(L, x.item), sub: `${tr("l_on_shelf")}: ${F.qty(L, x.item, x.onShelf)}`, value: `+${F.qty(L, x.item, x.extra)}`, ask: tr("f_stock_item", { item: F.itemName(L, x.item) }) })) });
      R.how("why_season", se.lines.slice(0, 4).map((x) => ({ label: F.itemName(L, x.item), value: `${F.qty(L, x.item, K.rateOf(s, x.item.id))} ${tr("l_per_day").toLowerCase()}` })), []);
      return R.ask(tr("f_reorder"), tr("f_low")).build();
    }

    /* ── price ── */
    case "price.get": {
      if (!refs.length) return ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const ids = [...new Set(refs.flatMap((x) => x.ids))];
      const it = s.byId[ids[0]];
      if (ids.length > 1) {
        const its = ids.map((id) => s.byId[id]).filter(Boolean);
        R.facts.price = its[0].price;
        R.say("price", (l, sp) => ({ item: nm(l, sp, its[0]), price: F.rupees(its[0].price), unit: F.unitWord(l, its[0]) }));
        R.card({ kind: "rows", title: tr("src_prices"), rows: its.slice(0, 8).map((x) => ({ label: F.itemName(L, x), value: F.rupees(x.price), sub: F.unitName(L, x), ask: tr("f_price_item", { item: F.itemName(L, x) }) })) });
        return R.ask(tr("f_top"), tr("f_low")).build();
      }
      const margin = it.price > 0 ? (it.price - it.cost) / it.price : 0;
      Object.assign(R.facts, { price: it.price, cost: it.cost });
      const many = refs.length === 1 && refs[0].qty !== undefined && refs[0].qty > 0 && refs[0].qty !== 1 ? refs[0].qty : undefined;
      if (many) {
        R.facts.total = Math.round(many * it.price * 100) / 100;
        R.say("price_total", (l, sp) => ({ qty: F.qty(l, it, many), item: nm(l, sp, it), total: F.rupees(R.facts.total) }));
      }
      R.say(it.service ? "price_flat" : "price", (l, sp) => ({ item: nm(l, sp, it), price: F.rupees(it.price), unit: F.unitWord(l, it) }));
      // A helper's phone doesn't know what things are bought at.
      if (opt.role === "helper" || it.cost <= 0) return R.card({ kind: "rows", rows: [{ label: tr("l_price"), value: F.rupees(it.price), sub: F.unitName(L, it) }] }).ask(!it.service && tr("f_stock_item", { item: F.itemName(L, it) })).build();
      R.say(it.costKnown ? "price_margin_told" : "price_margin", { cost: F.rupees(it.cost), pct: F.percent(margin) });
      if (!s.sample && !it.costKnown && !it.service) R.say("cost_guess", (l, sp) => ({ item: nm(l, sp, it), n: Math.max(1, Math.round(it.cost)) }));
      R.card({ kind: "rows", rows: [{ label: tr("l_price"), value: F.rupees(it.price), sub: F.unitName(L, it) }, { label: tr("l_buy"), value: F.rupees(it.cost) }, { label: tr("l_margin"), value: `${F.rupees(it.price - it.cost)} (${F.percent(margin)})` }] });
      const bills = s.deliveries.filter((d) => d.lines.some((l) => l.itemId === it.id)).slice(-3).reverse();
      R.how("why_price", [{ label: tr("l_price"), value: F.rupees(it.price) }, { label: tr("l_buy"), value: F.rupees(it.cost) }], [{ label: tr("src_bills"), rows: bills.map((d) => ({ label: supplierOf(L, s, d.supplierId), sub: F.dateText(L, d.date), value: F.rupees(d.lines.find((l) => l.itemId === it.id)!.cost) })) }]);
      return R.ask(!it.service && tr("f_stock_item", { item: F.itemName(L, it) }), tr("f_top"), tr("f_low")).build();
    }
    case "price.set": {
      if (!refs.length) return ent.unknownItem ? chooseItem(ent.unknownItem, p.text) : needItem();
      const it = best(refs[0]);
      const one = ent.cost ? forOne(it, ent.cost, ent.per) : undefined;
      if (one) {
        const sells = ent.money ?? it.price;
        const m = sells > 0 ? (sells - one.cost) / sells : 0;
        Object.assign(R.facts, { cost: one.cost, price: sells });
        R.say("cost_confirm", (l, sp) => ({ item: nm(l, sp, it), cost: F.rupees(one.cost), price: F.rupees(sells) }));
        if (m <= 0) R.say("cost_over");
        R.card({
          kind: "confirm",
          rows: [
            { label: tr("l_buy"), value: F.rupees(one.cost), sub: one.pieces > 1 ? `${F.rupees(ent.cost!)} ÷ ${F.qty(L, it, one.pieces)}` : F.unitName(L, it) },
            { label: tr("l_price"), value: sells === it.price ? F.rupees(sells) : `${F.rupees(it.price)} → ${F.rupees(sells)}` },
            { label: tr("l_margin"), value: `${F.rupees(Math.round((sells - one.cost) * 100) / 100)} (${F.percent(m)})`, tone: m < 0.03 ? "warn" : undefined },
          ],
        });
        pend({ drafts: [{ kind: "price", data: { itemId: it.id, price: sells, from: it.price, cost: one.cost } }], items: [{ ...refs[0], ids: [it.id], qty: undefined }] });
        return R.build();
      }
      const to = ent.money;
      if (to === undefined || to <= 0) {
        R.wait = { intent: "price.set", need: "amount", items: [{ ...refs[0], ids: [it.id] }] };
        return R.say("price_need", (l, sp) => ({ item: nm(l, sp, it) })).build();
      }
      R.facts.price = to;
      R.say("price_confirm", (l, sp) => ({ item: nm(l, sp, it), from: F.rupees(it.price), to: F.rupees(to), unit: F.unitWord(l, it) }));
      const m = (to - it.cost) / to;
      R.card({ kind: "confirm", rows: [{ label: F.itemName(L, it), value: `${F.rupees(it.price)} → ${F.rupees(to)}`, sub: F.unitName(L, it) }, { label: tr("l_margin"), value: `${F.rupees(to - it.cost)} (${F.percent(m)})`, tone: m < 0.03 ? "warn" : undefined }] });
      pend({ drafts: [{ kind: "price", data: { itemId: it.id, price: to, from: it.price } }], items: [{ ...refs[0], ids: [it.id], qty: undefined }] });
      return R.build();
    }

    /* ── payments ── */
    case "pay.list": {
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date);
      const list = K.paymentsIn(s, r);
      const total = list.filter(K.counted).reduce((a, x) => a + x.amount, 0);
      Object.assign(R.facts, { total, count: list.length });
      if (!list.length) return R.say("pay_none", (l) => ({ range: F.rangeText(l, r) })).ask(tr("f_sales_yday"), tr("f_check")).build();
      if (ent.tally === "top") {
        const most = list.filter(K.counted).sort((x, y) => y.amount - x.amount).slice(0, 5);
        const name = (l: FullLang, x: (typeof most)[number]) => (x.newPayer ? mid(l, t(l, "new_number")) : x.payer);
        if (most.length) {
          R.facts.amount = most[0].amount;
          R.say("pay_top", (l) => ({ range: F.rangeText(l, r), amount: F.rupees(most[0].amount), name: name(l, most[0]), when: mid(l, F.moment(l, s, most[0].ts)) }));
          R.card({ kind: "rows", title: tr("l_payments"), rows: most.map((x) => ({ label: x.newPayer ? x.vpa : x.payer, sub: capital(L, F.moment(L, s, x.ts)), value: F.rupees(x.amount), ask: tr("f_check_amount", { amount: F.rupees(x.amount) }) })) });
          return R.ask(tr("f_payments"), tr("f_check"), tr("f_sales_today")).build();
        }
      }
      const checks = list.map((x) => K.checkPayment(s, x));
      const flagged = checks.filter((c) => c.verdict.level !== "normal" && !c.payment.checked);
      R.say("pay_list", (l) => ({ range: F.rangeText(l, r), count: list.length, total: F.rupees(total) }));
      if (flagged.length) R.say("pay_list_flag", { flagged: flagged.length });
      const rest = checks.filter((c) => !flagged.includes(c)).reverse();
      const show = [...flagged.slice(-3).reverse(), ...rest].slice(0, 6);
      R.card({
        kind: "rows",
        title: tr("l_payments"),
        rows: show.map((c) => ({ label: c.payment.newPayer ? c.payment.vpa : c.payment.payer, sub: capital(L, F.moment(L, s, c.payment.ts)), value: F.rupees(c.payment.amount), tone: c.verdict.level === "normal" ? undefined : c.verdict.level === "stop" ? "bad" : "warn", ask: tr("f_check_amount", { amount: F.rupees(c.payment.amount) }) })),
        more: list.length > show.length ? tr("l_more", { n: list.length - show.length }) : undefined,
      });
      R.how("why_payment", [{ label: tr("l_usual"), value: F.rupees(checks[0].usual) }, { label: tr("l_level_check"), value: String(flagged.length) }], salesSources(s, L, r).slice(1, 2));
      return R.ask(tr("f_check"), tr("f_sales_today"), tr("f_udhaar")).build();
    }
    case "pay.check": {
      const pay = K.findPayment(s, ent.money) ?? undefined;
      if (!pay) {
        if (ent.money === undefined) return R.say("pay_none", (l) => ({ range: F.rangeText(l, K.rangeOf(s, undefined)) })).build();
        R.facts.amount = ent.money;
        R.say("pay_notfound", { amount: F.rupees(ent.money) });
        return R.ask(tr("f_payments")).build();
      }
      const c = K.checkPayment(s, pay, ent.cashBack || undefined);
      Object.assign(R.facts, { amount: pay.amount, score: c.verdict.score });
      R.say(`pay_${c.verdict.level === "normal" ? "normal" : c.verdict.level}` as Key, (l) => ({ amount: F.rupees(pay.amount), when: F.moment(l, s, pay.ts) }));
      if (c.verdict.level !== "normal") {
        const hit = c.verdict.reasons.findIndex((x) => x.hit);
        if (hit >= 0) R.aloudText((l) => payReasons(l, c).filter((x) => x.hit).slice(0, 2).map((x) => x.text).join(", ") + (l === "hi" ? "।" : "."));
      }
      R.card(payCard(s, L, c));
      if (c.verdict.level !== "normal" && !pay.checked) pend({ drafts: [{ kind: "checked", data: { paymentId: pay.id, ok: true } }], yes: tr("l_checked") });
      R.how("why_payment", [{ label: tr("l_amount"), value: F.rupees(pay.amount) }, { label: tr("l_usual"), value: F.rupees(c.usual) }], [{ label: tr("src_upi"), rows: s.payments.filter((x) => x.vpa === pay.vpa).slice(-5).reverse().map((x) => ({ label: x.vpa, sub: F.moment(L, s, x.ts), value: F.rupees(x.amount) })) }]);
      return R.ask(tr("f_payments"), tr("f_sales_today")).build();
    }

    /* ── customers ── */
    case "cust.lapsed": {
      const xs = K.lapsedCustomers(s);
      R.facts.count = xs.length;
      if (!xs.length) return R.say("lapsed_none").ask(tr("f_udhaar"), tr("f_brief")).build();
      const v = xs[0];
      R.say("lapsed", (l) => ({ count: xs.length, name: who(l, v.c), gap: Math.round(v.usualGap), days: v.lastAgo }));
      R.card({ kind: "rows", title: tr("l_lapsed"), rows: xs.slice(0, 5).map((x) => ({ label: who(L, x.c), sub: `${tr("l_last_came")} ${F.ago(L, x.lastAgo)}, ${tr("l_usual").toLowerCase()} ${tr("l_days", { n: Math.round(x.usualGap) })}`, value: F.rupees(x.monthly), tone: x.status === "call" ? "warn" : undefined, ask: tr("f_cust", { name: who(L, x.c) }) })), more: xs.length > 5 ? tr("l_more", { n: xs.length - 5 }) : undefined });
      R.how("why_regular", xs.slice(0, 3).map((x) => ({ label: who(L, x.c), value: tr("l_days", { n: x.lastAgo }), sub: `${tr("l_gap")}: ${tr("l_days", { n: Math.round(x.usualGap) })}` })), [visitSource(v.c.id)]);
      return R.ask(tr("f_message", { name: who(L, v.c) }), tr("f_cust", { name: who(L, v.c) }), tr("f_udhaar")).build();
    }
    case "cust.top": {
      const xs = K.topCustomers(s, 5);
      if (!xs.length) return R.say("lapsed_none").build();
      R.facts.amount = xs[0].last30;
      R.say("cust_top", (l) => ({ name: who(l, xs[0].c), amount: F.rupees(xs[0].last30) }));
      R.card({ kind: "rows", title: tr("l_customers"), rows: xs.map((x) => ({ label: who(L, x.c), sub: `${tr("l_last_came")} ${F.ago(L, x.lastAgo)}`, value: F.rupees(x.last30), ask: tr("f_cust", { name: who(L, x.c) }) })) });
      R.how("why_regular", xs.slice(0, 3).map((x) => ({ label: who(L, x.c), value: F.rupees(x.last30) })), [visitSource(xs[0].c.id)]);
      return R.ask(tr("f_lapsed"), tr("f_udhaar")).build();
    }
    case "cust.info": {
      if (ent.customerOptions && ent.customerOptions.length > 1) return chooseCustomer(ent.customerOptions);
      if (!custId) return unknownCustomer((name) => tr("f_cust", { name }));
      const c = customer(s, custId);
      const v = K.customerView(s, custId);
      if (!c || !v) return R.say("cust_need").build();
      const owes = K.accountOf(s, custId)?.balance ?? 0;
      if (ent.tally === "bought") {
        const r = K.rangeOf(s, ent.date, "this_month");
        const came = s.visits.filter((x) => x.customerId === custId && x.date >= r.from && x.date <= r.to).sort((x, y) => (x.date < y.date ? 1 : -1));
        const sum = Math.round(came.reduce((x, y) => x + y.amount, 0));
        Object.assign(R.facts, { total: sum, visits: came.length });
        R.say(came.length ? "bought" : "bought_none", (l) => ({ range: F.rangeText(l, r), name: who(l, c), amount: F.rupees(sum), n: came.length }));
        if (!s.sample) R.say("bought_note");
        R.card(came.length > 0 && { kind: "rows", title: who(L, c), rows: came.slice(0, 5).map((x) => ({ label: F.dateText(L, x.date), value: F.rupees(x.amount) })), more: came.length > 5 ? tr("l_more", { n: came.length - 5 }) : undefined });
        return R.ask(tr("f_cust", { name: who(L, c) }), tr("f_udhaar_of", { name: who(L, c) }), tr("f_lapsed")).build();
      }
      if (!v.visits) R.say("cust_novisits", (l) => ({ name: who(l, c) }));
      else {
        Object.assign(R.facts, { avg: v.avgSpend, days: v.lastAgo });
        R.say("cust_info", (l) => ({ name: who(l, c), ago: F.ago(l, v.lastAgo), gap: Math.round(v.usualGap), avg: F.rupees(v.avgSpend) }));
        if (c.usual.length) R.say("cust_items", (l, sp) => ({ items: itemList(l, sp, s, c.usual) }));
        R.say(v.lapsed && v.status === "call" ? "cust_call" : v.lapsed || v.status === "remind" ? "cust_remind" : "cust_usual");
      }
      if (owes > 0) {
        R.facts.owes = owes;
        R.say("cust_owes", { amount: F.rupees(owes) });
      }
      R.card({
        kind: "rows",
        rows: [
          ...(v.visits ? [{ label: tr("l_last_came"), value: capital(L, F.ago(L, v.lastAgo)) }, { label: tr("l_gap"), value: tr("l_days", { n: Math.round(v.usualGap) }) }] : []),
          ...(c.usual.length ? [{ label: tr("l_usual"), value: itemList(L, false, s, c.usual) }] : []),
          { label: tr("l_owes"), value: F.rupees(owes), tone: owes > 0 ? ("warn" as Tone) : undefined },
        ],
      });
      R.how("why_regular", [{ label: tr("l_gap"), value: tr("l_days", { n: Math.round(v.usualGap) }) }, { label: tr("l_last_came"), value: F.ago(L, v.lastAgo) }], [visitSource(custId), khataSource(custId)]);
      return R.ask(owes > 0 ? tr("f_remind", { name: who(L, c) }) : v.lapsed && tr("f_message", { name: who(L, c) }), tr("f_udhaar"), tr("f_lapsed")).build();
    }

    /* ── udhaar ── */
    case "udhaar.get": {
      if (ent.customerOptions && ent.customerOptions.length > 1) return chooseCustomer(ent.customerOptions);
      if (!custId) return unknownCustomer((name) => tr("f_udhaar_of", { name }));
      const c = customer(s, custId)!;
      const a = K.accountOf(s, custId);
      const name = who(L, c);
      R.facts.balance = a?.balance ?? 0;
      /* "Gupta ji ne kitna diya?" */
      if (ent.paidBack) {
        const r = ent.date ? K.rangeOf(s, ent.date) : undefined;
        const paid = (a?.log ?? []).filter((e) => e.amount < 0 && (!r || (e.date >= r.from && e.date <= r.to)));
        const sum = paid.reduce((x, e) => x - e.amount, 0);
        R.facts.paid = sum;
        const when = (l: FullLang) => (r ? F.rangeText(l, r) : mid(l, t(l, "paid_so_far")));
        if (ent.tally === "last" && paid.length) R.say("paid_last", (l) => ({ name: who(l, c), amount: F.rupees(-paid[0].amount), date: F.dateText(l, paid[0].date), ago: F.ago(l, diffDays(s.today, paid[0].date)) }));
        else R.say(paid.length ? "paid_sum" : "paid_zero", (l) => ({ name: who(l, c), amount: F.rupees(sum), when: when(l) }));
        if (paid.length > 1 && ent.tally !== "last") R.say("udhaar_lastpaid", (l) => ({ amount: F.rupees(-paid[0].amount), date: F.dateText(l, paid[0].date) }));
        if (a && a.balance > 0) R.say("paid_still", { amount: F.rupees(a.balance) });
        R.card(paid.length > 0 && { kind: "rows", title: name, rows: paid.slice(0, 5).map((e) => ({ label: F.dateText(L, e.date), value: F.rupees(-e.amount), tone: "good" as Tone })), more: paid.length > 5 ? tr("l_more", { n: paid.length - 5 }) : undefined });
        R.how("why_udhaar", [], [khataSource(custId)]);
        return R.ask(tr("f_udhaar_of", { name }), a && a.balance > 0 && tr("f_remind", { name })).build();
      }
      if (!a || a.balance <= 0) {
        if (a && a.balance < 0) R.say("udhaar_adv", (l) => ({ name: who(l, c), amount: F.rupees(-a.balance) }));
        else R.say("udhaar_none", (l) => ({ name: who(l, c) }));
        if (a?.lastPaid) R.say("udhaar_lastpaid", (l) => ({ amount: F.rupees(a.lastPaid!.amount), date: F.dateText(l, a.lastPaid!.date) }));
        R.how("why_udhaar", [], [khataSource(custId)]);
        return R.ask(tr("f_cust", { name }), tr("f_udhaar")).build();
      }
      R.say("udhaar_get", (l) => ({ name: who(l, c), amount: F.rupees(a.balance) }));
      // "Gupta ji ka 500 baaki hai", and the khata says 770: the gap is offered, nothing is written twice.
      const gap = ent.owes === undefined ? 0 : ent.owes - a.balance;
      if (gap) R.say("owes_gap", { told: F.rupees(ent.owes!), gap: F.rupees(Math.abs(gap)) }).ask(tr(gap > 0 ? "f_add_udhaar" : "f_paid", { name, amount: F.rupees(Math.abs(gap)) }));
      if (a.oldest && a.ageDays > 0 && !gap) R.say("udhaar_since", (l) => ({ date: F.dateText(l, a.oldest!), days: a.ageDays }));
      R.card({
        kind: "rows",
        title: name,
        rows: a.log.slice(0, 5).map((e) => ({ label: F.dateText(L, e.date), sub: e.items?.length ? itemList(L, false, s, e.items) : e.what, value: e.amount > 0 ? F.rupees(e.amount) : `−${F.rupees(-e.amount)}`, tone: e.amount > 0 ? undefined : "good" })),
        more: a.log.length > 5 ? tr("l_more", { n: a.log.length - 5 }) : undefined,
      });
      R.how("why_udhaar", [{ label: tr("l_given"), value: F.rupees(a.given) }, { label: tr("l_paid"), value: F.rupees(a.given - a.balance) }, { label: tr("l_owes"), value: F.rupees(a.balance) }], [khataSource(custId)]);
      return R.ask(tr("f_remind", { name }), tr("f_paid", { name, amount: F.rupees(a.balance) }), a.lastPaid ? tr("f_paid_ask", { name }) : tr("f_udhaar")).build();
    }
    case "udhaar.list": {
      if (ent.part === "lent" || ent.part === "back") {
        const r = K.rangeOf(s, ent.date);
        const back = ent.part === "back";
        const by = new Map<string, number>();
        for (const e of s.credit) if (e.date >= r.from && e.date <= r.to && (back ? e.amount < 0 : e.amount > 0)) by.set(e.customerId, (by.get(e.customerId) ?? 0) + Math.abs(e.amount));
        const sum = [...by.values()].reduce((x, y) => x + y, 0);
        Object.assign(R.facts, { total: sum, count: by.size });
        R.say(by.size ? (back ? "repaid_sum" : "lent_sum") : back ? "repaid_none" : "lent_none", (l) => ({ range: F.rangeText(l, r), amount: F.rupees(sum), n: by.size }));
        const rows = [...by].sort((x, y) => y[1] - x[1]).flatMap(([id, n]) => {
          const c = customer(s, id);
          return c ? [{ label: who(L, c), value: F.rupees(n), ask: tr("f_udhaar_of", { name: who(L, c) }) }] : [];
        });
        R.card(rows.length > 0 && { kind: "rows", title: tr("l_udhaar"), rows: rows.slice(0, 6), more: rows.length > 6 ? tr("l_more", { n: rows.length - 6 }) : undefined });
        return R.ask(tr("f_udhaar"), tr("f_sales_today")).build();
      }
      const xs = K.owing(s);
      const total = xs.reduce((a, x) => a + x.balance, 0);
      Object.assign(R.facts, { total, count: xs.length });
      if (!xs.length) return R.say("udhaar_list_none").ask(tr("f_lapsed"), tr("f_sales_today")).build();
      const old = [...xs].sort((a, b) => b.ageDays - a.ageDays)[0];
      const plain = opt.role === "helper";
      R.say(plain ? "udhaar_list_plain" : "udhaar_list", { count: xs.length, total: F.rupees(total) });
      R.say("udhaar_list_oldest", (l) => ({ name: who(l, old), days: old.ageDays }));
      R.card({
        kind: "rows",
        title: tr("l_udhaar"),
        rows: xs.slice(0, 6).map((x) => ({ label: who(L, x), sub: tr("l_days", { n: x.ageDays }), value: F.rupees(x.balance), tone: x.ageDays > 30 ? "warn" : undefined, ask: tr("f_udhaar_of", { name: who(L, x) }) })),
        more: xs.length > 6 ? tr("l_more", { n: xs.length - 6 }) : undefined,
      });
      if (plain) return R.build();
      const age = (lo: number, hi: number) => xs.reduce((a, x) => a + x.open.filter((o) => diffDays(s.today, o.date) >= lo && diffDays(s.today, o.date) <= hi).reduce((b, o) => b + o.amount, 0), 0);
      R.how("why_udhaar", [{ label: tr("l_age_a"), value: F.rupees(age(0, 30)) }, { label: tr("l_age_b"), value: F.rupees(age(31, 60)) }, { label: tr("l_age_c"), value: F.rupees(age(61, 9999)) }], [khataSource(old.id)]);
      return R.ask(tr("f_remind", { name: who(L, old) }), tr("f_cust", { name: who(L, xs[0]) }), tr("f_lapsed")).build();
    }
    case "udhaar.add":
    case "udhaar.pay": {
      const paying = p.intent === "udhaar.pay";
      if (ent.customerOptions && ent.customerOptions.length > 1) return chooseCustomer(ent.customerOptions);
      // Close to a known name but not the same: ask, because udhaar on the wrong person costs a friendship.
      if (ent.customer && ent.maybeNew && !ent.customerOptions) {
        const known = customer(s, ent.customer.id)!;
        const said = { then: p.text, wait: ctx.await };
        R.say("cust_which", (l) => ({ options: F.join(l, [who(l, known), t(l, "cust_new", { name: ent.maybeNew })], "or") }));
        R.card({ kind: "choose", options: [{ label: who(L, known), is: { id: known.id, ...said } }, { label: tr("cust_new", { name: ent.maybeNew }), is: { name: ent.maybeNew, ...said } }] });
        return R.build();
      }
      const c = custId ? customer(s, custId) : undefined;
      // "2 Maggi, 1 dudh" came to ₹58, and "Sharma ji ke khate mein" puts just that down.
      const billed = !paying && ent.money === undefined && !refs.length && !ctx.await && !!ctx.lastTotal;
      const goods = billed ? (ctx.lastBill ?? []) : refs;
      const items = goods.map((x) => ({ it: best(x), qty: x.qty ?? 1 }));
      if (!c && !ent.newName) {
        R.wait = { intent: p.intent, need: "customer", items: ent.items };
        if (ent.money !== undefined) R.wait.then = String(ent.money);
        if (ent.unnamed && ent.money !== undefined) {
          // Who gave it, or was it a sale? Those who owe are one tap away.
          const amount = F.rupees(ent.money);
          const upi = hasCue(p.tokens, UPI_WORDS);
          R.say("money_from", { amount });
          const owing = [...K.owing(s)].sort((x, y) => Number(y.balance === ent.money) - Number(x.balance === ent.money)).slice(0, 3);
          const options: Choice[] = owing.map((x) => ({ label: who(L, x), say: tr("f_paid", { name: who(L, x), amount }) }));
          return R.card({ kind: "choose", options: [...options, { label: tr("l_a_sale"), say: tr(upi ? "f_sale_upi" : "f_sale_cash", { amount }), also: SALE_WORDS }] }).build();
        }
        R.say("cust_need");
        const recent = K.owing(s).slice(0, 4);
        R.card(recent.length > 0 && { kind: "choose", options: recent.map((x) => ({ label: who(L, x), say: ent.money !== undefined ? tr(paying ? "f_paid" : "f_add_udhaar", { name: who(L, x), amount: F.rupees(ent.money) }) : who(L, x) })) });
        return R.build();
      }
      const name = (l: FullLang) => (c ? who(l, c) : ent.newName!);
      const bal = c ? (K.accountOf(s, c.id)?.balance ?? 0) : 0;
      const loose = paying ? [] : strays;
      let amount = billed ? ctx.lastTotal : ent.money;
      // "2 Maggi aur 1 Crocin": what Crocin costs isn't known here, so the listed goods alone would be too little.
      if (amount === undefined && !paying && items.length && !loose.length) amount = Math.round(items.reduce((a, x) => a + x.qty * x.it.price, 0));
      const part = paying ? undefined : ent.partly;
      const bill = part && (part.total ?? amount);
      if (part && bill !== undefined && part.total === undefined) amount = bill - part.paid;
      if (part && bill !== undefined && bill <= part.paid) return R.say("partly_all", { total: F.rupees(bill), paid: F.rupees(part.paid) }).ask(tr("f_udhaar")).build();
      if (amount === undefined && paying && hasCue(p.tokens, FULL)) amount = bal;
      if (amount === undefined && ctx.await?.then && !Number.isNaN(Number(ctx.await.then)) && ctx.await.need === "customer") amount = Number(ctx.await.then);
      if (amount === undefined || amount <= 0) {
        if (paying && c && bal <= 0) return R.say("udhaar_none", (l) => ({ name: name(l) })).ask(tr("f_udhaar")).build();
        R.wait = { intent: p.intent, need: "amount", customer: c?.id, newName: ent.newName, items: ent.items, ent: loose.length ? { strays: loose } : undefined };
        const usual = loose.map((x) => (s.pack.items.find((i) => i.id === x.id)?.price ?? 0) * x.qty!);
        const sum = Math.round(usual.reduce((a, v) => a + v, 0) + items.reduce((a, x) => a + x.qty * x.it.price, 0));
        if (loose.length && usual.every((v) => v > 0)) R.card({ kind: "choose", options: [{ label: tr("l_usual_price", { price: F.rupees(sum) }), say: F.rupees(sum) }] });
        if (loose.length) return R.say("goods_need_amount", (l, sp) => ({ goods: F.join(l, [...items.map((x) => `${F.qty(l, x.it, x.qty)} ${nm(l, sp, x.it)}`), goodsSaid(l)]) })).build();
        return R.say("udhaar_need_amount", (l) => ({ name: name(l) })).build();
      }
      amount = Math.round(amount * 100) / 100;
      R.facts.amount = amount;
      if (ent.wayUnsure) {
        const said = { name: name(L), amount: F.rupees(amount) };
        R.say("udhaar_which", (l) => ({ name: name(l), amount: F.rupees(amount!) }));
        const options: Choice[] = [{ label: tr("f_add_udhaar", said), say: tr("f_add_udhaar", said) }, { label: tr("f_paid", said), say: tr("f_paid", said) }];
        // "Crocin 650", "Red Bull 125": nobody by that name, so it may well be a thing.
        if (!c && ent.newName && opt.role !== "helper" && !HONORIFICS.has(normalize(ent.newName).split(" ").pop()!)) {
          const tablet = s.pack.id === "medical" && STRENGTHS.has(amount);
          const text = tablet ? tr("f_new_item", { item: `${ent.newName} ${amount}` }) : tr("f_new_item_at", { item: ent.newName, price: F.rupees(amount) });
          options.push({ label: text, say: text, plus: true });
        }
        R.card({ kind: "choose", options });
        return R.build();
      }
      if (paying) {
        if (bal <= 0) {
          // Nothing is due, so this is money left with the shop for next time.
          const id = c?.id ?? `c-${slug(ent.newName!)}-${s.customers.length}`;
          R.say("udhaar_adv_confirm", (l) => ({ name: name(l), amount: F.rupees(amount!) }));
          R.card({ kind: "confirm", rows: [{ label: name(L), sub: tr("l_advance"), value: F.rupees(amount) }, ...(bal < 0 ? [{ label: tr("l_balance_after"), value: balance(L, bal - amount), tone: "good" as Tone }] : [])] });
          pend({ drafts: [...(c ? [] : [{ kind: "customer", data: { customerId: id, name: ent.newName!, deva: /[\u0900-\u097f]/.test(ent.newName!) ? ent.newName : undefined } } as Draft]), { kind: "credit", data: { customerId: id, amount: -amount } }], customer: id, newName: c ? undefined : ent.newName });
          return R.build();
        }
        const over = amount > bal + 0.5;
        if (over) amount = bal;
        R.say(over ? "udhaar_over" : "udhaar_pay_confirm", (l) => ({ name: name(l), amount: F.rupees(amount!), balance: F.rupees(bal) }));
        if (!over && Math.abs(amount - bal) < 0.5) R.say("udhaar_pay_full");
        R.card({ kind: "confirm", rows: [{ label: name(L), sub: tr("l_paid"), value: F.rupees(amount) }, { label: tr("l_balance_after"), value: F.rupees(bal - amount), tone: "good" }] });
        // They kept their word, so the reminder goes too.
        const word = K.openNotes(s).find((n) => n.kind === "promise" && n.customerId === c!.id && (!n.amount || amount! >= n.amount - 0.5 || amount! >= bal - 0.5));
        pend({ drafts: [...(word ? [{ kind: "noted", data: { id: word.id, status: "done" } } as Draft] : []), { kind: "credit", data: { customerId: c!.id, amount: -amount } }], customer: c!.id });
        return R.build();
      }
      R.say("udhaar_add_confirm", (l) => ({ name: name(l), amount: F.rupees(amount!) }));
      if (part && bill !== undefined) R.say("partly", { total: F.rupees(bill), paid: F.rupees(part.paid) });
      if (items.length || loose.length) R.say("udhaar_add_items", (l, sp) => ({ items: F.join(l, [...items.map((x) => `${x.qty !== 1 ? F.qty(l, x.it, x.qty) + " " : ""}${nm(l, sp, x.it)}`), ...loose.map((x) => strayText(l, s, x))]) }));
      if (!c) R.say("udhaar_add_new", (l) => ({ name: name(l) }));
      R.card({ kind: "confirm", rows: [{ label: name(L), sub: tr("l_credit"), value: F.rupees(amount) }, ...items.map((x) => ({ label: F.itemName(L, x.it), value: F.qty(L, x.it, x.qty) })), ...loose.map((x) => ({ label: strayName(L, s, x), value: `× ${x.qty}` })), { label: tr("l_balance_after"), value: balance(L, bal + amount), tone: (bal + amount > 0 ? "warn" : "good") as Tone }] });
      const id = c?.id ?? `c-${slug(ent.newName!)}-${s.customers.length}`;
      const drafts: Draft[] = [];
      if (!c) drafts.push({ kind: "customer", data: { customerId: id, name: ent.newName!, deva: /[\u0900-\u097f]/.test(ent.newName!) ? ent.newName : undefined } });
      drafts.push({ kind: "credit", data: { customerId: id, amount, items: items.length ? items.map((x) => x.it.id) : undefined, ...(part && bill !== undefined && !items.length ? { what: tr("partly", { total: F.rupees(bill), paid: F.rupees(part.paid) }).replace(/[.।]$/, "") } : loose.length ? { what: F.join(L, [...items.map((x) => `${F.qty(L, x.it, x.qty)} ${F.itemName(L, x.it)}`), goodsSaid(L)]) } : {}) } });
      pend({ drafts, customer: id, newName: c ? undefined : ent.newName, items: goods, note: !items.length ? priced(loose, amount) : undefined });
      return R.build();
    }
    case "udhaar.remind": {
      if (ent.customerOptions && ent.customerOptions.length > 1) return chooseCustomer(ent.customerOptions);
      const id = custId ?? (ent.tone && ctx.lastIntent === "udhaar.remind" ? ctx.lastCustomer : undefined);
      if (!id) {
        if (ent.newName && !ent.everyone) return unknownCustomer((name) => tr("f_remind", { name }));
        const all = [...K.owing(s)].sort((a, b) => b.ageDays - a.ageDays);
        const xs = all.slice(0, ent.everyone ? 6 : 4);
        if (!xs.length) return R.say("udhaar_list_none").ask(tr("f_lapsed")).build();
        R.wait = { intent: "udhaar.remind", need: "customer" };
        if (ent.everyone) R.say("remind_all", { n: all.length, total: F.rupees(all.reduce((a, x) => a + x.balance, 0)) });
        return (ent.everyone ? R : R.say("cust_need")).card({ kind: "choose", options: xs.map((x) => ({ label: `${who(L, x)}, ${F.rupees(x.balance)}`, say: tr("f_remind", { name: who(L, x) }) })) }).build();
      }
      const c = customer(s, id)!;
      const a = K.accountOf(s, id);
      const name = who(L, c);
      if (!a || a.balance <= 0) {
        const v = K.customerView(s, id);
        if (v?.lapsed || hasCue(p.tokens, ["message", "msg", "मैसेज", "मेसेज", "મેસેજ", "संदेश"])) {
          R.say("winback_intro", (l) => ({ name: who(l, c) }));
          R.card({ kind: "draft", to: name, body: tr("winback_msg", { name, shop: s.name }) });
          return R.ask(tr("f_cust", { name }), tr("f_lapsed")).build();
        }
        return R.say("udhaar_none", (l) => ({ name: who(l, c) })).ask(tr("f_udhaar"), tr("f_cust", { name })).build();
      }
      const tone = ent.tone ?? "polite";
      R.facts.balance = a.balance;
      const word = K.promiseOf(s, id);
      if (word) R.say("note_wait", (l) => ({ name: who(l, c), when: dayWords(l, s, word.on!) }));
      R.say("remind_intro", (l) => ({ name: who(l, c), tone: t(l, tone === "firm" ? "tone_firm" : "tone_polite").toLowerCase() }));
      R.card({ kind: "draft", to: name, body: tr(tone === "firm" ? "remind_firm" : "remind_polite", { name, shop: s.name, amount: F.rupees(a.balance), date: F.dateText(L, a.oldest!) }) });
      R.how("why_udhaar", [{ label: tr("l_owes"), value: F.rupees(a.balance) }, { label: tr("l_oldest"), value: F.dateText(L, a.oldest!) }], [khataSource(id)]);
      return R.ask(tone === "polite" && tr("f_firm"), tr("f_paid", { name, amount: F.rupees(a.balance) }), tr("f_udhaar")).build();
    }

    /* ── orders ── */
    case "order.read": {
      const extra = [...strays.map((x) => ({ qty: x.qty!, word: strayName(L, s, x) })), ...unknownLines(p.text, idx).filter((x) => !strays.some((y) => y.word.toLowerCase().includes(x.word.toLowerCase())))];
      if (!refs.length && !extra.length) return R.say("order_none").ask(tr("f_help")).build();
      const o = K.readOrderLines(s, refs.map((x) => ({ ...x, ids: x.ids })));
      Object.assign(R.facts, { total: o.total, count: o.lines.length });
      R.say("order", { count: o.lines.length, total: F.rupees(o.total) });
      const short = o.lines.filter((x) => x.short).length;
      if (short) R.say("order_short", { short });
      if (extra.length) R.say("order_unknown", { count: extra.length, items: extra.map((x) => x.word).join(", ") });
      const vague = o.lines.map((x, i) => ({ x, ref: refs[i] })).find((y) => y.x.options && y.x.options.length > 1);
      if (vague) R.say("order_options", (l, sp) => ({ word: vague.ref.word, item: nm(l, sp, vague.x.item), options: F.join(l, vague.x.options!.filter((o2) => o2.id !== vague.x.item.id).slice(0, 3).map((o2) => nm(l, sp, o2))) }));
      R.card({
        kind: "packing",
        lines: [
          ...o.lines.map((x) => ({
            name: F.itemName(L, x.item),
            qty: F.qty(L, x.item, x.qty),
            amount: F.rupees(x.amount),
            tone: (x.short ? "warn" : undefined) as Tone | undefined,
            note: x.short ? `${tr("l_on_shelf")}: ${F.qty(L, x.item, x.onShelf)}${x.alt ? `, ${F.itemName(L, x.alt)}?` : ""}` : undefined,
          })),
          ...extra.map((x) => ({ name: x.word, qty: String(x.qty), amount: "–", tone: "bad" as Tone, note: tr("l_not_in_list") })),
        ],
        total: F.rupees(o.total),
      });
      R.how("why_order", o.lines.slice(0, 6).map((x) => ({ label: F.itemName(L, x.item), value: F.rupees(x.item.price), sub: F.unitName(L, x.item) })), []);
      const c = custId ? customer(s, custId) : undefined;
      if (extra.length && opt.role !== "helper") R.ask(tr("f_new_item", { item: extra[0].word }));
      return R.ask(c && tr("f_order_udhaar", { name: who(L, c), amount: F.rupees(o.total) }), tr("f_low"), tr("f_sales_today")).build();
    }

    /* ── closing the day ── */
    case "day.close": {
      if (ent.takings && ent.money !== undefined) {
        // What the day took includes UPI and udhaar; the rest was cash.
        const range = K.rangeOf(s, ent.date);
        const day = K.salesTotal(s, range);
        const other = day.upi + day.credit;
        const amount = Math.round(ent.money);
        if (other > amount) {
          R.wait = { intent: "day.close", need: "amount" };
          return R.say("takings_less", { amount: F.rupees(amount), other: F.rupees(other) }).say("close_need").build();
        }
        R.facts.amount = amount;
        R.say("takings_confirm", (l) => ({ day: F.dayOnly(l, range), amount: F.rupees(amount) }));
        R.card({
          kind: "confirm",
          rows: [
            { label: tr("l_total"), value: F.rupees(amount) },
            ...(day.upi ? [{ label: tr("l_upi"), value: F.rupees(day.upi) }] : []),
            ...(day.credit ? [{ label: tr("l_udhaar"), value: F.rupees(day.credit) }] : []),
            ...(other ? [{ label: tr("l_cash"), value: F.rupees(amount - other) }] : []),
            ...(day.total && Math.round(day.total) !== amount ? [{ label: tr("l_so_far"), value: F.rupees(day.total) }] : []),
          ],
        });
        pend({ drafts: [{ kind: "close", data: { cash: amount - other }, ...(range.from === s.today ? {} : { day: range.from }) }] });
        return R.build();
      }
      const cash = ent.money;
      const out = (ent.soldout ?? []).map((i) => best(ent.items[i])).filter((x) => !x.service);
      const asked = (ent.asked ?? []).map((i) => best(ent.items[i]));
      const word = ent.unknownItem;
      if (ent.wanted && (asked.length || word)) {
        // It changes no money, so it is written at once. Asked for often enough, it is worth keeping.
        const drafts: Draft[] = [...asked.map((x): Draft => ({ kind: "asked", data: { word: F.itemName("en", x), itemId: x.id } })), ...(word ? [{ kind: "asked", data: { word } } as Draft] : [])];
        R.say("asked_done", (l, sp) => ({ item: F.join(l, [...asked.map((x) => nm(l, sp, x)), ...(word ? [word] : [])]) }));
        const times = 1 + (K.askedFor(s).find((x) => (asked[0] ? x.itemId === asked[0].id : x.word.toLowerCase() === word?.toLowerCase()))?.times ?? 0);
        if (times > 1) R.say("asked_times", { n: times });
        if (word && opt.role !== "helper") R.ask(tr("f_new_item", { item: word }));
        else if (asked[0]) R.ask(tr("f_stock_item", { item: F.itemName(L, asked[0]) }));
        pend({ drafts, items: ent.items, auto: true });
        return R.build();
      }
      if (cash === undefined && !out.length && !asked.length) {
        R.wait = { intent: "day.close", need: "amount" };
        return R.say("close_need").build();
      }
      if (cash !== undefined) R.say("close_confirm", { cash: F.rupees(cash) });
      else R.say("close_confirm_items");
      R.facts.cash = cash ?? 0;
      const t0 = K.salesTotal(s, K.rangeOf(s, undefined));
      R.card({
        kind: "confirm",
        rows: [
          ...(cash !== undefined ? [{ label: tr("l_cash"), value: F.rupees(cash) }, { label: tr("l_upi"), value: F.rupees(t0.upi) }] : []),
          ...(out.length ? [{ label: tr("l_soldout"), value: out.map((x) => F.itemName(L, x)).join(", ") }] : []),
          ...(asked.length || word ? [{ label: tr("l_asked"), value: [...asked.map((x) => F.itemName(L, x)), ...(word ? [word] : [])].join(", ") }] : []),
        ],
      });
      if (out.length) R.aloudText((l) => `${t(l, "l_soldout")}: ${F.join(l, out.map((x) => F.itemSpoken(l, x)))}${l === "hi" ? "।" : "."}`);
      const drafts: Draft[] = [];
      if (cash !== undefined) drafts.push({ kind: "close", data: { cash } });
      for (const x of out) drafts.push({ kind: "soldout", data: { itemId: x.id, was: s.stock[x.id] ?? 0 } });
      for (const x of asked) drafts.push({ kind: "asked", data: { word: F.itemName("en", x), itemId: x.id } });
      if (word) drafts.push({ kind: "asked", data: { word } });
      pend({ drafts, items: ent.items });
      return R.build();
    }
    case "undo.last": {
      const es = opt.lastEntries?.length ? opt.lastEntries : opt.lastEntry ? [opt.lastEntry] : [];
      if (!es.length && (ctx.pending || ctx.sheet?.length)) {
        // Nothing is saved yet, so taking it back means letting go of what is waiting.
        R.effect = { type: "discard" };
        return R.say("cancelled").build();
      }
      if (!es.length) return R.say("undo_none").build();
      const all = (l: FullLang) => es.map((e) => entryText(s, l, e)).join(", ");
      R.say("undo_confirm", (l) => ({ what: all(l) }));
      R.card({ kind: "confirm", rows: es.map((e) => ({ label: entryText(s, L, e), value: tr("l_undo"), sub: F.dateText(L, e.day) })) });
      pend({ drafts: es.map((e) => ({ kind: "undo", data: { id: e.id } })), note: { what: all(L), whatHi: all(F.spokenLang(L)) } });
      return R.build();
    }
    case "log.list": {
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date);
      const names = opt.names ?? {};
      const said = ent.written?.name;
      const phone = said && Object.keys(names).find((k) => phon(names[k]) === phon(said.replace(/(?:ने|એ)$/u, "")));
      // On a helper's phone "maine" is the helper.
      const only = !!(said || ent.written?.helper || (ent.written?.mine && opt.role === "helper"));
      // By the day it was written: yesterday's udhaar told this morning is today's writing.
      const all = readable(opt.entries ?? [], opt.role === "helper").filter((e) => localISO(new Date(e.at)) >= r.from && localISO(new Date(e.at)) <= r.to);
      const some = only ? all.filter((e) => (phone ? e.device === phone : e.by === "helper")) : all;
      // A new customer's name is written along with their udhaar: one line says both.
      const list = some.filter((e) => e.kind !== "customer" || !some.some((x) => x.kind === "credit" && x.data.customerId === e.data.customerId));
      const by = (l: FullLang, e: Entry) => names[e.device] ?? (e.by === "helper" ? t(l, "l_helper") : undefined);
      const whom = (l: FullLang) => (phone ? names[phone] : t(l, "l_helper"));
      R.facts.count = list.length;
      if (!list.length) return R.say(only ? "log_none_by" : "log_none", (l) => ({ range: F.rangeText(l, r), who: whom(l) })).ask(only && tr("f_log")).build();
      R.say(only ? "log_by" : "log_list", (l) => ({ range: F.rangeText(l, r), count: list.length, who: whom(l) }));
      const theirs = only ? [] : list.filter((e) => e.by === "helper");
      const people = new Set(theirs.map((e) => e.device));
      if (theirs.length && opt.role !== "helper") R.say("log_helper", (l) => ({ n: theirs.length, who: people.size === 1 ? by(l, theirs[0]) : t(l, "l_helper") }));
      R.card({
        kind: "rows",
        rows: [...list].reverse().slice(0, 8).map((e) => ({ label: entryText(s, L, e), sub: [r.from !== r.to && F.dateText(L, e.day), F.localClock(e.at), opt.role !== "helper" && !only && by(L, e)].filter(Boolean).join(", ") })),
        more: list.length > 8 ? tr("l_more", { n: list.length - 8 }) : undefined,
      });
      return R.ask(only ? tr("f_log") : theirs.length > 0 && theirs.length < list.length && tr("f_log_helper"), tr("f_undo"), tr("f_sales_today")).build();
    }
    case "expense.add": {
      const amount = Math.round(ent.money ?? 0);
      const what = ent.spentOn ?? tr("expense_other");
      if (!amount) {
        R.wait = { intent: "expense.add", need: "amount", ent: { spentOn: ent.spentOn } };
        return R.say(ent.spentOn ? "spent_need" : "spent_need_any", { what }).build();
      }
      R.facts.amount = amount;
      R.say(ent.spentOn ? "expense_confirm" : "spent_plain", { amount: F.rupees(amount), what });
      R.card({ kind: "confirm", rows: [{ label: what, sub: tr("l_expenses"), value: F.rupees(amount) }] });
      const todo = noteLike(s, p.text, 0.5);
      pend({ drafts: [...(todo ? [{ kind: "noted", data: { id: todo.id, status: "done" } } as Draft] : []), { kind: "expense", data: { what, amount } }] });
      return R.build();
    }
    case "expense.list": {
      const r = K.rangeOf(s, date?.cue === "tomorrow" ? undefined : date, "this_month");
      if (ent.home) {
        const home = K.expensesIn(s, r, true);
        const total = home.total + K.lossesIn(s, r).home;
        R.facts.total = total;
        if (total <= 0) return R.say("home_none", (l) => ({ range: F.rangeText(l, r) })).card({ kind: "examples", items: [tr("f_home_add")] }).build();
        R.say("home_list", (l) => ({ range: F.rangeText(l, r), total: F.rupees(total) }));
        R.card(home.list.length > 0 && { kind: "rows", title: tr("l_home"), rows: home.list.slice(-6).reverse().map((e) => ({ label: F.dateText(L, e.date), value: F.rupees(e.amount) })) });
        return R.ask(tr("f_profit"), tr("f_expenses")).build();
      }
      /* "Bijli ka bill kitna aaya tha?", "kiraya diya kya?" */
      const of = ent.about;
      if (of) {
        const name = (l: FullLang) => (of.kind ? t(l, `k_${of.kind}`) : of.name!);
        const all = s.expenses.filter((e) => !e.home && about(e.what, of, (text) => (cues) => hasCue(tokenize(text), cues))).sort((a, b) => (a.date < b.date ? 1 : -1));
        R.facts.total = 0;
        if (!all.length) return R.say("spent_none", (l) => ({ what: name(l) })).card({ kind: "examples", items: [tr("f_spent_add", { what: name(L) })] }).ask(tr("f_expenses")).build();
        const xs = all.filter((e) => e.date >= r.from && e.date <= r.to);
        const total = xs.reduce((a, e) => a + e.amount, 0);
        const paid = (key: Key, e: (typeof all)[number]) => R.say(key, (l) => ({ what: name(l), date: F.dateText(l, e.date), amount: F.rupees(e.amount) }));
        const timed = !!date && date.cue !== "tomorrow";
        R.facts.total = xs.length > 1 ? total : (xs[0] ?? all[0]).amount;
        if (xs.length > 1) R.say("spent_sum", (l) => ({ what: name(l), range: F.rangeText(l, r), total: F.rupees(total), n: xs.length }));
        else if (xs.length) paid(of.whether && !of.due ? "spent_yes" : "spent_last", xs[0]);
        else if (of.whether || timed) {
          R.say("spent_not", (l) => ({ what: name(l), range: F.rangeText(l, r) }));
          paid("udhaar_lastpaid", all[0]);
        } else paid("spent_last", all[0]);
        const shown = xs.length === 1 ? all.indexOf(xs[0]) : xs.length || of.whether || timed ? -1 : 0;
        if (shown >= 0 && all[shown + 1]) paid("spent_prev", all[shown + 1]);
        R.card(all.length > 1 && { kind: "rows", title: name(L), rows: all.slice(0, 6).map((e) => ({ label: F.dateText(L, e.date), value: F.rupees(e.amount) })), more: all.length > 6 ? tr("l_more", { n: all.length - 6 }) : undefined });
        R.how("why_expense", [], []);
        return R.ask(tr("f_expenses"), tr("f_profit")).build();
      }
      const x = K.expensesIn(s, r);
      R.facts.total = x.total;
      if (!x.list.length) return R.say("expense_none", (l) => ({ range: F.rangeText(l, r) })).ask(tr("f_sales_today")).build();
      R.say("expense_list", (l) => ({ range: F.rangeText(l, r), total: F.rupees(x.total) }));
      R.card({ kind: "rows", title: tr("l_expenses"), rows: x.list.slice(-6).reverse().map((e) => ({ label: e.what, sub: F.dateText(L, e.date), value: F.rupees(e.amount) })) });
      R.how("why_expense", [{ label: tr("l_total"), value: F.rupees(x.total) }], []);
      return R.ask(tr("f_profit"), tr("f_home"), tr("f_owe")).build();
    }

    /* ── settings ── */
    case "settings.lang": {
      const to = ent.lang;
      if (!to) return R.say("help").build();
      const T: FullLang = isFull(to) ? to : L;
      const a = new Reply({ lang: T, L: T, s, intent: p.intent, confidence: p.confidence });
      a.say(isFull(to) ? "lang_set" : "lang_llm", { name: F.langLabel(to) });
      a.effect = { type: "lang", lang: to };
      return a.ask(t(T, "f_sales_today"), t(T, "f_low"), t(T, "f_brief")).build();
    }
    case "settings.speed":
      R.effect = { type: "speed", dir: ent.speed ?? "slower" };
      return R.say(ent.speed === "faster" ? "speed_faster" : "speed_slower").build();
    case "settings.voice":
      R.effect = { type: "voice", on: ent.voice !== "off" };
      return R.say(ent.voice === "off" ? "voice_off" : "voice_on").build();
    case "confirm.yes":
      if (!ctx.pending && !ctx.sheet?.length) return R.say("nothing_pending").build();
      R.effect = { type: "commit" };
      return R.build();
    case "confirm.no":
      if (!ctx.pending && !ctx.await && !ctx.sheet?.length) return R.say("nothing_pending").build();
      R.effect = { type: "discard" };
      return R.say("cancelled").build();

    default: {
      R.say("unknown");
      R.card({ kind: "examples", items: examplesFor(s, L) });
      return R.build();
    }
  }

  /* ── helpers that need this scope ── */

  /** The plainest way to ask for something, for "did you mean". Changes to the books are left out. */
  function asking(intent: IntentId): string | undefined {
    const it = refs[0] && best(refs[0]);
    const c = custId ? customer(s, custId) : undefined;
    const key: Partial<Record<IntentId, Key>> = {
      briefing: "f_brief", "sales.total": "f_sales_today", "sales.top": "f_top", "sales.compare": "f_compare", "stock.low": "f_low", "stock.reorder": "f_reorder", "stock.season": "f_season",
      "note.list": "f_notes", "owe.list": "f_owe", profit: "f_profit", "loss.list": "f_loss", "expiry.list": "f_expiry", "staff.list": "f_staff", "shop.health": "f_health", "shop.stuck": "f_stuck", "shop.quiet": "f_quiet", "shop.rivals": "f_rivals",
      "udhaar.list": "f_udhaar", "cust.lapsed": "f_lapsed", "pay.list": "f_payments", "pay.check": "f_check", "expense.list": "f_expenses", "day.close": "f_close", "undo.last": "f_undo", help: "f_help",
    };
    const own: Partial<Record<IntentId, Key>> = { "stock.level": "f_stock_item", "price.get": "f_price_item", "udhaar.get": "f_udhaar_of", "udhaar.remind": "f_remind", "cust.info": "f_cust" };
    if (key[intent]) return tr(key[intent]);
    if (!own[intent]) return undefined;
    if (intent.startsWith("stock") || intent.startsWith("price")) return it && tr(own[intent], { item: F.itemName(L, it) });
    return c && tr(own[intent], { name: who(L, c) });
  }

  /** "2 Crocin, 60 rupaye" also says what one sells for: worth a place on the list once this is saved. */
  function priced(xs: typeof strays, amount: number): Record<string, string> | undefined {
    const [x] = xs;
    if (xs.length !== 1 || !x.qty || x.unit === "g" || x.unit === "ml" || opt.role === "helper") return undefined;
    return { goods: strayName(L, s, x), each: F.rupees(Math.round((amount / x.qty) * 100) / 100) };
  }

  /** Part of what was said is about goods that aren't on the list: say so, and make finishing it one tap. */
  function leftOut(did: "came" | "sale") {
    R.say("item_left_out", (l) => ({ items: goodsSaid(l) }));
    if (opt.role !== "helper") R.ask(tr(did === "came" ? "f_goods_came" : "f_new_item", { goods: goodsSaid(L), item: strays[0].word }));
  }

  function best(ref: ItemRef): Item {
    const opts = ref.ids.map((id) => s.byId[id]).filter(Boolean);
    return opts.length > 1 ? [...opts].sort((a, b) => K.rateOf(s, b.id) * b.price - K.rateOf(s, a.id) * a.price)[0] : opts[0];
  }

  function needItem(): Answer {
    R.wait = { intent: p.intent, need: "item" };
    const top = K.topItems(s, K.rangeOf(s, { cue: "last_week" }), 4);
    const pool = top.length ? top.map((x) => x.item) : s.items.slice(0, 4);
    R.say("need_item");
    const phrase: Key = p.intent.startsWith("price") ? "f_price_item" : "f_stock_item";
    if (["stock.level", "price.get", "sales.item"].includes(p.intent)) R.card({ kind: "choose", options: pool.map((it) => ({ label: F.itemName(L, it), say: tr(phrase, { item: F.itemName(L, it) }), item: it.id })) });
    return R.build();
  }

  function unknownCustomer(ask: (name: string) => string): Answer {
    if (ent.newName) R.say("cust_unknown", { word: ent.newName });
    else R.say("cust_need");
    R.wait = { intent: p.intent, need: "customer" };
    const xs = K.owing(s).slice(0, 4);
    R.card(xs.length > 0 && { kind: "choose", options: xs.map((x) => ({ label: who(L, x), say: ask(who(L, x)) })) });
    return R.build();
  }

  function stockVerdict(plan: K.ItemPlan) {
    const v = plan.visit;
    const it = plan.item;
    if (!v) return;
    const kitchen = v.supplier.kind === "kitchen";
    const w = (l: FullLang) => F.when(l, s, v.date);
    const sug = (l: FullLang) => F.orderQty(l, it, plan.units);
    const base = (l: FullLang, sp: boolean) => ({ item: nm(l, sp, it), supplier: F.supplierName(l, v.supplier), when: w(l), suggest: sug(l) });
    if (plan.units > 0) R.facts.suggest = plan.units;
    if (plan.verdict === "out") R.say("stock_out", base);
    else if (plan.verdict === "short") R.say("stock_short", base);
    else if (plan.verdict === "order" && plan.units > 0) R.say(kitchen ? "stock_make" : "stock_order", base);
    else R.say("stock_ok", base);
    if (plan.basis === "typical") R.say("stock_typical");
    else if (plan.basis === "blend") R.say("stock_blend");
  }

  function visitSource(id: string): Source {
    const vs = s.visits.filter((v) => v.customerId === id).slice(-6).reverse();
    return { label: tr("src_visits"), rows: vs.map((v) => ({ label: F.dateText(L, v.date), sub: tr(MODE_KEY[v.mode]), value: F.rupees(v.amount) })) };
  }
  function khataSource(id: string): Source {
    const a = K.accountOf(s, id);
    return { label: tr("src_khata"), rows: (a?.log ?? []).slice(0, 8).map((e) => ({ label: F.dateText(L, e.date), sub: e.amount > 0 ? tr("l_given") : tr("l_paid"), value: F.rupees(Math.abs(e.amount)) })) };
  }
}

/** A unit as it is kept on the list, for goods that were counted before they had a price. */
const unitOf = (u?: string): UnitId | undefined => (!u || u === "g" || u === "ml" ? undefined : u === "case" ? "box" : (u as UnitId));

/** What is due, or what was left as an advance. */
const balance = (L: FullLang, n: number) => (n < 0 ? `${t(L, "l_advance")} ${F.rupees(-n)}` : F.rupees(n));
const FULL = ["full", "pura", "poora", "sab", "saara", "sara", "all", "everything", "clear", "cleared", "settled", "hisaab saaf", "पूरा", "पूरे", "सब", "सारा", "सगळे", "पूर्ण", "બધા", "પૂરા", "બધું", "આખું"];
/** What to say once the change is in the ledger. `s` is the shop after saving. */
export function saved(pend: Pending, s: ShopData, lang: LangCode): Answer {
  const L: FullLang = isFull(lang) ? lang : "en";
  const R = new Reply({ lang, L, s, intent: pend.intent, confidence: 1 });
  const tr = (k: Key, v: Params = {}) => t(L, k, v);
  const d = pend.drafts[pend.drafts.length - 1];
  if (pend.intent === "item.add") return goodsAdded(pend.drafts, L, R);
  // New goods may have come along with what was said about them.
  const first = pend.drafts.find((x) => x.kind !== "item") ?? pend.drafts[0];
  if (pend.note?.goods) R.ask(tr("f_new_item_at", { item: pend.note.goods, price: pend.note.each }));
  const own = ownerSaved(pend, s, L, R);
  if (own) return own;
  switch (pend.intent) {
    case "udhaar.add":
    case "udhaar.pay": {
      if (d.kind !== "credit") break;
      const c = customer(s, d.data.customerId);
      const bal = K.accountOf(s, d.data.customerId)?.balance ?? 0;
      R.facts.balance = bal;
      const k: Key = bal < 0 ? "udhaar_adv_done" : d.data.amount > 0 ? "udhaar_add_done" : bal === 0 ? "udhaar_pay_clear" : "udhaar_pay_done";
      R.say(k, (l) => ({ name: c ? who(l, c) : (pend.newName ?? ""), balance: F.rupees(bal), amount: F.rupees(Math.abs(bal)) }));
      if (c) R.ask(bal > 0 && tr("f_remind", { name: who(L, c) }), tr("f_udhaar"));
      return R.build();
    }
    case "sale.record": {
      const a = K.salesTotal(s, K.rangeOf(s, undefined));
      R.facts.total = a.total;
      return R.say("sale_done", { total: F.rupees(a.total) }).ask(tr("f_sales_today"), tr("f_low")).build();
    }
    case "stock.purchase": {
      if (first.kind !== "purchase") break;
      const it = s.byId[first.data.itemId];
      R.facts.qty = s.stock[it.id];
      R.say("purchase_done", (l, sp) => ({ item: nm(l, sp, it), qty: F.qty(l, it, s.stock[it.id]) }));
      if (pend.drafts.some((d) => d.kind === "price") && it.price > it.cost) R.say("bill_earns", (l) => ({ earn: F.rupees(Math.round((it.price - it.cost) * 100) / 100), unit: mid(l, F.unitName(l, it)), pct: F.percent((it.price - it.cost) / it.price) }));
      return R.ask(tr("f_low"), tr("f_reorder")).build();
    }
    case "stock.count": {
      if (first.kind !== "count") break;
      const it = s.byId[first.data.itemId];
      R.facts.qty = s.stock[it.id];
      return R.say("count_done", (l, sp) => ({ item: nm(l, sp, it), qty: F.qty(l, it, s.stock[it.id]) })).ask(tr("f_low"), tr("f_reorder")).build();
    }
    case "stock.soldout": {
      if (first.kind !== "soldout") break;
      const plan = K.planItem(s, first.data.itemId);
      if (!plan?.visit || !plan.units) return R.say("e_soldout", (l, sp) => ({ item: nm(l, sp, s.byId[first.data.itemId]) })).build();
      return R.say("soldout_done", (l) => ({ supplier: F.supplierName(l, plan.visit!.supplier), when: F.when(l, s, plan.visit!.date), suggest: F.orderQty(l, plan.item, plan.units) })).ask(tr("f_reorder"), tr("f_low")).build();
    }
    case "price.set": {
      if (first.kind !== "price") break;
      const it = s.byId[first.data.itemId];
      if (first.data.cost !== undefined && it.price > it.cost) return R.say("cost_done", (l, sp) => ({ item: nm(l, sp, it), earn: F.rupees(Math.round((it.price - it.cost) * 100) / 100), unit: mid(l, F.unitName(l, it)), pct: F.percent((it.price - it.cost) / it.price) })).ask(tr("f_profit_top")).build();
      return R.say("price_done", (l, sp) => ({ item: nm(l, sp, it), to: F.rupees(it.price), unit: F.unitWord(l, it) })).build();
    }
    case "stock.reorder": {
      if (first.kind !== "planned") break;
      const sup = s.suppliers.find((x) => x.id === first.data.supplierId)!;
      const date = first.data.date;
      return R.say("planned_done", (l) => ({ supplier: F.supplierName(l, sup), when: F.when(l, s, date) })).ask(tr("f_low"), tr("f_brief")).build();
    }
    case "pay.check":
      return R.say("checked_done").ask(tr("f_payments")).build();
    case "day.close": {
      const past = first.kind === "close" ? first.day : undefined;
      if (past) {
        const r = K.rangeOn(s, past);
        const total = K.salesTotal(s, r).total;
        R.facts.total = total;
        return R.say("takings_done", (l) => ({ day: F.dayOnly(l, r), total: F.rupees(total) })).ask(tr("f_sales_today")).build();
      }
      const a = K.salesTotal(s, K.rangeOf(s, undefined));
      Object.assign(R.facts, { total: a.total, upi: a.upi, cash: a.cash, credit: a.credit });
      if (first.kind === "close") R.say("close_done", { total: F.rupees(a.total) }).say("close_split", { upi: F.rupees(a.upi), cash: F.rupees(a.cash), credit: F.rupees(a.credit) });
      else R.say("close_done_items");
      return R.ask(tr("f_reorder"), tr("f_sales_today")).build();
    }
    case "undo.last":
      return R.say("undo_done", (_l, sp) => ({ what: (sp ? pend.note?.whatHi : pend.note?.what) ?? "" })).build();
    case "expense.add": {
      const x = K.expensesIn(s, K.rangeOf(s, { cue: "this_month" }));
      R.facts.total = x.total;
      return R.say("expense_done", { total: F.rupees(x.total) }).ask(tr("f_expenses")).build();
    }
    default:
      break;
  }
  return R.say("decision_done").build();
}

/** What the next message may refer back to. */
export function nextContext(p: Parse, a: Answer, prev: Context, s: ShopData): Context {
  const ids = p.ent.items.flatMap((x) => x.ids);
  const lang = a.effect?.type === "lang" ? a.effect.lang : p.lang;
  const keep = a.intent === "why" || a.intent === "thanks" || a.intent.startsWith("settings") || a.intent.startsWith("confirm");
  const base: Context = keep ? { ...prev } : { ...prev, lastIntent: a.intent, lastDate: p.ent.date ?? (p.followup ? prev.lastDate : undefined) };
  if (ids.length) {
    base.lastItems = ids;
    base.lastSubject = "item";
  }
  // Not while we are still asking which person was meant.
  const cust = a.cards.some((c) => c.kind === "choose") ? undefined : (p.ent.customer?.id ?? a.pending?.customer);
  if (cust && s.customers.some((c) => c.id === cust)) {
    base.lastCustomer = cust;
    base.lastSubject = "customer";
  } else if (a.intent === "cust.lapsed") {
    const v = K.lapsedCustomers(s)[0];
    if (v) Object.assign(base, { lastCustomer: v.c.id, lastSubject: "customer" });
  } else if (a.intent === "cust.top") {
    const v = K.topCustomers(s, 1)[0];
    if (v) Object.assign(base, { lastCustomer: v.c.id, lastSubject: "customer" });
  } else if (a.intent === "udhaar.list" && !keep) {
    const v = [...K.owing(s)].sort((x, y) => y.ageDays - x.ageDays)[0];
    if (v) Object.assign(base, { lastCustomer: v.id, lastSubject: "customer" });
  }
  if (p.ent.supplier) base.lastSupplier = p.ent.supplier;
  const total = a.intent === "order.read" || a.intent === "price.get" ? a.facts.total : a.intent === "sale.record" ? a.facts.amount : a.intent === "sum" ? (a.facts.change < 0 ? -a.facts.change : (a.facts.value ?? a.facts.total)) : undefined;
  if (!keep) Object.assign(base, { lastTotal: total, lastBill: total !== undefined && a.intent !== "sale.record" ? p.ent.items : undefined });
  base.lang = lang;
  // The person or the figure may have come from the conversation, so keep what the draft ended up with.
  const who = a.pending && !a.pending.newName && a.pending.customer ? { id: a.pending.customer, word: "", score: 1, start: -1, end: -1 } : undefined;
  base.pending = a.pending ? { intent: a.pending.intent, ent: { ...p.ent, customer: who ?? p.ent.customer, items: a.pending.items ?? p.ent.items, money: p.ent.money ?? a.facts.amount } } : undefined;
  // "Haan" while a price or an amount is awaited settles nothing: the question stands.
  base.await = a.await ?? (a.intent === "confirm.yes" && !a.effect ? prev.await : undefined);
  return base;
}
