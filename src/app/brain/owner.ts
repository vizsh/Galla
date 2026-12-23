/* Answers for the rest of an owner's day: what to remember, what the shop owes, goods lost and expiring,
   the helper, money for home, profit, how the shop is doing, and sums at the counter. */
import { addDays, diffDays } from "../data/dates.ts";
import type { Draft, Entry } from "../data/ledger.ts";
import type { FullLang, Item, Note, ShopData } from "../data/types.ts";
import { paidOf } from "./bill.ts";
import type { Answer, Choice, DecisionView, Pending, Row, Tone } from "./answer.ts";
import { noteLike } from "./desk.ts";
import * as F from "./format.ts";
import { t, type Key, type Params } from "./format.ts";
import type { Context, Entities, ItemRef, Parse } from "./nlu.ts";
import { capital, coverText, customer, itemList, nm, slug, supplierOf, who, type Options, type Reply } from "./reply.ts";
import * as K from "./skills.ts";
import { notesFor, type Sum } from "./sums.ts";

/* ───────── words for a note ───────── */

const stop = (l: FullLang) => (l === "hi" ? "।" : ".");

/** A note as a line: "Sharma ji will pay ₹500", or the owner's own words. */
export function noteTitle(s: ShopData, l: FullLang, n: Pick<Note, "kind" | "text" | "customerId" | "amount" | "items">, spoken = false): string {
  const c = n.customerId ? customer(s, n.customerId) : undefined;
  if (n.kind === "promise" && c) return t(l, n.amount ? "n_promise_amt" : "n_promise", { name: who(l, c), amount: n.amount ? F.rupees(n.amount) : undefined });
  if (n.kind === "keep" && c && n.items?.length) return t(l, "n_keep", { name: who(l, c), items: goods(l, spoken, s, n.items) });
  return n.text;
}
const goods = (l: FullLang, sp: boolean, s: ShopData, xs: { itemId: string; qty: number }[]) =>
  F.join(l, xs.map((x) => s.byId[x.itemId] && `${F.qty(l, s.byId[x.itemId], x.qty)} ${nm(l, sp, s.byId[x.itemId])}`).filter(Boolean));

/** "tomorrow", "on 5 Jan, 4:00 PM", "since 3 Dec" once it is late. */
export function dayWords(l: FullLang, s: ShopData, on: string, at?: string): string {
  const n = diffDays(on, s.today);
  const d = n < 0 ? t(l, "since_date", { date: F.dateText(l, on) }) : n < 7 ? F.when(l, s, on) : t(l, "when_date", { date: F.dateText(l, on) });
  return at ? `${d}, ${F.clock(`${on}T${at}`)}` : d;
}

/* ───────── history and today's jobs ───────── */

export function ownerEntry(s: ShopData, L: FullLang, e: Pick<Entry, "kind" | "data">): string {
  const x = e as Draft;
  const item = (id: string, qty?: number) => (s.byId[id] ? (qty === undefined ? F.itemName(L, s.byId[id]) : `${F.itemName(L, s.byId[id])}, ${F.qty(L, s.byId[id], qty)}`) : "");
  switch (x.kind) {
    case "note":
      return t(L, "e_note", { what: noteTitle(s, L, x.data) });
    case "noted": {
      const n = s.notes.find((k) => k.id === x.data.id);
      return t(L, "e_noted", { what: n ? noteTitle(s, L, n) : "" });
    }
    case "owe":
      return t(L, x.data.amount > 0 ? "e_owe" : "e_owe_paid", { supplier: supplierOf(L, s, x.data.supplierId), amount: F.rupees(Math.abs(x.data.amount)) });
    case "loss":
      return t(L, "e_loss", { what: item(x.data.itemId, x.data.qty), why: t(L, `l_why_${x.data.why}` as Key) });
    case "expiry":
      return t(L, "e_expiry", { item: item(x.data.itemId), date: F.dateText(L, x.data.on) });
    case "staff":
      return x.data.amount ? t(L, "e_staff_pay", { name: x.data.name, amount: F.rupees(x.data.amount), pay: t(L, x.data.pay === "salary" ? "pay_salary" : "pay_advance") }) : t(L, "e_staff_off", { name: x.data.name, days: x.data.leave ?? 1 });
    default:
      return "";
  }
}

export function ownerDecision(s: ShopData, L: FullLang, d: Extract<K.Decision, { kind: "note" | "owe" | "expiry" }>): DecisionView {
  if (d.kind === "note") {
    const n = d.note;
    const c = n.customerId ? customer(s, n.customerId) : undefined;
    const tick: Draft[] = [{ kind: "noted", data: { id: n.id, status: "done" } }];
    const when = dayWords(L, s, n.on ?? s.today, n.at);
    if (n.kind === "promise" && c) {
      const bal = K.accountOf(s, c.id)?.balance ?? 0;
      return { id: d.id, kind: "note", title: noteTitle(s, L, n), detail: t(L, "d_promise_detail", { when, balance: F.rupees(bal) }), ask: t(L, "d_udhaar_ask"), askText: t(L, "f_remind", { name: who(L, c) }), tick };
    }
    return { id: d.id, kind: "note", title: noteTitle(s, L, n), detail: `${capital(L, when)}. ${t(L, "d_note_detail")}`.replace(/\. /, `${stop(L)} `), ask: t(L, "d_note_ask"), askText: "", tick };
  }
  if (d.kind === "owe") {
    const supplier = F.supplierName(L, d.due.supplier);
    const over = d.due.since;
    const amount = F.rupees(over ? d.due.overdue : d.due.next!.amount);
    return { id: d.id, kind: "owe", title: t(L, "d_owe_title", { supplier, amount }), detail: over ? t(L, "d_owe_late", { date: F.dateText(L, over) }) : t(L, "d_owe_soon", { when: F.when(L, s, d.due.next!.on) }), ask: t(L, "d_owe_ask"), askText: t(L, "f_owe_paid", { supplier, amount }) };
  }
  const { item, on, inDays, unsold, qty } = d.lot;
  const left = unsold || qty;
  return {
    id: d.id,
    kind: "expiry",
    title: inDays < 0 ? t(L, "d_expiry_gone", { item: F.itemName(L, item) }) : t(L, "d_expiry_title", { item: F.itemName(L, item), when: F.when(L, s, on) }),
    detail: left ? t(L, "d_expiry_detail", { qty: F.qty(L, item, left) }) : F.dateText(L, on),
    ask: t(L, "d_expiry_ask"),
    askText: t(L, "f_expiry"),
  };
}

/* ───────── the answers ───────── */

export type Desk = {
  p: Parse;
  s: ShopData;
  ctx: Context;
  opt: Options;
  L: FullLang;
  R: Reply;
  tr: (k: Key, v?: Params) => string;
  pend: (x: Omit<Pending, "yes" | "no" | "intent"> & { yes?: string }) => void;
  best: (r: ItemRef) => Item;
  needItem: () => Answer;
  chooseItem: (word: string, then: string) => Answer;
  chooseCustomer: (ids: string[]) => Answer;
  custId?: string;
  refs: ItemRef[];
  date: Entities["date"];
};

