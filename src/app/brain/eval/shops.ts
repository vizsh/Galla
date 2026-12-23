/* Two checks that go through every kind of shop. Run with `npm run eval:shops`; it takes about half a minute.
   1. Every choice Galla offers can also be answered aloud, by its place ("doosra wala") or by its own words, and
      gives exactly what tapping it gives.
   2. Every item arrives with its bill, in five languages, once on credit and once paid. The stock, the supplier's
      page and the buying price must all come out right. */
// @ts-ignore: the app has no Node types, and only this script needs them.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { buildShop, newSeed } from "../../data/generate.ts";
import { PACK_ORDER } from "../../data/packs/index.ts";
import { FULL_LANGS, isFull, type FullLang, type ShopTypeId } from "../../data/types.ts";
import { itemName } from "../format.ts";
import { ask, type Answer, type Choice } from "../index.ts";
import { learn } from "../model.ts";
import { CASES } from "./cases.ts";
import { DESK } from "./desk.ts";
import { EITHER, GAVE, GOT } from "./direction.ts";
import { FINAL } from "./final.ts";
import { FRESH } from "./fresh.ts";
import { HELDOUT } from "./heldout.ts";
import { UNSEEN } from "./unseen.ts";

declare const process: { exitCode?: number };
const NOW = new Date("2026-12-23T17:30:00");
type Tally = { type: ShopTypeId; questions: number; spoken: number; bills: number; wrong: string[] };

const PLACES: Record<FullLang, string[]> = {
  en: ["the first one", "the second one", "the third one", "the fourth one"],
  hi: ["पहला वाला", "दूसरा वाला", "तीसरा वाला", "चौथा वाला"],
  hinglish: ["pehla wala", "doosra wala", "teesra wala", "chautha wala"],
  mr: ["पहिला", "दुसरा", "तिसरा", "चौथा"],
  gu: ["પહેલું", "બીજું", "ત્રીજું", "ચોથું"],
};
/** Sentences that leave something open in most shops. */
const OPEN = [
  "500 mile", "HUL 8400", "8400 ka maal aaya", "Gupta ji 300", "maggi 14", "chips khatam", "biscuit ka rate kya hai", "B-204 sharma ji ko 120 udhaar",
  "atta 5 kilo aaya", "sabun kitna bacha hai", "dal 120 kar do", "शर्मा जी 120", "500 मिले", "૫૦૦ મળ્યા", "500 मिळाले", "got 500", "soap finished",
];
const CAME: Record<FullLang, (item: string, qty: number, amount: number) => string> = {
  en: (x, q, a) => `got ${q} ${x} for ${a}`,
  hi: (x, q, a) => `${q} ${x} आए ${a} के`,
  hinglish: (x, q, a) => `${q} ${x} aaye ${a} ke`,
  mr: (x, q, a) => `${q} ${x} आले ${a} चे`,
  gu: (x, q, a) => `${q} ${x} આવ્યા ${a} ના`,
};

const offered = (a: Answer): Choice[] => {
  const c = a.cards.find((x) => x.kind === "choose");
  return c?.kind === "choose" ? c.options : [];
};
/** What an answer does, whichever way it was reached. */
const effect = (a: Answer) => JSON.stringify([a.intent, a.text, (a.pending?.drafts ?? []).map((d) => [d.kind, d.kind === "customer" || d.kind === "item" ? "" : d.data])]);

