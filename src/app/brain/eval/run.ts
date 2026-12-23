/* Scores the assistant on real phrasings, and re-adds the money it reports straight from the
   records so a wrong total cannot hide. Run with `npm run eval`. The shops are shared out
   between a few workers, so it takes seconds. */
// @ts-ignore: the app has no Node types, and only this script needs them.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { buildShop, newSeed } from "../../data/generate.ts";
import { toEntry, type Draft, type Entry } from "../../data/ledger.ts";
import { PACKS } from "../../data/packs/index.ts";
import { addDays } from "../../data/dates.ts";
import { FULL_LANGS, type FullLang, type LangCode, type ShopData, type ShopTypeId } from "../../data/types.ts";
import * as F from "../format.ts";
import { ask, contextAfterSave, saved, type Answer, type Context, type Parse } from "../index.ts";
import { accountOf, accounts, rangeOf, salesTotal } from "../skills.ts";
import { learn } from "../model.ts";
import { openers } from "../openers.ts";
import { CASES, TALKS } from "./cases.ts";
import { HELDOUT } from "./heldout.ts";
import { UNSEEN } from "./unseen.ts";
import { FRESH } from "./fresh.ts";
import { FINAL } from "./final.ts";
import { ALERTS } from "./alerts.ts";
import { COUNTS } from "./counts.ts";
import { BREATHS, DESK, HURRIED } from "./desk.ts";
import { EITHER, GAVE, GOT, NAMES, SAID, WHICH_WAY } from "./direction.ts";
import { GOODS } from "./goods.ts";
import { NEW_GOODS } from "./newgoods.ts";
import { PEOPLE } from "./people.ts";
import { AND_MORE, BESIDE, BILLED, SETTLED, PAID_BILL, FIRST_DAY, PARTS, SUPPLIER, TAKINGS, TOOK, UNNAMED, WHICH, WHOSE } from "./which.ts";
import { REPLIES } from "./replies.ts";
import { SPENDING, SPENDING_LATER } from "./spending.ts";
import { toItem } from "../../data/imports.ts";

const BUILT = [...CASES, ...HELDOUT, ...UNSEEN, ...FRESH];

const NOW = new Date("2026-12-22T17:30:00");
declare const process: { argv: string[]; exitCode?: number };
const verbose = process.argv.includes("--all");
if (!isMainThread) await learn();
const TEAMS: ShopTypeId[][] = [["kirana"], ["stationery", "medical", "hardware", "mobile"], ["bakery", "dairy", "fruitveg", "general"]];
const mine: ShopTypeId[] = isMainThread ? [] : TEAMS[workerData.team];
const shops = new Map<string, ShopData>();
const shop = (t: ShopTypeId) => {
  let s = shops.get(t);
  if (!s) shops.set(t, (s = buildShop(newSeed(t, true, NOW), NOW)));
  return s;
};

type Miss = { lang: string; shop: string; text: string; why: string };
const misses: Miss[] = [];
const score: Record<string, { n: number; intent: number; ents: number; ent: number; lang: number }> = {};
const row = (k: string) => (score[k] ??= { n: 0, intent: 0, ents: 0, ent: 0, lang: 0 });
const times: number[] = [];
let formed = 0;
let formedOk = 0;

function check(p: Parse, want: Record<string, string>, a?: Answer): string[] {
  const bad: string[] = [];
  const top = p.ent.items[0];
  for (const [k, v] of Object.entries(want)) {
    let ok = false;
    let got: unknown;
    if (k === "item") (got = p.ent.items.map((x) => x.ids.join("/")).join(" ")), (ok = p.ent.items.some((x) => x.ids[0] === v || x.ids.includes(v)));
    else if (k === "items") (got = p.ent.items.map((x) => x.ids[0]).join(",")), (ok = v.split(",").every((id) => p.ent.items.some((x) => x.ids.includes(id))));
    else if (k === "cust") (got = p.ent.customer?.id), (ok = got === v || (v === "" && !got));
    else if (k === "amt") (got = p.ent.money), (ok = got === Number(v));
    else if (k === "qty") (got = top?.qty ?? p.ent.items.find((x) => x.qty !== undefined)?.qty), (ok = p.ent.items.some((x) => x.qty === Number(v)));
    else if (k === "date") (got = p.ent.date?.cue), (ok = got === v || (v === "today" && !got));
    else if (k === "sup") (got = p.ent.supplier), (ok = got === v);
    else if (k === "lang") (got = p.ent.lang), (ok = got === v);
    else if (k === "payee") (got = p.ent.payee?.id ?? p.ent.payee?.name), (ok = got === v);
    else if (k === "on") (got = p.ent.note?.on ?? p.ent.expires ?? p.ent.due), (ok = got === v);
    else if (k === "why") (got = p.ent.why), (ok = got === v);
    else if (k === "value") (got = a?.facts.change ?? a?.facts.each ?? a?.facts.value ?? a?.facts.price ?? a?.facts.total), (ok = got === Number(v));
    else if (k === "new") (got = p.ent.newName), (ok = got === v);
    else if (k === "unknown") (got = p.ent.unknownItem), (ok = String(got).toLowerCase() === v);
    if (!ok) bad.push(`${k}: wanted ${v}, got ${got ?? "nothing"}`);
  }
  return bad;
}

function grade(set: "tuned" | "unseen" | "desk", lang: LangCode, type: string, text: string, intent: string, want: Record<string, string>, p: Parse, a?: Answer) {
  const okI = p.intent === intent;
  const bad = check(p, want, a);
  for (const k of [`${set}/${lang}`, `${set}/all`]) {
    const r = row(k);
    r.n++;
    if (okI) r.intent++;
    r.ents += Object.keys(want).length;
    r.ent += Object.keys(want).length - bad.length;
  }
  if (!okI || bad.length) misses.push({ lang, shop: type, text: set === "tuned" ? text : `[${set}] ${text}`, why: [...(okI ? [] : [`wanted ${intent}, got ${p.intent} (${p.confidence.toFixed(2)})`]), ...bad].join("; ") });
}