export function ownerAnswer(d: Desk): Answer | undefined {
  const { p, s, L, R, tr, pend, best, refs, date, custId } = d;
  const { ent } = p;
  const past = date?.cue === "tomorrow" ? undefined : date;

  switch (p.intent) {
    case "sum":
      return ent.sum ? slip(d, ent.sum) : R.say("sum_need", (l) => ({ example: t(l, "f_change") })).card({ kind: "examples", items: [tr("f_change"), "45 + 120 + 30"] }).build();

    /* ── things to remember ── */
    case "note.add": {
      const n = ent.note;
      const c = custId ? customer(s, custId) : undefined;
      if (!n || (n.kind === "todo" && n.text.length < 2)) {
        R.wait = { intent: "note.add", need: "text", ent: { note: n } };
        return R.say("note_what").build();
      }
      if (n.kind !== "todo" && ent.customerOptions && ent.customerOptions.length > 1) return d.chooseCustomer(ent.customerOptions);
      const name = (l: FullLang) => (c ? who(l, c) : (ent.newName ?? ""));
      if (n.kind === "promise" && !n.on) {
        R.wait = { intent: "note.add", need: "date", customer: c?.id, newName: ent.newName, ent: { note: n, money: ent.money } };
        const soon = [addDays(s.today, 1), addDays(s.today, 7), firstOfNext(s.today)];
        R.say("note_when", (l) => ({ name: name(l) }));
        return R.card({ kind: "choose", options: soon.map((on) => ({ label: capital(L, dayWords(L, s, on)), say: dayWords(L, s, on) })) }).build();
      }
      const items = n.kind === "keep" ? refs.map((r) => ({ itemId: best(r).id, qty: r.qty ?? 1 })) : undefined;
      // A time with no day means the next time the clock shows it.
      const on = n.on ?? (n.kind === "keep" ? s.today : n.at ? (Number(n.at.slice(0, 2)) > s.hour ? s.today : addDays(s.today, 1)) : undefined);
      const note: Omit<Note, "id" | "date" | "done"> = { kind: n.kind, text: n.text, on, at: n.at, customerId: c?.id, supplierId: ent.supplier, amount: n.kind === "promise" ? ent.money : undefined, items };
      if (on) R.say("note_done", (l, sp) => ({ what: noteTitle(s, l, note, sp), when: dayWords(l, s, on, n.at) }));
      else R.say("note_open", (l, sp) => ({ what: noteTitle(s, l, note, sp) }));
      R.facts.days = on ? diffDays(on, s.today) : -1;
      pend({ drafts: [{ kind: "note", data: note }], auto: true, customer: c?.id });
      return R.ask(tr("f_notes")).build();
    }
    case "note.list": {
      let xs = K.openNotes(s);
      if (ent.back) xs = xs.filter((n) => n.kind === "keep");
      if (date?.cue === "today" || date?.cue === "tomorrow") {
        const day = date.cue === "today" ? s.today : addDays(s.today, 1);
        const on = xs.filter((n) => n.on === day || (date.cue === "today" && n.on && n.on < day));
        if (on.length) xs = on;
      }
      R.facts.count = xs.length;
      if (!xs.length) return R.say("note_none").card({ kind: "examples", items: [tr("f_note_add")] }).build();
      R.say("note_list", (l, sp) => ({ count: xs.length, what: noteTitle(s, l, xs[0], sp), when: xs[0].on ? `, ${dayWords(l, s, xs[0].on, xs[0].at)}` : "" }));
      if (xs.length > 1) R.aloudText((l) => xs.slice(1, 4).map((n) => noteTitle(s, l, n, true) + stop(l)).join(" "));
      return R.card(notesCard(s, L, xs)).ask(tr("f_brief"), tr("f_owe"), tr("f_udhaar")).build();
    }
    case "note.done": {
      const n = s.notes.find((x) => x.id === ent.noteId && !x.done) ?? noteLike(s, p.text, 0.34);
      if (n) {
        R.say("note_off", (l, sp) => ({ what: noteTitle(s, l, n, sp) }));
        pend({ drafts: [{ kind: "noted", data: { id: n.id, status: "done" } }], auto: true });
        return R.ask(tr("f_notes")).build();
      }
      const xs = K.openNotes(s);
      if (!xs.length) return R.say("note_none").card({ kind: "examples", items: [tr("f_note_add")] }).build();
      return R.say("note_which").card(notesCard(s, L, xs)).build();
    }

    /* ── what the shop owes ── */
    case "owe.list": {
      const id = ent.payee?.id;
      const x = id ? K.dueOf(s, id) : undefined;
      const sup = id ? s.suppliers.find((v) => v.id === id) : undefined;
      if (sup) {
        const supplier = (l: FullLang) => F.supplierName(l, sup);
        R.facts.balance = x?.balance ?? 0;
        if (!x || x.balance <= 0) R.say("owe_none_one", (l) => ({ supplier: supplier(l) }));
        else {
          R.say("owe_get", (l) => ({ supplier: supplier(l), balance: F.rupees(x.balance) }));
          if (x.since) R.say("owe_over", (l) => ({ supplier: supplier(l), amount: F.rupees(x.overdue), date: F.dateText(l, x.since!) }));
          else if (x.next) R.say("owe_due", (l) => ({ when: F.when(l, s, x.next!.on) }));
        }
        if (x?.log.length) R.card({ kind: "rows", title: supplier(L), rows: x.log.slice(0, 6).map((e) => dueRow(s, L, e)), more: x.log.length > 6 ? tr("l_more", { n: x.log.length - 6 }) : undefined });
        if (x) R.how("why_owe", [{ label: tr("l_left_to_pay"), value: F.rupees(x.balance) }], [{ label: tr("src_dues"), rows: x.log.slice(0, 8).map((e) => dueRow(s, L, e)) }]);
        return R.ask(!!x && x.balance > 0 && tr("f_owe_paid", { supplier: supplier(L), amount: F.rupees(x.overdue || x.next?.amount || x.balance) }), tr("f_owe"), tr("f_reorder_from", { supplier: supplier(L) })).build();
      }
      const xs = K.owed(s);
      const total = xs.reduce((a, v) => a + v.balance, 0);
      Object.assign(R.facts, { total, count: xs.length });
      const collect = K.owing(s).reduce((a, v) => a + v.balance, 0);
      if (!xs.length) return R.say("owe_none").ask(tr("f_udhaar"), tr("f_expenses")).build();
      R.say("owe_list", { count: xs.length, total: F.rupees(total) });
      const first = xs[0];
      if (first.since) R.say("owe_over", (l) => ({ supplier: F.supplierName(l, first.supplier), amount: F.rupees(first.overdue), date: F.dateText(l, first.since!) }));
      else if (first.next) R.say("owe_next", (l) => ({ supplier: F.supplierName(l, first.supplier), amount: F.rupees(first.next!.amount), when: F.when(l, s, first.next!.on) }));
      R.card({
        kind: "rows",
        title: tr("l_to_pay"),
        rows: xs.slice(0, 6).map((v) => ({ label: F.supplierName(L, v.supplier), sub: v.since ? capital(L, dayWords(L, s, v.since)) : v.next ? capital(L, F.when(L, s, v.next.on)) : undefined, value: F.rupees(v.balance), tone: v.since ? ("warn" as Tone) : undefined, ask: tr("f_owe_of", { supplier: F.supplierName(L, v.supplier) }) })),
        more: xs.length > 6 ? tr("l_more", { n: xs.length - 6 }) : undefined,
      });
      R.how("why_owe", [{ label: tr("l_to_get"), value: F.rupees(collect) }, { label: tr("l_to_pay"), value: F.rupees(total) }], [{ label: tr("src_dues"), rows: first.log.slice(0, 6).map((e) => dueRow(s, L, e)) }]);
      return R.ask(tr("f_owe_paid", { supplier: F.supplierName(L, first.supplier), amount: F.rupees(first.overdue || first.next?.amount || first.balance) }), tr("f_udhaar"), tr("f_profit")).build();
    }
    case "owe.add":
    case "owe.pay": {
      const paying = p.intent === "owe.pay";
      const amount = ent.money === undefined ? undefined : Math.round(ent.money * 100) / 100;
      const sup = ent.payee?.id ? s.suppliers.find((v) => v.id === ent.payee!.id) : undefined;
      const fresh = sup ? undefined : ent.payee?.name;
      if (!sup && !fresh) {
        const ids = ent.payee?.options?.length ? ent.payee.options : [...K.owed(s).map((x) => x.supplier.id), ...s.suppliers.filter((v) => v.kind !== "kitchen").map((v) => v.id)];
        R.wait = { intent: p.intent, need: "supplier", ent: { money: ent.money, due: ent.due, wayUnsure: ent.wayUnsure } };
        const say = (supplier: string) => (amount === undefined || ent.wayUnsure ? supplier : tr(paying ? "f_owe_paid" : "f_owe_add", { supplier, amount: F.rupees(amount) }));
        const options: Choice[] = [...new Set(ids)].slice(0, 6).map((id) => supplierOf(L, s, id)).map((x) => ({ label: x, say: say(x) }));
        return R.say("owe_which").card(options.length > 0 && { kind: "choose", options }).build();
      }
      const supplier = (l: FullLang) => (sup ? F.supplierName(l, sup) : fresh!);
      if (!amount || amount <= 0) {
        R.wait = { intent: p.intent, need: "amount", ent: { payee: ent.payee, due: ent.due } };
        return R.say("owe_need", (l) => ({ supplier: supplier(l) })).build();
      }
      R.facts.amount = amount;
      const said = { supplier: supplier(L), amount: F.rupees(amount) };
      if (ent.wayUnsure) {
        R.say("owe_ask", (l) => ({ supplier: supplier(l), amount: F.rupees(amount) }));
        return R.card({ kind: "choose", options: [{ label: tr("l_on_credit"), say: tr("f_owe_add", said), way: "given" }, { label: tr("l_paid_off"), say: tr("f_owe_paid", said), way: "paid" }] }).build();
      }
      const id = sup?.id ?? `s-${slug(fresh!)}-${s.suppliers.length}`;
      const bal = sup ? (K.dueOf(s, id)?.balance ?? 0) : 0;
      const drafts: Draft[] = [];
      if (!sup) drafts.push({ kind: "supplier", data: { id, name: fresh!, deva: /[\u0900-\u097f]/.test(fresh!) ? fresh! : "", days: [], kind: "wholesaler", aliases: [] } });
      if (paying) {
        const todo = noteLike(s, p.text, 0.5) ?? K.openNotes(s).find((n) => n.supplierId === id);
        R.say("owe_pay", (l) => ({ supplier: supplier(l), amount: F.rupees(amount) }));
        const over = Math.round((amount - bal) * 100) / 100;
        if (over > 0.5) {
          if (bal <= 0) R.say("owe_nobill");
          drafts.push({ kind: "owe", data: { supplierId: id, amount: over, what: "cash" } });
        } else if (over > -0.5) R.say("owe_clears");
        else R.say("owe_left", { balance: F.rupees(bal - amount) });
        drafts.push({ kind: "owe", data: { supplierId: id, amount: -amount } });
        if (todo) drafts.unshift({ kind: "noted", data: { id: todo.id, status: "done" } });
        R.card({ kind: "confirm", rows: [{ label: supplier(L), sub: tr("l_paid_out"), value: F.rupees(amount) }, { label: tr("l_left_to_pay"), value: F.rupees(Math.max(0, bal - amount)), tone: "good" }] });
      } else {
        // Goods paid for as they came never touch what was owed before.
        const { paid, some } = paidOf(amount, ent.bill);
        const given = paid ? amount : (some ?? 0);
        const due = given < amount ? ent.due : undefined;
        const sums = { amount: F.rupees(amount), paid: F.rupees(given), rest: F.rupees(amount - given) };
        if (given) R.say(paid ? "bill_full" : given > amount ? "bill_over" : "bill_part", (l) => ({ supplier: supplier(l), ...sums }));
        else R.say("owe_add", (l) => ({ supplier: supplier(l), ...sums }));
        if (due) R.say("owe_due", (l) => ({ when: dayWords(l, s, due) }));
        if (!sup) R.say("owe_new", (l) => ({ supplier: supplier(l) }));
        if (given) R.say("bill_write");
        drafts.push({ kind: "owe", data: { supplierId: id, amount, due, what: paid ? "cash" : undefined } });
        if (given) drafts.push({ kind: "owe", data: { supplierId: id, amount: -given } });
        R.card({
          kind: "confirm",
          rows: [
            { label: supplier(L), sub: given ? tr("l_bill_from") : due ? capital(L, dayWords(L, s, due)) : tr("l_to_pay"), value: sums.amount },
            ...(given ? [{ label: tr("l_paid_out"), value: sums.paid }] : []),
            { label: tr("l_left_to_pay"), sub: given && due ? capital(L, dayWords(L, s, due)) : undefined, value: F.rupees(Math.max(0, bal + amount - given)), tone: "warn" as const },
          ],
        });
      }
      pend({ drafts, note: { supplier: id } });
      return R.build();
    }

    /* ── goods lost, and dates ── */
    case "loss.add": {
      if (!refs.length) return ent.unknownItem ? d.chooseItem(ent.unknownItem, p.text) : d.needItem();
      const why = ent.why ?? "spoilt";
      const xs = refs.filter((r) => r.qty !== undefined && r.qty > 0).map((r) => ({ it: best(r), qty: r.qty! })).filter((x) => !x.it.service);
      if (!xs.length) {
        const it = best(refs[0]);
        R.wait = { intent: "loss.add", need: "qty", items: [{ ...refs[0], ids: [it.id] }], ent: { why } };
        return R.say("qty_need", (l, sp) => ({ item: nm(l, sp, it) })).build();
      }
      const worth = xs.reduce((a, x) => a + x.qty * x.it.cost, 0);
      Object.assign(R.facts, { qty: xs[0].qty, worth: Math.round(worth) });
      R.say("loss_add", (l, sp) => ({ items: F.join(l, xs.map((x) => `${F.qty(l, x.it, x.qty)} ${nm(l, sp, x.it)}`)), why: t(l, `l_why_${why}` as Key) }));
      if (worth >= 1) R.say("loss_worth", { amount: F.rupees(worth) });
      R.card({ kind: "confirm", rows: xs.map((x) => ({ label: F.itemName(L, x.it), value: `−${F.qty(L, x.it, x.qty)}`, sub: `${tr("l_stock_after")}: ${F.qty(L, x.it, Math.max(0, (s.stock[x.it.id] ?? 0) - x.qty))}` })) });
      pend({ drafts: xs.map((x) => ({ kind: "loss", data: { itemId: x.it.id, qty: x.qty, why } })), items: refs });
      return R.build();
    }
    case "loss.list": {
      if (ent.back) {
        const xs = K.toReturn(s).filter((x) => !ent.payee?.id || x.supplier.id === ent.payee.id);
        const n = xs.reduce((a, x) => a + x.lines.length, 0);
        const total = xs.reduce((a, x) => a + x.total, 0);
        Object.assign(R.facts, { count: n, total });
        if (!n) return R.say("back_none").ask(tr("f_expiry"), tr("f_loss")).build();
        R.say("back_list", { count: n, total: F.rupees(total) });
        const visit = K.nextVisit(s, xs[0].supplier);
        if (xs[0].supplier.days.length) R.say("back_when", (l) => ({ supplier: F.supplierName(l, xs[0].supplier), when: F.when(l, s, visit.date) }));
        for (const x of xs.slice(0, 3)) R.card({ kind: "rows", title: F.supplierName(L, x.supplier), rows: x.lines.slice(0, 6).map((y) => ({ label: F.itemName(L, y.item), sub: `${F.qty(L, y.item, y.qty)}, ${tr(`l_why_${y.why}` as Key).toLowerCase()}`, value: F.rupees(y.worth) })) });
        return R.how("why_loss", [], []).ask(tr("f_expiry"), tr("f_loss")).build();
      }
      const r = K.rangeOf(s, past, "this_month");
      const x = K.lossesIn(s, r);
      R.facts.total = x.total;
      if (!x.list.length) return R.say("loss_none", (l) => ({ range: F.rangeText(l, r) })).ask(tr("f_expiry"), tr("f_profit")).build();
      R.say("loss_list", (l) => ({ range: F.rangeText(l, r), total: F.rupees(x.total) }));
      R.card({ kind: "rows", title: tr("l_losses"), rows: x.list.slice(-6).reverse().map((y) => ({ label: F.itemName(L, y.item), sub: `${F.qty(L, y.item, y.qty)}, ${tr(`l_why_${y.why}` as Key).toLowerCase()}, ${F.dateText(L, y.date)}`, value: F.rupees(y.worth) })) });
      return R.how("why_loss", [{ label: tr("l_total"), value: F.rupees(x.total) }], []).ask(tr("f_returns"), tr("f_expiry"), tr("f_profit")).build();
    }
    case "expiry.add": {
      if (!refs.length) return ent.unknownItem ? d.chooseItem(ent.unknownItem, p.text) : d.needItem();
      const it = best(refs[0]);
      if (!ent.expires) {
        R.wait = { intent: "expiry.add", need: "date", items: [{ ...refs[0], ids: [it.id] }] };
        return R.say("exp_need", (l, sp) => ({ item: nm(l, sp, it) })).build();
      }
      const on = ent.expires;
      const known = s.stockInfo[it.id]?.known;
      const qty = refs[0].qty ?? (known ? s.stock[it.id] : undefined);
      const left = qty === undefined ? undefined : Math.max(0, Math.round(qty - K.rateOf(s, it.id) * diffDays(on, s.today)));
      R.say("exp_done", (l, sp) => ({ item: nm(l, sp, it), date: F.dateText(l, on) }));
      if (left) R.say("exp_unsold", (l) => ({ qty: F.qty(l, it, left) }));
      else if (left === 0) R.say("exp_fine");
      R.facts.days = diffDays(on, s.today);
      pend({ drafts: [{ kind: "expiry", data: { itemId: it.id, qty: refs[0].qty, on } }], auto: true, items: refs });
      return R.ask(tr("f_expiry"), tr("f_stock_item", { item: F.itemName(L, it) })).build();
    }
    case "expiry.list": {
      const xs = K.expiring(s).filter((x) => !refs.length || refs.some((r) => r.ids.includes(x.item.id)));
      R.facts.count = xs.length;
      if (!xs.length) return R.say("exp_none").card({ kind: "examples", items: [tr("f_expiry_add", { item: F.itemName(L, dated(s)) })] }).build();
      const x = xs[0];
      if (x.inDays < 0) R.say("exp_over", (l, sp) => ({ item: nm(l, sp, x.item), date: F.dateText(l, x.on) }));
      else R.say("exp_list", (l, sp) => ({ count: xs.length, item: nm(l, sp, x.item), when: dayWords(l, s, x.on) }));
      if (x.inDays >= 0 && x.unsold) R.say("exp_unsold", (l) => ({ qty: F.qty(l, x.item, x.unsold) }));
      R.card({ kind: "rows", title: tr("l_expiry"), rows: xs.slice(0, 8).map((y) => ({ label: F.itemName(L, y.item), sub: y.unsold ? tr("l_unsold", { qty: F.qty(L, y.item, y.unsold) }) : y.qty !== undefined ? `${tr("l_on_shelf")}: ${F.qty(L, y.item, y.qty)}` : undefined, value: F.dateText(L, y.on), tone: y.inDays < 0 ? "bad" : y.unsold ? "warn" : undefined, ask: tr("f_stock_item", { item: F.itemName(L, y.item) }) })) });
      return R.how("why_expiry", xs.slice(0, 4).map((y) => ({ label: F.itemName(L, y.item), value: `${F.qty(L, y.item, K.rateOf(s, y.item.id))} ${tr("l_per_day").toLowerCase()}` })), []).ask(tr("f_returns"), tr("f_low")).build();
    }

    /* ── the helper, and money for home ── */
    case "staff.add": {
      const name = ent.staff ?? tr("l_helper");
      if (!ent.money) {
        R.wait = { intent: "staff.add", need: "amount", ent: { staff: ent.staff, pay: ent.pay } };
        return R.say("udhaar_need_amount", { name }).build();
      }
      const amount = Math.round(ent.money);
      const pay = ent.pay ?? "advance";
      R.facts.amount = amount;
      R.say("staff_add", (l) => ({ amount: F.rupees(amount), name: ent.staff ?? t(l, "l_helper"), pay: t(l, pay === "salary" ? "pay_salary" : "pay_advance") }));
      R.card({ kind: "confirm", rows: [{ label: name, sub: capital(L, tr(pay === "salary" ? "pay_salary" : "pay_advance")), value: F.rupees(amount) }] });
      pend({ drafts: [{ kind: "staff", data: { name, amount, pay } }], note: { name } });
      return R.build();
    }
    case "staff.leave": {
      const name = ent.staff ?? tr("l_helper");
      const leave = ent.leave ?? 1;
      const day = date?.cue === "yesterday" ? addDays(s.today, -1) : undefined;
      const had = K.staffIn(s, K.rangeOf(s, { cue: "this_month" })).find((x) => x.name.toLowerCase() === name.toLowerCase())?.leave ?? 0;
      R.facts.days = had + leave;
      R.say("staff_off", (l) => ({ name: ent.staff ?? t(l, "l_helper"), days: had + leave }));
      pend({ drafts: [{ kind: "staff", data: { name, leave }, day }], auto: true, note: { name } });
      return R.ask(tr("f_staff")).build();
    }
    case "staff.list": {
      const r = K.rangeOf(s, past, "this_month");
      const all = K.staffIn(s, r);
      const xs = ent.staff ? all.filter((x) => x.name.toLowerCase() === ent.staff!.toLowerCase()) : all;
      if (!xs.length) return R.say("staff_none").card({ kind: "examples", items: [tr("f_staff_add")] }).build();
      const paid = xs.reduce((a, x) => a + x.advance + x.salary, 0);
      const days = xs.reduce((a, x) => a + x.leave, 0);
      Object.assign(R.facts, { paid, days });
      if (xs.length === 1) R.say("staff_one", { name: xs[0].name, paid: F.rupees(paid), days });
      else R.say("staff_all", { paid: F.rupees(paid), days });
      const log = xs.flatMap((x) => x.log.map((e) => ({ ...e, name: x.name }))).sort((a, b) => (a.date < b.date ? 1 : -1));
      R.card({ kind: "rows", title: xs.length === 1 ? xs[0].name : tr("l_helper"), rows: log.slice(0, 6).map((e) => ({ label: F.dateText(L, e.date), sub: xs.length > 1 ? e.name : capital(L, e.amount ? tr(e.pay === "salary" ? "pay_salary" : "pay_advance") : tr("l_day_off")), value: e.amount ? F.rupees(e.amount) : tr("l_days", { n: e.leave ?? 1 }) })) });
      return R.how("why_staff", [{ label: tr("l_total"), value: F.rupees(paid) }], []).ask(tr("f_expenses"), tr("f_profit")).build();
    }
    case "home.take": {
      if (!ent.money) {
        R.wait = { intent: "home.take", need: "amount", ent: { home: true } };
        return R.say("home_add", { amount: "₹?" }).build();
      }
      const amount = Math.round(ent.money);
      R.facts.amount = amount;
      R.say("home_add", { amount: F.rupees(amount) });
      R.card({ kind: "confirm", rows: [{ label: tr("l_home"), value: F.rupees(amount) }] });
      pend({ drafts: [{ kind: "expense", data: { what: tr("l_home"), amount, home: true } }] });
      return R.build();
    }

    /* ── how the shop is doing ── */
    case "profit": {
      const r = K.rangeOf(s, past, "this_month");
      const x = K.profitOf(s, r);
      Object.assign(R.facts, { net: x.net, sales: x.sales, cost: x.cost });
      if (x.sales <= 0) return R.say("profit_none", (l) => ({ range: F.rangeText(l, r) })).ask(tr("f_close"), tr("f_sales_yday")).build();
      if (ent.top && x.own && x.top.length) {
        R.say("profit_top", (l, sp) => ({ item: nm(l, sp, x.top[0].item), range: F.rangeText(l, r), amount: F.rupees(x.top[0].earned) }));
        R.card({ kind: "rows", title: tr("l_earns"), rows: x.top.map((y) => ({ label: F.itemName(L, y.item), sub: `${tr("l_margin")} ${F.percent(y.item.price > 0 ? (y.item.price - y.item.cost) / y.item.price : 0)}`, value: F.rupees(y.earned), ask: tr("f_price_item", { item: F.itemName(L, y.item) }) })) });
        return R.how("why_profit", [], []).ask(tr("f_profit"), tr("f_slow"), tr("f_stuck")).build();
      }
      R.say(x.net >= 0 ? "profit" : "profit_minus", (l) => ({ range: F.rangeText(l, r), profit: F.rupees(Math.abs(x.net)) }));
      R.say("profit_how", { sales: F.rupees(x.sales), cost: F.rupees(x.cost), spent: F.rupees(x.spent + x.staff + x.lost) });
      if (!x.own) R.say("profit_typical");
      if (x.home > 0) R.say("profit_home", { home: F.rupees(x.home) });
      const less = (n: number) => `−${F.rupees(n)}`;
      const rows: Row[] = [
        { label: tr("l_sales"), value: F.rupees(x.sales) },
        { label: tr("l_goods_cost"), value: less(x.cost) },
        ...(x.spent ? [{ label: tr("l_expenses"), value: less(x.spent), ask: tr("f_expenses") }] : []),
        ...(x.staff ? [{ label: tr("l_helper_pay"), value: less(x.staff), ask: tr("f_staff") }] : []),
        ...(x.lost ? [{ label: tr("l_lost_goods"), value: less(x.lost), ask: tr("f_loss") }] : []),
      ];
      R.card({ kind: "slip", rows, total: { label: tr("l_profit"), value: F.rupees(x.net), tone: x.net >= 0 ? "good" : "bad" } });
      R.how("why_profit", [{ label: tr("l_margin"), value: F.percent(x.margin) }, ...(x.home ? [{ label: tr("l_home"), value: F.rupees(x.home) }] : [])], [{ label: tr("l_earns"), rows: x.top.slice(0, 5).map((y) => ({ label: F.itemName(L, y.item), value: F.rupees(y.earned) })) }]);
      return R.ask(x.own && tr("f_profit_top"), tr("f_expenses"), tr("f_stuck")).build();
    }
    case "shop.health": {
      const r = K.rangeOf(s, { cue: "this_month" });
      const a = K.salesTotal(s, r);
      const pct = a.base?.pct;
      if (pct === undefined) R.say("health_new");
      else R.say(Math.abs(pct) < 0.03 ? "health_same" : pct > 0 ? "health_up" : "health_down", { pct: F.percent(pct) });
      const x = K.profitOf(s, r);
      const udhaar = K.owing(s).reduce((b, v) => b + v.balance, 0);
      const owe = K.owed(s);
      const pay = owe.reduce((b, v) => b + v.balance, 0);
      const stuck = K.stuckMoney(s);
      const gone = K.lapsedCustomers(s).length;
      const top = K.decisions(s, L)[0];
      if (top) R.say("health_first", (l) => ({ what: titleOf(s, l, top) }));
      Object.assign(R.facts, { total: a.total, net: x.net, udhaar, owe: pay, stuck: stuck.total });
      const rows: Row[] = [
        { label: tr("l_sales"), sub: capital(L, F.rangeText(L, r)), value: F.rupees(a.total), tone: pct === undefined || Math.abs(pct) < 0.03 ? undefined : pct > 0 ? "good" : "warn", ask: tr("f_compare") },
        ...(x.sales > 0 ? [{ label: tr("l_profit"), value: F.rupees(x.net), ask: tr("f_profit") }] : []),
        { label: tr("l_to_get"), value: F.rupees(udhaar), ask: tr("f_udhaar") },
        { label: tr("l_to_pay"), value: F.rupees(pay), tone: owe.some((v) => v.since) ? "warn" : undefined, ask: tr("f_owe") },
        ...(stuck.total > 0 ? [{ label: tr("l_stuck"), value: F.rupees(stuck.total), ask: tr("f_stuck") }] : []),
        ...(gone ? [{ label: tr("l_gone_quiet"), value: String(gone), tone: "warn" as Tone, ask: tr("f_lapsed") }] : []),
      ];
      return R.card({ kind: "rows", rows }).how("why_health", [], []).ask(tr("f_profit"), tr("f_stuck"), tr("f_brief")).build();
    }
    case "shop.stuck": {
      /* "Dukaan mein kitne ka maal hai?" */
      if (ent.tally === "worth") {
        const on = s.items
          .filter((i) => !i.service && s.stockInfo[i.id]?.known && (s.stock[i.id] ?? 0) > 0)
          .map((item) => ({ item, qty: s.stock[item.id], worth: s.stock[item.id] * item.cost }))
          .sort((a, b) => b.worth - a.worth);
        const worth = Math.round(on.reduce((a, y) => a + y.worth, 0));
        const left = s.items.filter((i) => !i.service && !s.stockInfo[i.id]?.known).length;
        Object.assign(R.facts, { total: worth, count: on.length });
        if (!on.length) return R.say("worth_none").ask(tr("f_low"), tr("f_sales_today")).build();
        R.say("worth", { worth: F.rupees(worth), sell: F.rupees(Math.round(on.reduce((a, y) => a + y.qty * y.item.price, 0))) });
        if (left) R.say("worth_left", { n: left });
        if (!s.sample && on.some((y) => !y.item.costKnown)) R.say("worth_guess");
        R.card({ kind: "rows", title: tr("l_most_in"), rows: on.slice(0, 5).map((y) => ({ label: F.itemName(L, y.item), sub: F.qty(L, y.item, y.qty), value: F.rupees(Math.round(y.worth)), ask: tr("f_stock_item", { item: F.itemName(L, y.item) }) })), more: on.length > 5 ? tr("l_more", { n: on.length - 5 }) : undefined });
        return R.ask(tr("f_slow"), tr("f_stuck"), tr("f_low")).build();
      }
      const x = K.stuckMoney(s);
      Object.assign(R.facts, { total: x.total, stock: x.stock, udhaar: x.udhaar });
      if (x.total <= 0) return R.say("stuck_none").ask(tr("f_slow"), tr("f_udhaar")).build();
      R.say(x.udhaar <= 0 ? "stuck_goods" : x.stock <= 0 ? "stuck_khata" : "stuck", { total: F.rupees(x.total), stock: F.rupees(x.stock), udhaar: F.rupees(x.udhaar) });
      const g = x.goods[0];
      if (g) R.say("stuck_item", (l, sp) => ({ item: nm(l, sp, g.item), qty: F.qty(l, g.item, g.qty), days: coverText(l, g.days) }));
      if (g) R.card({ kind: "rows", title: tr("l_slow"), rows: x.goods.slice(0, 5).map((y) => ({ label: F.itemName(L, y.item), sub: `${F.qty(L, y.item, y.qty)}, ${tr("l_days", { n: coverText(L, y.days) })}`, value: F.rupees(y.worth), ask: tr("f_stock_item", { item: F.itemName(L, y.item) }) })), more: x.goods.length > 5 ? tr("l_more", { n: x.goods.length - 5 }) : undefined });
      if (x.old.length) R.card({ kind: "rows", title: tr("l_old_udhaar"), rows: x.old.slice(0, 4).map((y) => ({ label: who(L, y.account), sub: tr("l_days", { n: y.account.ageDays }), value: F.rupees(y.amount), ask: tr("f_remind", { name: who(L, y.account) }) })), more: x.old.length > 4 ? tr("l_more", { n: x.old.length - 4 }) : undefined });
      return R.how("why_stuck", [], []).ask(tr("f_slow"), tr("f_returns"), tr("f_udhaar")).build();
    }
    case "shop.quiet": {
      const q = K.quietDay(s);
      const day = (l: FullLang) => F.dayName(l, s.today);
      if (!q.base) R.say("quiet_new");
      else R.say(Math.abs(q.base.pct) < 0.05 ? "quiet_same" : q.base.pct < 0 ? "quiet_yes" : "quiet_no", (l) => ({ pct: F.percent(q.base!.pct), day: day(l) }));
      if (q.base) R.facts.pct = Math.round(q.base.pct * 100);
      if (q.out.length) R.say("quiet_out", (l, sp) => ({ items: itemList(l, sp, s, q.out.map((x) => x.item.id)), n: q.out.length }));
      if (q.gone.length) R.say("quiet_people", (l) => ({ count: q.gone.length, name: who(l, q.gone[0].c) }));
      if (q.monthEnd) R.say("quiet_monthend");
      R.say("quiet_books");
      const rows: Row[] = [
        ...(q.base ? [{ label: capital(L, F.rangeText(L, q.today.range)), value: F.rupees(q.today.total) }, { label: capital(L, t(L, "base_usual", { day: day(L) })), value: F.rupees(q.base.total) }] : []),
        ...q.out.map((x) => ({ label: F.itemName(L, x.item), value: tr("l_soldout"), tone: "bad" as Tone, ask: tr("f_stock_item", { item: F.itemName(L, x.item) }) })),
      ];
      return R.card(rows.length > 0 && { kind: "rows", rows }).ask(tr("f_lapsed"), tr("f_low"), tr("f_compare")).build();
    }
    case "shop.rivals": {
      const since = addDays(s.today, -30);
      const came = new Set(s.visits.filter((v) => v.date >= since).map((v) => v.customerId)).size;
      const trust = K.owing(s).reduce((a, v) => a + v.balance, 0);
      const gone = K.lapsedCustomers(s);
      const asked = K.askedFor(s);
      const label = (a: (typeof asked)[number]) => (a.itemId && s.byId[a.itemId] ? F.itemName(L, s.byId[a.itemId]) : a.word);
      R.say("rivals");
      if (gone.length) R.say("rivals_call", (l) => ({ name: who(l, gone[0].c) }));
      if (asked.length) R.say("rivals_keep", (l) => ({ item: asked[0].itemId && s.byId[asked[0].itemId] ? F.itemName(l, s.byId[asked[0].itemId]) : asked[0].word }));
      R.facts.count = came;
      const rows: Row[] = [
        ...(came ? [{ label: tr("l_came_month"), value: String(came) }] : []),
        ...(trust ? [{ label: tr("l_trusted"), value: F.rupees(trust), ask: tr("f_udhaar") }] : []),
        ...(gone.length ? [{ label: tr("l_gone_quiet"), value: String(gone.length), tone: "warn" as Tone, ask: tr("f_lapsed") }] : []),
        ...(asked.length ? [{ label: tr("l_asked"), value: asked.slice(0, 3).map(label).join(", ") }] : []),
      ];
      return R.card(rows.length > 0 && { kind: "rows", rows }).ask(gone.length > 0 && tr("f_message", { name: who(L, gone[0].c) }), tr("f_lapsed"), tr("f_low")).build();
    }
    default:
      return undefined;
  }
}