function check(type: ShopTypeId): Tally {
  const s = buildShop(newSeed(type, true, NOW), NOW);
  const t: Tally = { type, questions: 0, spoken: 0, bills: 0, wrong: [] };

  const texts = new Set([...OPEN, ...[...CASES, ...HELDOUT, ...UNSEEN, ...FRESH, ...FINAL, ...DESK].map((c) => c.text), ...GAVE, ...GOT, ...EITHER]);
  for (const text of texts) {
    const first = ask(text, s, {}, { role: "owner" });
    const options = offered(first.answer);
    if (options.length < 2) continue;
    t.questions++;
    const L = isFull(first.answer.lang) ? first.answer.lang : "en";
    options.slice(0, 4).forEach((o, i) => {
      const tapped = effect(ask(o.is || o.learn || o.teach ? o.label : (o.say ?? o.label), s, first.ctx, { role: "owner", pick: o }).answer);
      for (const said of [PLACES[L][i], o.label]) {
        t.spoken++;
        const heard = effect(ask(said, s, first.ctx, { role: "owner" }).answer);
        if (heard !== tapped) t.wrong.push(`${text} → ${said}\n      tapped ${tapped.slice(0, 160)}\n      said   ${heard.slice(0, 160)}`);
      }
    });
  }

  const QTY = 20;
  for (const item of s.items.filter((x) => !x.service))
    for (const L of FULL_LANGS) {
      const total = Math.round(item.cost * QTY * 1.08);
      const text = CAME[L](itemName(L, item), QTY, total);
      const opt = { role: "owner", fixed: L } as const;
      let r = ask(text, s, { lang: L }, opt);
      // More than one supplier could have brought it: take the first.
      if (offered(r.answer).length && !offered(r.answer).some((o) => o.way)) r = ask(offered(r.answer)[0].label, s, r.ctx, opt);
      for (const way of ["given", "paid"] as const) {
        t.bills++;
        const o = offered(r.answer).find((x) => x.way === way);
        const drafts = o ? (ask(o.label, s, r.ctx, opt).answer.pending?.drafts ?? []) : [];
        const goods = drafts.flatMap((d) => (d.kind === "purchase" ? [d.data] : []));
        const owed = drafts.flatMap((d) => (d.kind === "owe" ? [d.data.amount] : []));
        const costs = drafts.flatMap((d) => (d.kind === "price" ? [d.data] : []));
        // Eggs may come by the tray, so only the bill can be compared.
        const loose = item.id === "eggs";
        const right =
          goods.length === 1 &&
          goods[0].itemId === item.id &&
          (loose || goods[0].qty === QTY) &&
          owed.join() === (way === "paid" ? `${total},${-total}` : `${total}`) &&
          costs.every((c) => c.itemId === item.id && (loose || Math.abs((c.cost ?? 0) - total / QTY) < 0.01));
        if (!right) t.wrong.push(`${L}, ${way}: ${text} → ${o ? drafts.map((d) => `${d.kind} ${JSON.stringify(d.data)}`).join(" ") : r.answer.text}`.slice(0, 260));
      }
    }
  return t;
}

if (!isMainThread) {
  await learn();
  for (const type of workerData.types as ShopTypeId[]) parentPort.postMessage(check(type));
} else {
  const lanes = 3;
  const tallies: Tally[] = [];
  await Promise.all(
    Array.from({ length: lanes }, (_, lane) =>
      new Promise<void>((ok, bad) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { types: PACK_ORDER.filter((_t, i) => i % lanes === lane) } });
        w.on("message", (t: Tally) => {
          tallies.push(t);
          console.log(`${t.type.padEnd(11)} ${String(t.questions).padStart(4)} questions with a choice, ${String(t.spoken).padStart(5)} spoken answers, ${String(t.bills).padStart(4)} deliveries with a bill, ${t.wrong.length} wrong`);
          for (const x of t.wrong.slice(0, 8)) console.log(`    ${x}`);
        });
        w.on("error", bad);
        w.on("exit", (code: number) => (code ? bad(new Error(`stopped with ${code}`)) : ok()));
      }),
    ),
  );
  const sum = (f: (t: Tally) => number) => tallies.reduce((a, t) => a + f(t), 0);
  const wrong = sum((t) => t.wrong.length);
  console.log(`\n${sum((t) => t.questions)} questions, ${sum((t) => t.spoken)} spoken answers and ${sum((t) => t.bills)} deliveries in ${tallies.length} kinds of shop: ${wrong ? `${wrong} wrong` : "all right"}.`);
  if (wrong || tallies.length < PACK_ORDER.length) process.exitCode = 1;
}