/* 1. Single questions. */
for (const [set, c] of ([...BUILT.map((c) => ["tuned", c] as const), ...FINAL.map((c) => ["unseen", c] as const), ...DESK.map((c) => ["desk", c] as const)] as const).filter(([, c]) => mine.includes(c.shop))) {
  const s = shop(c.shop);
  const t0 = performance.now();
  const { parse: p, answer } = ask(c.text, s);
  times.push(performance.now() - t0);
  grade(set, c.lang, c.shop, c.text, c.intent, c.want, p, answer);
  if (p.lang === c.lang) row(`${set}/${c.lang}`).lang++, row(`${set}/all`).lang++;
  else if (p.intent !== "settings.lang") misses.push({ lang: c.lang, shop: c.shop, text: c.text, why: `read as ${p.lang}` });
  wellFormed(answer, c.text);
}

/* 2. Conversations. */
for (const t of TALKS.filter((x) => mine.includes(x.shop))) {
  const seed = newSeed(t.shop, true, NOW);
  let ctx: Context = {};
  let last: Answer | undefined;
  for (const [i, turn] of t.turns.entries()) {
    const s = buildShop(seed, NOW);
    const r = ask(turn.say, s, ctx, { last });
    const p = r.parse;
    // A message can take its item or person from the one before it.
    const seen: Parse = { ...p, ent: { ...p.ent } };
    if (!seen.ent.items.length && r.ctx.lastItems) seen.ent.items = [{ ids: r.ctx.lastItems, word: "", start: -1, end: -1, score: 1 }];
    if (!seen.ent.customer && r.ctx.lastCustomer) seen.ent.customer = { id: r.ctx.lastCustomer, word: "", score: 1, start: -1, end: -1 };
    if (seen.ent.money === undefined && r.answer.facts.amount) seen.ent.money = r.answer.facts.amount;
    grade("tuned", p.lang, t.shop, `${t.name} #${i + 1}: ${turn.say}`, turn.intent, turn.want ?? {}, seen);
    wellFormed(r.answer, turn.say);
    ctx = r.ctx;
    if (r.answer.effect?.type === "commit" && last?.pending) {
      for (const d of last.pending.drafts) seed.entries.push(toEntry(d, { shop: seed.id, device: "eval", by: "owner", today: s.today, now: new Date(NOW.getTime() + seed.entries.length * 1000) }));
      const after = buildShop(seed, NOW);
      const done = saved(last.pending, after, r.answer.lang);
      wellFormed(done, turn.say);
      ctx = contextAfterSave(ctx, last.pending);
    }
    last = r.answer;
  }
}

/* 3. Every suggested question must be understood, in every language and shop. */
let chips = 0;
let chipOk = 0;
const CHIP: [F.Key, string][] = [
  ["f_brief", "briefing"], ["f_sales_today", "sales.total"], ["f_sales_yday", "sales.total"], ["f_top", "sales.top"], ["f_slow", "sales.top"], ["f_compare", "sales.compare"],
  ["f_low", "stock.low"], ["f_reorder", "stock.reorder"], ["f_udhaar", "udhaar.list"], ["f_lapsed", "cust.lapsed"], ["f_payments", "pay.list"], ["f_check", "pay.check"],
  ["f_season", "stock.season"], ["f_why", "why"], ["f_help", "help"], ["f_close", "day.close"], ["f_undo", "undo.last"], ["f_log", "log.list"], ["f_log_helper", "log.list"], ["f_expenses", "expense.list"],
  ["f_remind", "udhaar.remind"], ["f_message", "udhaar.remind"], ["f_cust", "cust.info"], ["f_udhaar_of", "udhaar.get"], ["f_paid_ask", "udhaar.get"], ["f_spent_add", "expense.add"], ["f_sale_cash", "sale.record"], ["f_sale_upi", "sale.record"], ["f_stock_item", "stock.level"], ["f_price_item", "price.get"],
  ["f_paid", "udhaar.pay"], ["f_add_udhaar", "udhaar.add"], ["f_order_udhaar", "udhaar.add"], ["f_reorder_from", "stock.reorder"], ["f_check_amount", "pay.check"], ["f_example_count", "stock.count"],
  ["f_notes", "note.list"], ["f_note_add", "note.add"], ["f_owe", "owe.list"], ["f_owe_of", "owe.list"], ["f_owe_add", "owe.add"], ["f_owe_paid", "owe.pay"],
  ["f_profit", "profit"], ["f_profit_top", "profit"], ["f_stuck", "shop.stuck"], ["f_health", "shop.health"], ["f_quiet", "shop.quiet"],
  ["f_loss", "loss.list"], ["f_returns", "loss.list"], ["f_loss_add", "loss.add"], ["f_expiry", "expiry.list"], ["f_expiry_add", "expiry.add"],
  ["f_breath", "many"], ["f_rivals", "shop.rivals"], ["f_staff", "staff.list"], ["f_staff_add", "staff.add"], ["f_home", "expense.list"], ["f_home_add", "home.take"], ["f_change", "sum"], ["f_worth", "sum"],
];
const SPENT = ["k_power", "k_rent", "k_water", "k_gas", "k_phone", "k_tempo", "k_petrol", "k_tea", "k_labour", "k_repair", "k_clean", "k_packing", "k_licence"] as const;
for (const type of mine) {
  const s = shop(type);
  for (const L of FULL_LANGS) {
    for (const [key, intent] of CHIP) {
      const its = s.items.filter((x) => !x.service);
      const n = chips % its.length;
      const item = its[n];
      const c = s.customers[chips % s.customers.length];
      const sup = s.suppliers[chips % s.suppliers.length];
      const text = F.t(L, key, { item: F.itemName(L, item), name: F.personName(L, c), amount: "₹480", supplier: F.supplierName(L, sup), what: F.t(L, SPENT[chips % SPENT.length]) });
      const { parse: p, answer } = ask(text, s, { lang: L });
      wellFormed(answer, text);
      chips++;
      const bad: string[] = [];
      const got = answer.intent === "many" ? "many" : p.intent;
      if (got !== intent) bad.push(`wanted ${intent}, got ${got}`);
      if (text.includes(F.itemName(L, item)) && ["f_stock_item", "f_price_item", "f_example_count", "f_loss_add", "f_expiry_add", "f_worth"].includes(key) && p.ent.items[0]?.ids[0] !== item.id) bad.push(`item ${item.id}, got ${p.ent.items[0]?.ids.join("/")}`);
      if (["f_remind", "f_message", "f_cust", "f_udhaar_of", "f_paid", "f_add_udhaar"].includes(key) && p.ent.customer?.id !== c.id) bad.push(`person ${c.id}, got ${p.ent.customer?.id}`);
      if (["f_paid", "f_add_udhaar", "f_check_amount"].includes(key) && p.ent.money !== 480) bad.push(`amount 480, got ${p.ent.money}`);
      if (key === "f_reorder_from" && p.ent.supplier !== sup.id) bad.push(`supplier ${sup.id}, got ${p.ent.supplier}`);
      if (["f_owe_of", "f_owe_add", "f_owe_paid"].includes(key) && p.ent.payee?.id !== sup.id) bad.push(`supplier ${sup.id}, got ${p.ent.payee?.id ?? p.ent.payee?.name}`);
      if (["f_owe_add", "f_owe_paid"].includes(key) && p.ent.money !== 480) bad.push(`amount 480, got ${p.ent.money}`);
      if (p.lang !== L) bad.push(`read as ${p.lang}`);
      if (bad.length) misses.push({ lang: L, shop: type, text: `[chip ${key}] ${text}`, why: bad.join("; ") });
      else chipOk++;
    }
  }
}