/** Set by respond.ts, which knows the words for every kind of job. */
let titleOf: (s: ShopData, l: FullLang, d: K.Decision) => string = () => "";
export const useTitles = (f: typeof titleOf) => (titleOf = f);

const firstOfNext = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`;
};
/** Something with a short life, for an example. */
const dated = (s: ShopData) => s.items.find((i) => !i.service && /bread|milk|dairy|biscuit|snack|bakery|otc|pharma|tablet/i.test(`${i.cat} ${i.group ?? ""}`)) ?? s.items[0];

function dueRow(s: ShopData, L: FullLang, e: ShopData["dues"][number]): Row {
  return { label: F.dateText(L, e.date), sub: e.amount > 0 ? (e.due ? `${t(L, "l_bill_from")}, ${dayWords(L, s, e.due)}` : t(L, "l_bill_from")) : t(L, "l_paid_out"), value: e.amount > 0 ? F.rupees(e.amount) : `−${F.rupees(-e.amount)}`, tone: e.amount > 0 ? undefined : "good" };
}

/** Open notes with a tick beside each. */
export function notesCard(s: ShopData, L: FullLang, xs: Note[]) {
  const KIND: Record<Note["kind"], Key> = { todo: "l_todo", promise: "l_promise", keep: "l_keep" };
  return {
    kind: "rows" as const,
    title: t(L, "l_notes"),
    rows: xs.slice(0, 8).map((n): Row => ({ label: noteTitle(s, L, n), sub: `${t(L, KIND[n.kind])}, ${n.on ? dayWords(L, s, n.on, n.at) : t(L, "l_anytime").toLowerCase()}`, tone: n.on && n.on < s.today ? "warn" : undefined, tick: [{ kind: "noted", data: { id: n.id, status: "done" } }] })),
    more: xs.length > 8 ? t(L, "l_more", { n: xs.length - 8 }) : undefined,
  };
}

/* ───────── sums ───────── */

const round = (n: number, to = 1) => Math.round(n / to) * to;
/** Loose goods by weight, the way a scale shows them. */
function weight(l: FullLang, it: Item, n: number): string {
  if (n >= 1) return F.qty(l, it, n);
  if (it.unit === "kg") return t(l, "u_g", { n: round(n * 1000, 5) });
  if (it.unit === "l") return t(l, "u_ml", { n: round(n * 1000, 5) });
  return it.unit === "m" ? t(l, "u_cm", { n: round(n * 100) }) : F.qty(l, it, n);
}

function slip({ s, L, R, tr }: Desk, q: Sum): Answer {
  const rs = F.rupees;
  switch (q.kind) {
    case "change": {
      const back = Math.round((q.given - q.bill) * 100) / 100;
      Object.assign(R.facts, { change: back, bill: q.bill });
      if (back > 0) R.say("sum_change", { change: rs(back) });
      else if (back < 0) R.say("sum_short", { short: rs(-back) });
      else R.say("sum_even");
      const goods = (q.goods ?? []).map((g): Row => ({ label: F.itemName(L, s.byId[g.itemId]), sub: `${F.qty(L, s.byId[g.itemId], g.qty)} × ${rs(s.byId[g.itemId].price)}`, value: rs(g.qty * s.byId[g.itemId].price) }));
      R.card({ kind: "slip", rows: [...goods, { label: tr("l_bill"), value: rs(q.bill) }, { label: tr("l_they_gave"), value: rs(q.given) }], total: { label: tr(back < 0 ? "l_short" : "l_give_back"), value: rs(Math.abs(back)), tone: back < 0 ? "warn" : "good" }, notes: back > 0 ? notesFor(back) : undefined });
      return R.build();
    }
    case "total": {
      R.facts.total = q.value;
      R.say("sum_total", { value: F.num(q.value) });
      return R.card({ kind: "slip", rows: [{ label: q.parts }], total: { label: tr("l_total"), value: F.num(q.value) } }).build();
    }
    case "worth": {
      const it = s.byId[q.itemId];
      const loose = it.unit === "kg" || it.unit === "l" || it.unit === "m";
      const n = q.amount / it.price;
      R.facts.qty = loose ? Math.round(n * 1000) / 1000 : Math.floor(n + 1e-9);
      if (!loose && n < 1) R.say("sum_toolittle", (l, sp) => ({ item: nm(l, sp, it), unit: F.unitWord(l, it), price: rs(it.price), amount: rs(q.amount) }));
      else {
        const whole = loose ? n : Math.floor(n + 1e-9);
        R.say("sum_worth", (l, sp) => ({ amount: rs(q.amount), item: nm(l, sp, it), qty: loose ? weight(l, it, n) : F.qty(l, it, whole) }));
        const rest = loose ? 0 : Math.round((q.amount - whole * it.price) * 100) / 100;
        if (rest > 0) R.say("sum_rest", { rest: rs(rest) });
      }
      return R.card({ kind: "slip", rows: [{ label: F.itemName(L, it), value: rs(it.price), sub: F.unitName(L, it) }], total: { label: rs(q.amount), value: loose ? weight(L, it, n) : F.qty(L, it, Math.floor(n + 1e-9)) } }).ask(tr("f_price_item", { item: F.itemName(L, it) }), tr("f_stock_item", { item: F.itemName(L, it) })).build();
    }
    case "margin": {
      const earn = q.sell - q.buy;
      const pct = q.sell > 0 ? earn / q.sell : 0;
      Object.assign(R.facts, { earn, pct: Math.round(pct * 100) });
      R.say(earn < 0 ? "sum_lossy" : "sum_margin", { earn: rs(Math.abs(earn)), pct: F.percent(pct) });
      return R.card({ kind: "slip", rows: [{ label: tr("l_buy"), value: rs(q.buy) }, { label: tr("l_price"), value: rs(q.sell) }], total: { label: tr("l_margin"), value: `${rs(earn)} (${F.percent(pct)})`, tone: earn < 0 ? "bad" : "good" } }).build();
    }
    case "sell": {
      const exact = q.buy * (1 + q.pct / 100);
      const price = exact >= 20 ? Math.round(exact) : round(exact, 0.5);
      R.facts.price = price;
      R.say("sum_sell", { price: rs(price), pct: `${q.pct}%` });
      const it = q.itemId ? s.byId[q.itemId] : undefined;
      return R.card({ kind: "slip", rows: [{ label: it ? F.itemName(L, it) : tr("l_buy"), value: rs(q.buy), sub: it && tr("l_buy") }, { label: `${q.pct}%`, value: `+${rs(price - q.buy)}` }], total: { label: tr("l_price"), value: rs(price) } }).build();
    }
    case "each": {
      const each = Math.round((q.total / q.qty) * 100) / 100;
      R.facts.each = each;
      const unit = (l: FullLang) => t(l, `unit_${q.unit && q.unit !== "g" ? q.unit : "pc"}` as Key);
      R.say("sum_each", (l) => ({ each: rs(each), unit: unit(l) }));
      return R.card({ kind: "slip", rows: [{ label: tr("l_total"), value: rs(q.total) }, { label: `÷ ${F.num(q.qty)}`, value: unit(L) }], total: { label: tr("l_each"), value: rs(each) } }).build();
    }
    case "free": {
      const it = q.itemId ? s.byId[q.itemId] : undefined;
      const price = q.price ?? it?.cost;
      const pct = q.free / (q.buy + q.free);
      R.facts.pct = Math.round(pct * 100);
      if (!price) return R.say("sum_free_plain", { buy: q.buy, free: q.free, pct: F.percent(pct) }).build();
      const each = Math.round(((price * q.buy) / (q.buy + q.free)) * 100) / 100;
      R.facts.each = each;
      R.say("sum_free", { buy: q.buy, free: q.free, pct: F.percent(pct), each: rs(each) });
      return R.card({ kind: "slip", rows: [{ label: it ? F.itemName(L, it) : tr("l_buy"), value: rs(price), sub: it && tr("l_buy") }, { label: `${q.buy} + ${q.free}`, value: `−${F.percent(pct)}` }], total: { label: tr("l_each"), value: rs(each), tone: "good" } }).build();
    }
    case "off": {
      const value = Math.round(q.amount * (1 - q.pct / 100) * 100) / 100;
      R.facts.value = value;
      R.say("sum_off", { pct: `${q.pct}%`, amount: rs(q.amount), value: rs(value) });
      return R.card({ kind: "slip", rows: [{ label: q.itemId ? F.itemName(L, s.byId[q.itemId]) : tr("l_total"), value: rs(q.amount) }, { label: `${tr("l_off")} ${q.pct}%`, value: `−${rs(q.amount - value)}` }], total: { label: tr("l_total"), value: rs(value) } }).build();
    }
  }
}

/* ───────── once it is saved ───────── */

export function ownerSaved(pend: Pending, s: ShopData, L: FullLang, R: Reply): Answer | undefined {
  const tr = (k: Key, v: Params = {}) => t(L, k, v);
  const d = pend.drafts[pend.drafts.length - 1];
  const month = K.rangeOf(s, { cue: "this_month" });
  switch (pend.intent) {
    case "note.add": {
      if (d.kind !== "note") return undefined;
      const n = d.data;
      if (n.on) R.say("note_done", (l, sp) => ({ what: noteTitle(s, l, n, sp), when: dayWords(l, s, n.on!, n.at) }));
      else R.say("note_open", (l, sp) => ({ what: noteTitle(s, l, n, sp) }));
      return R.ask(tr("f_notes")).build();
    }
    case "note.done": {
      if (d.kind !== "noted") return undefined;
      const n = s.notes.find((x) => x.id === d.data.id);
      return R.say("note_off", (l, sp) => ({ what: n ? noteTitle(s, l, n, sp) : "" })).ask(K.openNotes(s).length > 0 && tr("f_notes")).build();
    }
    case "owe.add":
    case "owe.pay": {
      const id = pend.note?.supplier ?? (d.kind === "owe" ? d.data.supplierId : "");
      const bal = K.dueOf(s, id)?.balance ?? 0;
      R.facts.balance = bal;
      R.say(pend.intent === "owe.add" ? "owe_add_done" : bal > 0 ? "owe_pay_done" : "owe_pay_clear", (l) => ({ supplier: supplierOf(l, s, id), balance: F.rupees(bal) }));
      return R.ask(tr("f_owe"), tr("f_udhaar")).build();
    }
    case "loss.add": {
      if (d.kind !== "loss") return undefined;
      const it = s.byId[d.data.itemId];
      const total = K.lossesIn(s, month).total;
      R.facts.qty = s.stock[it.id];
      R.say("loss_done", (l, sp) => ({ item: nm(l, sp, it), qty: F.qty(l, it, Math.max(0, s.stock[it.id] ?? 0)) }));
      if (d.data.why !== "home") R.say("loss_month", { total: F.rupees(total) });
      return R.ask(d.data.why !== "home" && d.data.why !== "stolen" && tr("f_returns"), d.data.why !== "home" && tr("f_loss"), tr("f_low")).build();
    }
    case "expiry.add": {
      if (d.kind !== "expiry") return undefined;
      const { itemId, on } = d.data;
      const it = s.byId[itemId];
      R.say("exp_done", (l, sp) => ({ item: nm(l, sp, it), date: F.dateText(l, on) }));
      const lot = K.expiring(s, 400).find((x) => x.item.id === itemId && x.on === on);
      if (lot?.qty !== undefined) R.say(lot.unsold ? "exp_unsold" : "exp_fine", (l) => ({ qty: F.qty(l, it, lot.unsold) }));
      return R.ask(tr("f_expiry")).build();
    }
    case "staff.add":
    case "staff.leave": {
      if (d.kind !== "staff") return undefined;
      const x = K.staffIn(s, month).find((y) => y.name.toLowerCase() === d.data.name.toLowerCase());
      const total = (x?.advance ?? 0) + (x?.salary ?? 0);
      R.facts.total = total;
      if (pend.intent === "staff.add") R.say("staff_done", { name: d.data.name, total: F.rupees(total) });
      else R.say("staff_off", { name: d.data.name, days: x?.leave ?? 1 });
      return R.ask(tr("f_staff")).build();
    }
    case "home.take": {
      const total = K.profitOf(s, month).home;
      R.facts.total = total;
      return R.say("home_done", { total: F.rupees(total) }).ask(tr("f_profit"), tr("f_home")).build();
    }
    case "many": {
      const open = pend.lines?.filter((x) => !x.drafts.length) ?? [];
      const count = (pend.lines?.length ?? pend.drafts.length) - open.length;
      R.facts.count = count;
      R.say(count === 1 ? "sheet_done_one" : "sheet_done", { count });
      // What wasn't clear has not been written, and must not go unnoticed.
      if (open.length) {
        const [x] = open;
        R.say("sheet_left", (_l, sp) => ({ n: open.length, what: x.label, need: (sp && x.aloud) || x.need || "" }));
        R.card(!!x.options && { kind: "choose", options: x.options });
      }
      const closed = pend.drafts.some((x) => x.kind === "close" && !x.day);
      if (closed) {
        const a = K.salesTotal(s, K.rangeOf(s, undefined));
        R.facts.total = a.total;
        R.say("close_done", { total: F.rupees(a.total) });
      }
      const kinds = new Set(pend.drafts.map((x) => x.kind));
      return R.ask(kinds.has("credit") && tr("f_udhaar"), kinds.has("owe") && tr("f_owe"), (kinds.has("soldout") || closed) && tr("f_reorder"), kinds.has("note") && tr("f_notes"), tr("f_sales_today")).build();
    }
    default:
      return undefined;
  }
}