/* 4. Every item in every pack is found by its own name. */
let names = 0;
let nameOk = 0;
for (const type of mine) {
  const s = shop(type);
  for (const L of FULL_LANGS as readonly FullLang[])
    for (const it of s.items) {
      names++;
      const text = F.t(L, "f_price_item", { item: F.itemName(L, it) });
      const { parse: p } = ask(text, s, { lang: L });
      if (p.ent.items[0]?.ids[0] === it.id && p.intent === "price.get") nameOk++;
      else misses.push({ lang: L, shop: type, text: `[name] ${text}`, why: `wanted ${it.id}, got ${p.intent} ${p.ent.items.map((x) => x.ids.join("/")).join(" ")}` });
    }
}

/* 5. Money re-added from the raw records, without skills.ts. */
let sums = 0;
let sumOk = 0;
const same = (what: string, got: number, want: number) => {
  sums++;
  if (Math.abs(got - want) < 0.51) sumOk++;
  else misses.push({ lang: "-", shop: "-", text: `[sum] ${what}`, why: `said ${got}, records say ${want}` });
};
for (const type of mine) {
  const s = shop(type);
  const days = (from: string, to: string) => [...s.days, s.todayRec].filter((d) => d.date >= from && d.date <= to);
  const total = (from: string, to: string) => days(from, to).reduce((a, d) => a + d.upi + d.cash + d.credit, 0);
  same(`${type} today`, ask("today's sales", s).answer.facts.total, total(s.today, s.today));
  same(`${type} yesterday`, ask("yesterday's sales", s).answer.facts.total, total(addDays(s.today, -1), addDays(s.today, -1)));
  same(`${type} last month`, ask("sales last month", s).answer.facts.total, total("2026-11-01", "2026-11-30"));
  // Khata: given minus paid, per person, never below zero.
  const bal: Record<string, number> = {};
  for (const e of s.credit) bal[e.customerId] = (bal[e.customerId] ?? 0) + e.amount;
  same(`${type} udhaar total`, ask("who owes me money", s).answer.facts.total ?? 0, Object.values(bal).filter((x) => x > 0).reduce((a, x) => a + x, 0));
  for (const c of s.customers.slice(0, 6)) same(`${type} ${c.name} balance`, ask(F.t("en", "f_udhaar_of", { name: c.name }), s).answer.facts.balance ?? 0, Math.max(0, bal[c.id] ?? 0));
  const pays = s.payments.filter((p) => p.ts.slice(0, 10) === s.today);
  const pl = ask("show today's upi payments", s).answer.facts;
  same(`${type} payments`, pl.total, pays.reduce((a, p) => a + p.amount, 0));
  same(`${type} payment count`, pl.count, pays.length);
  for (const it of s.items.filter((x) => !x.service).slice(0, 8)) same(`${type} ${it.name} stock`, ask(F.t("en", "f_stock_item", { item: it.name }), s).answer.facts.qty ?? NaN, s.stock[it.id]);
}

/* 6. Money never goes the wrong way: who gave whom, or a question when the sentence doesn't say. */
let ways = 0;
let wayOk = 0;
if (mine.includes("kirana"))
  for (const [want, list] of [["udhaar.add", GAVE], ["udhaar.pay", GOT], ["", EITHER]] as const)
    for (const text of list) {
      ways++;
      const { parse: p, answer: a } = ask(text, shop("kirana"));
      const ok = want ? p.intent === want && !p.ent.wayUnsure : !!p.ent.wayUnsure && a.cards[0]?.kind === "choose";
      if (ok) wayOk++;
      else misses.push({ lang: p.lang, shop: "kirana", text: `[who gave whom] ${text}`, why: `wanted ${want || "a question"}, got ${p.intent}` });
    }

/* 6b. The same with fifty names, most of them new to the shop: said at once in one shop, and in another as the answer
   to "given, or paid back?". Asking again is allowed now and then, the wrong way never. */
let known = 0;
let knownOk = 0;
let astray = 0;
const credits = (a: Answer) => (a.pending?.drafts ?? []).flatMap((d) => (d.kind === "credit" ? [d.data.amount] : [])).join();
const moved = (a: Answer, want: string, text: string, lang: LangCode, type: ShopTypeId) => {
  const got = credits(a);
  // Money handed to somebody who works here is an advance, and nobody pays back more than they owe.
  const handed = (a.pending?.drafts ?? []).some((d) => d.kind === "staff" && String(d.data.amount) === want);
  const owes = (id: string) => shop(type).credit.filter((e) => e.customerId === id).reduce((x, e) => x + e.amount, 0);
  const cleared = (a.pending?.drafts ?? []).some((d) => d.kind === "credit" && d.data.amount < 0 && d.data.amount === -owes(d.data.customerId) && d.data.amount > Number(want));
  if (got === want || handed || cleared) return true;
  const back = want.split(",").map((x) => -Number(x)).join();
  if (got === back) astray++;
  misses.push({ lang, shop: type, text: `[names] ${text}`, why: got === back ? "THE WRONG WAY" : `wanted ${want}, got ${got || a.intent}` });
  return false;
};
for (const type of (["fruitveg", "kirana"] as const).filter((x) => mine.includes(x)))
  for (const [L, say] of Object.entries(SAID) as [FullLang, (typeof SAID)["en"]][])
    for (const row of NAMES) {
      const name = row[say.script];
      const by = `${name}${/[\u0a95-\u0ab9]$/.test(name) ? "ે" : "એ"}`;
      const s = shop(type);
      for (const [way, list] of [["340", say.out], ["-340", say.in]] as const)
        for (const f of list) {
          const text = f.replace("@", name).replace("#", by);
          known++;
          if (moved(ask(text, s, type === "kirana" ? ask(`${name} 340`, s).ctx : {}).answer, way, text, L, type)) knownOk++;
        }
    }

/* 6c. The question itself, answered in a word or two. */
let askedWay = 0;
let askedWayOk = 0;
if (mine.includes("kirana"))
  for (const { said, out, in: back } of WHICH_WAY) {
    const s = shop("kirana");
    const first = ask(said, s);
    const sums = [...said.matchAll(/\d+/g)].map((m) => m[0]);
    for (const [list, sign] of [[out, ""], [back, "-"]] as const)
      for (const text of list.split(" | ")) {
        askedWay++;
        if (moved(ask(text, s, first.ctx).answer, sums.map((x) => sign + x).join(), `${said} / ${text}`, first.answer.lang, "kirana")) askedWayOk++;
      }
  }

/* 7. A reply while a draft is open changes that draft, or leaves it alone. */
let replies = 0;
let replyOk = 0;
const held = (a: Answer, p: Parse) => {
  if (a.effect) return a.effect.type;
  if (!a.pending) return `- ${p.intent}`;
  const names = new Map<string, string>();
  return a.pending.drafts
    .flatMap((d) => {
      if (d.kind === "customer") return names.set(d.data.customerId, d.data.name), [];
      if (d.kind === "credit") return [`${names.has(d.data.customerId) ? `new ${names.get(d.data.customerId)}` : `credit ${d.data.customerId}`} ${d.data.amount}`];
      if (d.kind === "price") return [`price ${d.data.itemId} ${d.data.price}`];
      if (d.kind === "count") return [`count ${d.data.itemId} ${d.data.qty}`];
      if (d.kind === "expense") return [d.data.home ? `home ${d.data.amount}` : `expense ${d.data.what} ${d.data.amount}`];
      if (d.kind === "close") return [`close ${d.data.cash}`];
      if (d.kind === "soldout") return [`soldout ${d.data.itemId}`];
      if (d.kind === "asked") return [`asked ${d.data.word}`];
      if (d.kind === "purchase") return [`in ${d.data.itemId} ${d.data.qty}`];
      if (d.kind === "sale") return [`sale ${d.data.itemId} ${d.data.qty}`];
      if (d.kind === "loss") return [`loss ${d.data.itemId} ${d.data.qty} ${d.data.why}`];
      if (d.kind === "note") return [`note ${d.data.kind} ${d.data.on ?? ""}`.trim()];
      if (d.kind === "staff") return [`staff ${d.data.name} ${d.data.amount ? `${d.data.pay} ${d.data.amount}` : `off ${d.data.leave}`}`];
      // A cash payment is a bill and its payment at once; only the payment counts here.
      if (d.kind === "owe") return a.pending!.drafts.some((x) => x !== d && x.kind === "owe" && x.data.supplierId === d.data.supplierId && x.data.amount === -d.data.amount && d.data.amount > 0) ? [] : [`owe ${d.data.supplierId} ${d.data.amount}`];
      return [d.kind];
    })
    .join(" + ");
};
if (mine.includes("kirana"))
  for (const [first, list] of REPLIES) {
    const s = shop("kirana");
    const open = ask(first, s);
    for (const [text, want] of list) {
      replies++;
      const { parse: p, answer: a } = ask(text, s, open.ctx, { last: open.answer });
      wellFormed(a, text);
      const got = held(a, p);
      if (got === want) replyOk++;
      else misses.push({ lang: p.lang, shop: "kirana", text: `[reply to "${first}"] ${text}`, why: `wanted ${want}, got ${got}` });
    }
  }

/* 7b. The whole day in one breath: every entry, and nothing else. */
let breaths = 0;
let breathOk = 0;
if (mine.includes("kirana"))
  for (const [text, want0] of BREATHS) {
    const s = shop("kirana");
    breaths++;
    const { parse: p, answer: a } = ask(text, s);
    wellFormed(a, text);
    const want = want0.replace("-ALL", String(-(s.credit.filter((e) => e.customerId === "patel").reduce((x, e) => x + e.amount, 0))));
    const got = held(a, p);
    if (got === want) breathOk++;
    else misses.push({ lang: p.lang, shop: "kirana", text: `[one breath] ${text.replace(/\n/g, " / ")}`, why: `wanted ${want}, got ${got}` });
  }

/* 7c. Said in a hurry, a message or two at a time. */
let hurried = 0;
let hurriedOk = 0;
let last: Answer | undefined;
if (mine.includes("kirana"))
  for (const [talk, want] of HURRIED) {
    const s = shop("kirana");
    hurried++;
    let r: ReturnType<typeof ask> | undefined;
    for (const text of talk.split(" / ")) {
      // A question in between leaves the waiting sheet as it was.
      const open: Answer | undefined = r && (r.answer.pending ? r.answer : r.ctx.pending ? last : undefined);
      r = ask(text, s, r?.ctx, { last: open });
      if (r.answer.pending) last = r.answer;
      wellFormed(r.answer, text);
    }
    const { parse: p, answer: a } = r!;
    const sheet = a.cards.find((c) => c.kind === "sheet");
    const waits = sheet?.kind === "sheet" ? sheet.lines.filter((x) => !x.drafts.length).map((x) => x.label) : [];
    const got = (p.intent === "sum" ? `sum ${a.facts.value ?? a.facts.change}` : held(a, p)) + (waits.length ? ` ? ${waits.join(", ")}` : "");
    if (got === want) hurriedOk++;
    else misses.push({ lang: p.lang, shop: "kirana", text: `[hurried] ${talk}`, why: `wanted ${want}, got ${got}` });
  }

/* 7d. A bank message pasted in, and the tricks played on shops. */
let alerts = 0;
let alertOk = 0;
if (mine.includes("kirana"))
  for (const [text, want] of ALERTS) {
    const s = shop("kirana");
    alerts++;
    const { parse: p, answer: a } = ask(text, s);
    wellFormed(a, text);
    const L = a.lang as FullLang;
    const paid = a.pending?.drafts.filter((d) => d.kind === "payment") ?? [];
    const named = (["sms_out", "safe_request", "safe_pin", "safe_otp", "safe_wrong", "safe_shot"] as F.Key[]).find((k) => a.text === F.t(L, k));
    const moved = [paid.length && `in ${paid.length > 1 ? `${paid.length} = ` : ""}${paid.reduce((x, d) => x + d.data.amount, 0)}`, a.facts.out && `out ${a.facts.out}`].filter(Boolean).join(", ");
    const got = moved || (named ?? "-");
    if (got === want) alertOk++;
    else misses.push({ lang: p.lang, shop: "kirana", text: `[money message] ${text.replace(/\n/g, " / ")}`, why: `wanted ${want}, got ${got}` });
  }

/* 8. A new shop with nothing but its own list: names straight from Excel, asked for in people's own words. */
let own = 0;
let ownOk = 0;
for (const g of GOODS.filter((x) => mine.includes(x.shop))) {
  const seed = newSeed(g.shop, false, NOW);
  const s0 = buildShop(seed, NOW);
  g.names.forEach((name, i) => {
    const it = { ...toItem({ name, price: 20 + i, cost: 10 + i, unit: "pc" }, []), id: `own-${i}` };
    for (const d of [{ kind: "item", data: it }, { kind: "count", data: { itemId: it.id, qty: 5 + i, was: 0 } }] as Draft[])
      seed.entries.push(toEntry(d, { shop: seed.id, device: "eval", by: "owner", today: s0.today, now: new Date(NOW.getTime() - 3600_000 + seed.entries.length * 1000) }));
  });
  seed.entries.push(toEntry({ kind: "customer", data: { customerId: "sharma", name: "Sharma ji" } }, { shop: seed.id, device: "eval", by: "owner", today: s0.today, now: NOW }));
  const s = buildShop(seed, NOW);
  for (const line of g.ask.trim().split("\n")) {
    const [text, name, n] = line.split("|").map((x) => x.trim());
    own++;
    const { parse: p, answer: a } = ask(text, s);
    wellFormed(a, text);
    const got = p.ent.items.map((r) => r.ids.map((id) => s.byId[id].name).join("/")).join(", ");
    const said = p.ent.money ?? p.ent.items[0]?.qty;
    if (got === name && (n ? said === Number(n) : p.ent.items[0].qty === undefined)) ownOk++;
    else misses.push({ lang: p.lang, shop: g.shop, text: `[own goods] ${text}`, why: `wanted ${name}${n ? ` ${n}` : ""}, got ${got || "nothing"} ${said ?? ""} (${p.intent})` });
  }
}

/* 8b. Goods that aren't on the list, talked onto it: a real conversation in a new shop, saved with "haan". */
const talkIn = (type: ShopTypeId, talk: string, want: string, what: string): boolean => {
  let seed = newSeed(type, false, NOW);
  const put = (ds: Draft[]) => (seed = { ...seed, entries: [...seed.entries, ...ds.map((d) => toEntry(d, { shop: seed.id, device: "eval", by: "owner", today: "2026-12-22", now: new Date(NOW.getTime() - 3600_000 + seed.entries.length * 1000) }))] });
  const pack = PACKS[type];
  put([...pack.items].sort((a, b) => b.rate * b.price - a.rate * a.price).slice(0, 36).map((data) => ({ kind: "item", data }) as Draft));
  let ctx: Context = {};
  let waiting: Answer["pending"];
  let now: { answer: Answer; parse: Parse } | undefined;
  for (let turn = talk.split(" / "), text = turn.shift(); text !== undefined; text = turn.shift()) {
    const s = buildShop(seed, NOW);
    const r = ask(text, s, ctx);
    now = r;
    ctx = r.ctx;
    wellFormed(r.answer, text);
    if (r.answer.learns) put(r.answer.learns);
    if (r.answer.effect?.type === "commit" && waiting) {
      put(waiting.drafts);
      ctx = contextAfterSave(ctx, waiting);
      wellFormed(saved(waiting, buildShop(seed, NOW), r.answer.lang), `saved: ${talk}`);
      if (waiting.then) turn = [waiting.then, ...turn];
      waiting = undefined;
    } else if (r.answer.pending) waiting = r.answer.pending;
  }
  const s = buildShop(seed, NOW);
  const { answer: a, parse: p } = now!;
  const drafts = a.pending?.drafts ?? [];
  const named = (id?: string) => s.customers.find((c) => c.id === id)?.name;
  const goods = Object.fromEntries(drafts.flatMap((d) => (d.kind === "item" ? [[d.data.id, d.data.name]] : [])));
  const people = Object.fromEntries(drafts.flatMap((d) => (d.kind === "customer" ? [[d.data.customerId, d.data.name]] : [])));
  const thing = (id?: string) => goods[id ?? ""] ?? id;
  const dated = (d: Draft) => (d.day && d.day !== s.today && d.kind !== "close" ? ` ${d.day}` : "");
  const got =
    drafts
      .flatMap((d) => {
        if (d.kind === "customer") return [];
        if (d.kind === "item") return [`item ${d.data.name} ${d.data.price}${want.includes(`${d.data.price}/`) ? `/${d.data.unit}` : ""}${d.data.costKnown ? ` cost ${d.data.cost}` : ""}`];
        if (d.kind === "price") return [`price ${thing(d.data.itemId)} ${d.data.price}${d.data.cost === undefined ? "" : ` cost ${d.data.cost}`}`];
        if (d.kind === "purchase") return [`in ${thing(d.data.itemId)} ${d.data.qty}${dated(d)}`];
        if (d.kind === "soldout") return [`soldout ${thing(d.data.itemId)}`];
        if (d.kind === "credit") return [`credit ${people[d.data.customerId] ?? named(d.data.customerId)} ${d.data.amount}${dated(d)}`];
        if (d.kind === "expense") return [`${/^(expense|home) \d+$/.test(want) ? "" : `${d.data.what} `}${d.data.home ? "home" : "expense"} ${d.data.amount}${dated(d)}`];
        if (d.kind === "staff") return [`staff ${d.data.name} ${d.data.amount ?? "off"}${dated(d)}`];
        if (d.kind === "note") return [`note ${people[d.data.customerId ?? ""] ?? named(d.data.customerId) ?? d.data.text}`];
        if (d.kind === "sale") return [`sale ${thing(d.data.itemId) ?? "-"} ${d.data.amount}`];
        if (d.kind === "close" && /close \d/.test(want)) return [`close ${d.data.cash}${d.day && d.day !== s.today ? ` ${d.day}` : ""}`];
        if (d.kind === "owe") return [`owe ${d.data.supplierId} ${d.data.amount}${want.includes(" due ") && d.data.due ? ` due ${d.data.due}` : ""}${dated(d)}`];
        if (d.kind === "asked") return [`asked ${d.data.itemId ?? d.data.word}`];
        return [d.kind];
      })
      .join(" + ") ||
    (a.cards.some((c) => c.kind === "choose" && c.options.some((o) => o.is)) ? "which" : a.intent === "udhaar.get" && p.ent.customer ? `balance ${named(p.ent.customer.id)} ${Math.round(accountOf(s, p.ent.customer.id)?.balance ?? 0)}` : a.await ? "ask" : a.cards.some((c) => c.kind === "choose") ? "which" : `- (${p.intent})`);
  const said = want.startsWith("says ") ? `says ${/₹([\d,]+)/.exec(a.text)?.[1].replace(/,/g, "") ?? a.text.slice(0, 40)}` : got;
  const ok = said.toLowerCase() === want.toLowerCase();
  if (!ok) misses.push({ lang: p.lang, shop: type, text: `[${what}] ${talk}`, why: `wanted ${want}, got ${said}` });
  return ok;
};
const talks = (list: [ShopTypeId, string, string][], what: string) => {
  const its = list.filter(([t]) => mine.includes(t));
  return [its.length, its.filter(([type, talk, want]) => talkIn(type, talk, want, what)).length];
};
const [fresh, freshOk] = talks(NEW_GOODS, "new goods");
/* 8c. The names shops really use for their customers. */
const [folk, folkOk] = talks(PEOPLE, "people");
/* 8c2. "Which one?", answered aloud. */
const [which, whichOk] = talks(WHICH, "which one");
const [bills, billOk] = talks(SUPPLIER, "supplier");
const [unnamed, unnamedOk] = talks(UNNAMED, "nobody named");
const [takings, takingsOk] = talks(TAKINGS, "takings");
const [andMore, andMoreOk] = talks(AND_MORE, "and more");
const [firstDay, firstDayOk] = talks(FIRST_DAY, "first day");
const [whose, whoseOk] = talks(WHOSE, "whose");
const [parts, partsOk] = talks(PARTS, "parts");
const [took, tookOk] = talks(TOOK, "took");
const [beside, besideOk] = talks(BESIDE, "beside");
const [billed, billedOk] = talks(BILLED, "billed");
const [settled, settledOk] = talks(SETTLED, "settled");
const [noList, noListOk] = talks(PAID_BILL, "bill without goods");

/* 8c3. One figure, checked against the shop's own records. */
let counts = 0;
let countOk = 0;
for (const [text, want] of mine.includes("kirana") ? COUNTS : []) {
  counts++;
  const s = shop("kirana");
  const { parse: p, answer: a } = ask(text, s);
  wellFormed(a, text);
  const r = rangeOf(s, p.ent.date, p.ent.tally === "bought" ? "this_month" : "today");
  const said = [...a.text.matchAll(/₹?([\d,]+(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
  const bills = salesTotal(s, r).bills;
  const id = p.ent.customer?.id;
  const truth: Record<string, number | undefined> = {
    bills,
    people: bills,
    worth: Math.round(s.items.reduce((x, i) => x + (!i.service && s.stockInfo[i.id]?.known ? Math.max(0, s.stock[i.id] ?? 0) * i.cost : 0), 0)),
    outside: accounts(s).reduce((x, v) => x + Math.max(0, v.balance), 0),
    top: Math.max(0, ...s.payments.filter((x) => x.ts.slice(0, 10) === s.today).map((x) => x.amount)),
    bought: Math.round(s.visits.filter((v) => v.customerId === id && v.date >= r.from && v.date <= r.to).reduce((x, v) => x + v.amount, 0)),
    last: Math.max(0, ...s.credit.filter((e) => e.customerId === id && e.amount < 0).sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, 1).map((e) => -e.amount)),
  };
  const n = want.startsWith("price ") ? Number(want.slice(6)) : truth[want];
  const read = want === "outside" || want.startsWith("price ") || p.ent.tally === want;
  const got = want.startsWith("not ") ? (p.ent.tally ? `tally ${p.ent.tally}` : `not ${a.intent}`) : read && n !== undefined && said.includes(n) ? want : `${a.intent}: ${a.text.slice(0, 70)} (wanted ${n})`;
  if (got === want) countOk++;
  else misses.push({ lang: p.lang, shop: "kirana", text: `[counts] ${text}`, why: `wanted ${want}, got ${got}` });
}

/* 8d. The shop's own costs, asked about by name, paid, or still to be paid. */
let costs = 0;
let costOk = 0;
for (const [type, text, want] of [...SPENDING, ...SPENDING_LATER]) {
  if (!mine.includes(type)) continue;
  costs++;
  const { parse: p, answer: a } = ask(text, shop(type));
  wellFormed(a, text);
  const got = p.intent === "expense.list" ? (p.ent.about ? `ask ${p.ent.about.kind ?? p.ent.about.name}` : "all") : p.intent === "note.add" ? "note" : p.intent === "expense.add" ? `add ${p.ent.money}` : p.intent;
  if (got === want && a.intent === p.intent) costOk++;
  else misses.push({ lang: p.lang, shop: type, text: `[costs] ${text}`, why: `wanted ${want}, got ${got} (${a.intent})` });
}

/* 9. A real shop knows far less than a sample: nothing entered yet, or goods from a file with no
   supplier and hardly any history. No question may break it. */
let bare = 0;
let bareOk = 0;
for (const type of mine) {
  const first = newSeed(type, false, NOW, { id: `real-${type}`, name: "Real" });
  first.start = "2026-12-10";
  const put = (seed: typeof first, ds: Draft[]) => ds.forEach((d) => seed.entries.push(toEntry(d, { shop: seed.id, device: "eval", by: "owner", today: "2026-12-21", now: new Date(NOW.getTime() - 90_000_000 + seed.entries.length * 1000) })));
  const some = { ...first, entries: [] as Entry[] };
  const items = PACKS[type].items.slice(0, 12);
  put(some, [
    ...items.map((i, k) => ({ kind: "item", data: { ...i, supplier: k % 2 ? "" : i.supplier } }) as Draft),
    ...items.slice(0, 6).map((i) => ({ kind: "count", data: { itemId: i.id, qty: 3 } }) as Draft),
    { kind: "delivery", data: { supplierId: "someone-new", billNo: "1", lines: items.slice(0, 4).map((i) => ({ itemId: i.id, qty: 5, cost: 1 })), total: 20 } },
    { kind: "customer", data: { customerId: "gupta", name: "Gupta ji" } },
    { kind: "credit", data: { customerId: "gupta", amount: 340 } },
    { kind: "close", data: { cash: 2400 } },
  ]);
  const texts = [...BUILT, ...FINAL].filter((c) => (c.shop ?? "kirana") === type || type === "general").map((c) => c.text);
  for (const L of FULL_LANGS) for (const [key] of CHIP) texts.push(F.t(L, key, { item: F.itemName(L, items[1]), name: "Gupta ji", amount: "₹480", supplier: F.supplierName(L, PACKS[type].suppliers[0]), what: F.t(L, "k_rent") }));
  for (const [what, seed] of [["empty", first], ["imported", some]] as const) {
    const s = buildShop(seed, NOW);
    for (const text of texts) {
      bare++;
      const had = misses.length;
      try {
        wellFormed(ask(text, s).answer, `${what} ${type}: ${text}`);
      } catch (e) {
        misses.push({ lang: "-", shop: type, text: `[${what} shop] ${text}`, why: String((e as Error).stack).split("\n").slice(0, 2).join(" ") });
      }
      if (misses.length === had) bareOk++;
    }
  }
}

/* 9b. The lines a shop is offered first lead somewhere, in a sample shop and in one opened a minute ago. */
let firsts = 0;
let firstOk = 0;
for (const type of mine) {
  const opened = newSeed(type, false, NOW, { id: `opened-${type}`, name: "Real" });
  const usual = [...PACKS[type].items].sort((a, b) => b.rate * b.price - a.rate * a.price).slice(0, 36);
  usual.forEach((i, k) => opened.entries.push(toEntry({ kind: "item", data: i } as Draft, { shop: opened.id, device: "eval", by: "owner", today: "2026-12-22", now: new Date(NOW.getTime() - 60_000 + k) })));
  for (const [what, s] of [["sample", shop(type)], ["new", buildShop(opened, NOW)]] as const)
    for (const L of FULL_LANGS)
      openers(s, L).forEach((text, n) => {
        firsts++;
        const { parse: p, answer: a } = ask(text, s, { lang: L });
        wellFormed(a, text);
        const kinds = a.pending?.drafts.map((d) => d.kind).sort().join(" ");
        const got = n ? p.intent : `${a.intent} ${kinds}`;
        const want = [[what === "new" ? "many credit customer note soldout" : "many credit note soldout"], ["sum"], ["stock.level"], ["udhaar.get", "udhaar.list"]][n];
        if (want.includes(got)) firstOk++;
        else misses.push({ lang: L, shop: type, text: `[${what} shop, first lines] ${text}`, why: `wanted ${want.join(" or ")}, got ${got}` });
      });
}

/* ── What every answer must satisfy ── */
function wellFormed(a: Answer, text: string) {
  formed++;
  const bad: string[] = [];
  const committed = a.effect?.type === "commit";
  if (!a.text && !committed) bad.push("no text");
  const shown: string[] = [a.text, a.speak];
  JSON.stringify([a.cards, a.why], (_k, v) => (typeof v === "string" && shown.push(v), v));
  if (shown.some((x) => /\{|\}|\|undefined|undefined|NaN|\[object/.test(x))) bad.push(`broken text: ${(a.text + " / " + a.speak).slice(0, 160)}`);
  if (/₹|%/.test(a.speak)) bad.push(`symbols read aloud: ${a.speak.slice(0, 100)}`);
  if (a.followups.length > 3) bad.push("too many follow-ups");
  if (bad.length) misses.push({ lang: a.lang, shop: "-", text: `[form] ${text}`, why: bad.join("; ") });
  else formedOk++;
}

/* ── Report ── */
const tally = { known, knownOk, astray, askedWay, askedWayOk, settled, settledOk, noList, noListOk, billed, billedOk, beside, besideOk, took, tookOk, counts, countOk, parts, partsOk, whose, whoseOk, firstDay, firstDayOk, andMore, andMoreOk, takings, takingsOk, unnamed, unnamedOk, bills, billOk, which, whichOk, costs, costOk, firsts, firstOk, folk, folkOk, fresh, freshOk, alerts, alertOk, hurried, hurriedOk, breaths, breathOk, chips, chipOk, names, nameOk, sums, sumOk, ways, wayOk, replies, replyOk, own, ownOk, bare, bareOk, formed, formedOk };
if (!isMainThread) parentPort!.postMessage({ score, misses, times, tally });
else {
  const parts = await Promise.all(TEAMS.map((_, team) => new Promise<{ score: typeof score; misses: Miss[]; times: number[]; tally: typeof tally }>((ok, bad) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { team } });
    w.once("message", ok);
    w.once("error", bad);
  })));
  for (const p of parts) {
    for (const [k, r] of Object.entries(p.score)) for (const f of ["n", "intent", "ents", "ent", "lang"] as const) row(k)[f] += r[f];
    misses.push(...p.misses);
    times.push(...p.times);
    for (const k of Object.keys(tally) as (keyof typeof tally)[]) tally[k] += p.tally[k];
  }
  report();
}

function report() {
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "–");
  for (const [set, list, title] of [["unseen", FINAL, "Last set written (86.7% on first sight, before any fix: see README)"], ["desk", DESK, "Reminders, dues, sums, losses, helper, profit (first sight: see README)"], ["tuned", BUILT, "Questions used while building"]] as const) {
    console.log(`\n${title}\nlanguage    questions  intent   details  language`);
    for (const k of [...FULL_LANGS, "all"]) {
      const r = score[`${set}/${k}`];
      if (!r) continue;
      const single = list.filter((c) => k === "all" || c.lang === k).length;
      console.log(`${k.padEnd(11)} ${String(r.n).padStart(8)}  ${pct(r.intent, r.n).padStart(6)}  ${pct(r.ent, r.ents).padStart(7)}  ${pct(r.lang, single).padStart(7)}`);
    }
  }
  times.sort((a, b) => a - b);
  const line = (what: string, ok: number, n: number) => console.log(`${what.padEnd(31)} ${ok}/${n}  ${pct(ok, n)}`);
  console.log("");
  line("suggested questions understood", tally.chipOk, tally.chips);
  line("items found by their own name", tally.nameOk, tally.names);
  line("figures match the records", tally.sumOk, tally.sums);
  line("who gave whom", tally.wayOk, tally.ways);
  line("fifty names, the right way", tally.knownOk, tally.known);
  line("\"given, or paid back?\"", tally.askedWayOk, tally.askedWay);
  line("replies to an open draft", tally.replyOk, tally.replies);
  line("one breath, every entry right", tally.breathOk, tally.breaths);
  line("said in a hurry", tally.hurriedOk, tally.hurried);
  line("bank messages and payment tricks", tally.alertOk, tally.alerts);
  line("a new shop's own goods found", tally.ownOk, tally.own);
  line("new goods and buying prices", tally.freshOk, tally.fresh);
  line("what shops call people", tally.folkOk, tally.folk);
  line("\"which one?\" answered", tally.whichOk, tally.which);
  line("a supplier's goods, paid or not", tally.billOk, tally.bills);
  line("money, and nobody named", tally.unnamedOk, tally.unnamed);
  line("the day's takings", tally.takingsOk, tally.takings);
  line("an answer, and one thing more", tally.andMoreOk, tally.andMore);
  line("people nobody has written yet", tally.firstDayOk, tally.firstDay);
  line("old dues, and whose money came", tally.whoseOk, tally.whose);
  line("cash, or udhaar given or back", tally.partsOk, tally.parts);
  line("one figure asked for", tally.countOk, tally.counts);
  line("goods taken on credit", tally.tookOk, tally.took);
  line("something beside, or another day", tally.besideOk, tally.beside);
  line("goods that came with their bill", tally.billedOk, tally.billed);
  line("and how that bill was paid", tally.settledOk, tally.settled);
  line("a bill told without its goods", tally.noListOk, tally.noList);
  line("the shop's own costs", tally.costOk, tally.costs);
  line("the first lines offered", tally.firstOk, tally.firsts);
  line("new and half-filled shops hold up", tally.bareOk, tally.bare);
  line("answers well formed", tally.formedOk, tally.formed);
  console.log(`${"time per answer".padEnd(31)} median ${times[Math.floor(times.length / 2)].toFixed(1)} ms, slowest ${times.at(-1)!.toFixed(1)} ms`);
  const listed = verbose ? misses : misses.slice(0, 60);
  if (listed.length) console.log(`\n${misses.length} misses${verbose ? "" : " (first 60)"}:`);
  for (const m of listed) console.log(`- [${m.lang}/${m.shop}] ${m.text}\n    ${m.why}`);

  // The totals and the direction of money must be perfect; understanding is judged on the last set.
  const all = score["unseen/all"];
  const langsOk = FULL_LANGS.every((l) => score[`unseen/${l}`].intent / score[`unseen/${l}`].n >= 0.85);
  const pass = all.intent / all.n >= 0.9 && all.ent / all.ents >= 0.9 && langsOk && tally.sumOk === tally.sums && tally.wayOk === tally.ways && !tally.astray && tally.knownOk / tally.known >= 0.99 && tally.askedWayOk === tally.askedWay && tally.replyOk === tally.replies && tally.breathOk === tally.breaths && tally.hurriedOk === tally.hurried && tally.freshOk === tally.fresh && tally.folkOk === tally.folk && tally.whichOk === tally.which && tally.billOk === tally.bills && tally.unnamedOk === tally.unnamed && tally.takingsOk === tally.takings && tally.andMoreOk === tally.andMore && tally.firstDayOk === tally.firstDay && tally.whoseOk === tally.whose && tally.partsOk === tally.parts && tally.countOk === tally.counts && tally.tookOk === tally.took && tally.besideOk === tally.beside && tally.billedOk === tally.billed && tally.settledOk === tally.settled && tally.noListOk === tally.noList && tally.firstOk === tally.firsts && tally.costOk === tally.costs && tally.alertOk === tally.alerts && tally.bareOk === tally.bare && tally.formedOk === tally.formed;
  console.log(pass ? "\nTargets met." : "\nTargets not met.");
  process.exitCode = pass ? 0 : 1;
}
