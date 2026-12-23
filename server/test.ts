/* Runs a real server on a spare port with a throwaway folder, and behaves like phones do:
   sending twice, being offline, guessing codes, asking for what isn't theirs. `npm run test:server` */
process.env.TZ = "Asia/Kolkata";

import { spawn } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { ask } from "../src/app/brain/index.ts";
import { TABLES, toCsv } from "../src/app/data/exports.ts";
import { buildShop, newSeed } from "../src/app/data/generate.ts";
import { toEntry, type Draft, type Entry, type EntryBy, type ShopSeed } from "../src/app/data/ledger.ts";
import { createApp } from "./app.ts";
import { openDb } from "./db.ts";

const folder = mkdtempSync(join(tmpdir(), "galla-test-"));
const SETUP = "TESTCODE";
let clock = new Date("2026-12-22T17:30:00+05:30");
const errors: string[] = [];
const db = openDb(join(folder, "galla.db"));
const app = createApp(db, { setupCode: SETUP, now: () => clock, log: (l) => void (l.startsWith("!") && errors.push(l)) });
const server = createServer((q, r) => void app.handle(q, r));
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

let good = 0;
const bad: string[] = [];
function is(what: string, got: unknown, want: unknown = true) {
  if (JSON.stringify(got) === JSON.stringify(want)) good++;
  else bad.push(`${what}\n    wanted ${JSON.stringify(want)}\n    got    ${JSON.stringify(got)?.slice(0, 400)}`);
}
type Any = any;
async function call(method: string, path: string, token?: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: Any; headers: Headers }> {
  const r = await fetch(base + path, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(method === "GET" ? {} : { "content-type": "application/json" }), ...headers }, body: method === "GET" ? undefined : JSON.stringify(body ?? {}) });
  const text = await r.text();
  let json: Any = text;
  try {
    json = JSON.parse(text);
  } catch {
    /* a CSV */
  }
  return { status: r.status, body: json, headers: r.headers };
}
let tick = 0;
const entry = (s: ShopSeed, d: Draft, phone: string, by: EntryBy = "owner"): Entry => toEntry(d, { shop: s.id, device: phone, by, today: "2026-12-22", now: new Date(clock.getTime() + tick++) });
const step = async (name: string, f: () => Promise<void>) => {
  const had = bad.length;
  const t0 = performance.now();
  try {
    await f();
  } catch (e) {
    bad.push(`${name}: ${(e as Error).stack}`);
  }
  console.log(`${bad.length > had ? "FAILED" : "ok    "} ${name} (${(performance.now() - t0).toFixed(0)} ms)`);
};

const mine = newSeed("kirana", false, clock, { id: "shop-owner0001", name: "Sharma Kirana", area: "Vidyavihar" });
mine.start = "2026-12-01";
let owner = "";
let helper = "";
let accountant = "";
let alerts = "";
const pull = async (token: string, after = 0) => (await call("GET", `/v1/entries?after=${after}`, token)).body as { entries: Entry[]; next: number; more: boolean; review: number };

await step("a shop is put on the server with the setup code", async () => {
  is("no shop yet", (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-a" } })).body.error, "needs_shop");
  const r = await call("POST", "/v1/link", undefined, { code: "test-code", device: { id: "phone-a", name: "Owner's phone" }, shop: mine });
  is("linked", [r.status, r.body.role, r.body.created, r.body.shop.name], [200, "owner", true, "Sharma Kirana"]);
  owner = r.body.token;
  is("token is not stored", (db.prepare("SELECT count(*) AS c FROM device WHERE token_hash = ?").get(owner) as Any).c, 0);
});

const written: Entry[] = [
  entry(mine, { kind: "item", data: { id: "maggi", name: "Maggi 70g", aliases: ["maggi"], unit: "pack", cat: "snacks", price: 14, cost: 12.2, costKnown: true, supplier: "nestle", caseSize: 48, rate: 6 } as never }, "phone-a", "system"),
  entry(mine, { kind: "customer", data: { customerId: "gupta", name: "Gupta ji", deva: "गुप्ता जी" } }, "phone-a"),
  entry(mine, { kind: "credit", data: { customerId: "gupta", amount: 340 } }, "phone-a"),
  entry(mine, { kind: "count", data: { itemId: "maggi", qty: 40 } }, "phone-a"),
  entry(mine, { kind: "sale", data: { itemId: "maggi", qty: 4, amount: 56, mode: "cash" } }, "phone-a"),
  entry(mine, { kind: "close", data: { cash: 8400 } }, "phone-a"),
  entry(mine, { kind: "price", data: { itemId: "maggi", price: 14, cost: 11.75 } }, "phone-a"),
  entry(mine, { kind: "delivery", data: { supplierId: "nestle", billNo: "N-1", lines: [{ itemId: "maggi", qty: 48, cost: 12.2 }], total: 585.6 } }, "phone-a"),
];

await step("sending twice, or in pieces, changes nothing", async () => {
  is("first", (await call("POST", "/v1/entries", owner, { entries: written.slice(0, 4) })).body, { saved: 4, refused: [] });
  is("overlap", (await call("POST", "/v1/entries", owner, { entries: written })).body, { saved: 4, refused: [] });
  is("again", (await call("POST", "/v1/entries", owner, { entries: written })).body, { saved: 0, refused: [] });
  const got = await pull(owner);
  is("all back, in order", got.entries.map((e) => e.id), written.map((e) => e.id));
  is("word for word", got.entries.map((e) => [e.kind, e.data, e.at, e.day, e.by, e.device]), written.map((e) => [e.kind, e.data, e.at, e.day, e.by, e.device]));
  is("nothing new after the last one", (await pull(owner, got.next)).entries.length, 0);
  let next = 0;
  const pieces: Entry[] = [];
  for (let i = 0; i < 9; i++) {
    const r = (await call("GET", `/v1/entries?after=${next}&limit=3`, owner)).body;
    pieces.push(...r.entries);
    next = r.next;
    if (!r.more) break;
  }
  is("read in threes", pieces.length, written.length);
});

await step("broken entries are refused one by one, good ones kept", async () => {
  const ok = entry(mine, { kind: "purchase", data: { itemId: "maggi", qty: 5 } }, "phone-a");
  const r = (await call("POST", "/v1/entries", owner, { entries: [{ ...ok, id: "x1", kind: "nonsense" }, null, { ...ok, id: "x2", data: { itemId: "maggi", qty: -5 } }, { ...ok, id: "x3", at: "2027-03-01T00:00:00Z" }, ok] })).body;
  is("one saved", r.saved, 1);
  is("four refused", r.refused.map((x: Any) => x.id), ["x1", "", "x2", "x3"]);
});

await step("a helper's phone writes, but never sees the takings", async () => {
  const code = (await call("POST", "/v1/codes", owner, { role: "helper" })).body.code;
  is("six digits", /^\d{6}$/.test(code));
  const r = await call("POST", "/v1/link", undefined, { code: `${code.slice(0, 3)} ${code.slice(3)}`, device: { id: "phone-b", name: "Raju's phone" } });
  is("joined", [r.body.role, r.body.shop.id], ["helper", mine.id]);
  helper = r.body.token;
  is("a code works once", (await call("POST", "/v1/link", undefined, { code, device: { id: "phone-c" } })).status, 401);
  const own3 = [{ kind: "owe", data: { supplierId: "itc", amount: 6235 } }, { kind: "staff", data: { name: "Raju", amount: 1730, pay: "advance" } }, { kind: "note", data: { id: "n-owner", text: "pay the school fees", kind: "todo" } }].map((d) => entry(mine, d as Any, "phone-a", "owner"));
  is("the owner writes dues, an advance and a reminder", (await call("POST", "/v1/entries", owner, { entries: own3 })).body.saved, 3);
  const got = await pull(helper);
  is("no closing, dues, wages or the owner's reminders sent", got.entries.some((e) => ["close", "payment", "expense", "checked", "decision", "owe", "staff", "note"].includes(e.kind)), false);
  const text = JSON.stringify(got.entries);
  is("no costs or amounts of sales", [text.includes("8400"), text.includes("585.6"), text.includes("12.2"), text.includes('"amount":56'), text.includes("6235"), text.includes("1730"), text.includes("school"), text.includes("11.75"), text.includes("costKnown")], Array(9).fill(false));
  is("udhaar is there", got.entries.some((e) => e.kind === "credit"));
  const h = buildShop({ ...mine, entries: got.entries }, clock);
  is("same stock as the owner", h.stock.maggi, buildShop({ ...mine, entries: (await pull(owner)).entries }, clock).stock.maggi);

  const own = entry(mine, { kind: "credit", data: { customerId: "gupta", amount: 60 } }, "phone-b", "owner");
  const sent = (await call("POST", "/v1/entries", helper, { entries: [own, entry(mine, { kind: "price", data: { itemId: "maggi", price: 5 } }, "phone-b"), entry(mine, { kind: "close", data: { cash: 1 } }, "phone-b"), entry(mine, { kind: "undo", data: { id: written[2].id } }, "phone-b")] })).body;
  is("udhaar saved, the rest refused", [sent.saved, sent.refused.map((x: Any) => x.why)], [1, ["only the owner can do this", "only the owner can do this", "only the owner can undo this"]]);
  is("the owner is told whose phone is whose, a helper isn't", [((await pull(owner)) as Any).names, ((await pull(helper)) as Any).names], [{ "phone-a": "Owner's phone", "phone-b": "Raju's phone" }, undefined]);
  is("signed as the helper whatever the phone claimed", (await pull(owner)).entries.find((e) => e.id === own.id)?.by, "helper");
  is("may undo own entry", (await call("POST", "/v1/entries", helper, { entries: [entry(mine, { kind: "undo", data: { id: own.id } }, "phone-b", "helper")] })).body.saved, 1);
  for (const [m, p] of [["GET", "/v1/devices"], ["GET", "/v1/export"], ["GET", "/v1/export/sales.csv"], ["GET", "/v1/briefing"], ["GET", "/v1/inbox"], ["DELETE", "/v1/shop"], ["POST", "/v1/codes"], ["POST", "/v1/alerts-key"], ["PATCH", "/v1/shop"]]) is(`${m} ${p} refused`, (await call(m, p, helper, { role: "owner", name: "Sharma Kirana" })).status, 403);
  const no = (await call("POST", "/v1/ask", helper, { text: "aaj ki bikri kitni hui" })).body.answer;
  is("the assistant keeps the secret too", [/maalik/.test(no.text), Object.keys(no.facts).length], [true, 0]);
  is("but still helps", /Maggi/.test((await call("POST", "/v1/ask", helper, { text: "maggi kitni bachi hai" })).body.answer.text));
});

await step("the accountant can read and download, not write", async () => {
  const code = (await call("POST", "/v1/codes", owner, { role: "accountant" })).body.code;
  accountant = (await call("POST", "/v1/link", undefined, { code, device: { id: "phone-ca", name: "CA" } })).body.token;
  is("reads all", (await pull(accountant)).entries.some((e) => e.kind === "close"));
  is("can't write", (await call("POST", "/v1/entries", accountant, { entries: [written[0]] })).status, 403);
  const here = buildShop({ ...mine, entries: (await pull(owner)).entries }, clock);
  for (const t of TABLES) {
    const r = await call("GET", `/v1/export/${t}.csv`, accountant);
    is(`${t}.csv is what the phone would make`, String(r.body).replace(/^\ufeff/, ""), toCsv(here, t).replace(/^\ufeff/, ""));
  }
});

await step("bank messages become payments, once", async () => {
  alerts = (await call("POST", "/v1/alerts-key", owner)).body.token;
  const sms = "Dear Customer, Rs.240.00 credited to your A/c XX1234 on 22-12-26 from VPA sunita.g@okaxis (UPI Ref No 635612345678).-HDFC Bank";
  const a = (await call("POST", "/v1/inbox", alerts, { text: sms })).body;
  is("one payment", [a.status, a.added, a.repeated], ["read", 1, 0]);
  const b = (await call("POST", "/v1/inbox", alerts, { message: sms })).body;
  is("the same message again adds nothing", [b.added, b.repeated], [0, 1]);
  is("owner's phone gets it", (await pull(owner)).entries.filter((e) => e.kind === "payment").map((e) => [e.by, (e.data as Any).amount, (e.data as Any).payer]), [["import", 240, "sunita.g"]]);
  const big = (await call("POST", "/v1/inbox", alerts, { text: "Rs.9,800.00 credited to A/c XX1234 on 22-12-26 at 23:40:02 from VPA qx77@ybl (UPI Ref No 635612349999)" })).body;
  is("an odd one is flagged at once", big.warnings.length, 1);
  is("OTP is not kept", (await call("POST", "/v1/inbox", alerts, { text: "482911 is your OTP for Rs 500. Do not share it." })).body.status, "ignored");
  is("nor money going out", (await call("POST", "/v1/inbox", alerts, { text: "Rs.500.00 debited from A/c XX1234 to VPA shop@okaxis" })).body.status, "ignored");
  is("no trace of the OTP", (db.prepare("SELECT count(*) AS c FROM inbox WHERE body LIKE '%482911%'").get() as Any).c, 0);
  const odd = (await call("POST", "/v1/inbox", alerts, { text: "Rs 75 jama. Credit khata XX99" })).body;
  const seen = await pull(owner);
  is("new wording waits for a person", [odd.status, seen.review >= 0], ["review", true]);
  for (const [m, p] of [["GET", "/v1/entries"], ["POST", "/v1/entries"], ["POST", "/v1/ask"], ["GET", "/v1/export"]]) is(`alerts key can't ${m} ${p}`, (await call(m, p, alerts, { text: "x", entries: [] })).status, 403);
  is("an order waits for the owner", (await call("POST", "/v1/inbox", owner, { source: "order", text: "2 maggi, 1 kg cheeni bhej do" })).body.status, "review");
  const box = (await call("GET", "/v1/inbox", owner)).body.inbox;
  is("both listed", box.map((x: Any) => x.source).sort(), ["order", "sms"]);
  is("dealt with", (await call("POST", `/v1/inbox/${box[0].id}`, owner, { status: "done" })).status, 200);
  is("only once", (await call("POST", `/v1/inbox/${box[0].id}`, owner, { status: "done" })).status, 404);
});

await step("the server and the phone give the same answers", async () => {
  const here = buildShop({ ...mine, entries: (await pull(owner)).entries }, clock);
  for (const q of ["aaj kitna dhanda hua", "Gupta ji ka kitna udhaar hai", "how many maggi are left", "આજે કેટલો વકરો થયો", "मॅगी किती शिल्लक आहे", "Suresh ko 200 udhaar likho"]) {
    const r = (await call("POST", "/v1/ask", owner, { text: q })).body.answer;
    const p = ask(q, here).answer;
    is(q, [r.text, r.facts, r.cards], JSON.parse(JSON.stringify([p.text, p.facts, p.cards])));
  }
  const before = (await pull(owner)).next;
  const w = (await call("POST", "/v1/ask", owner, { text: "Gupta ji ko 90 udhaar likho" })).body.answer;
  is("a change is only proposed", [w.pending.drafts.length, (await pull(owner)).next], [1, before]);
  is("briefing in Hindi", (await call("GET", "/v1/briefing?lang=hi", owner)).body.answer.lang, "hi");
});

await step("news reaches the other phone at once", async () => {
  const { next } = await pull(helper);
  const t0 = performance.now();
  const wait = call("GET", `/v1/entries?after=${next}&wait=20`, helper);
  await new Promise((r) => setTimeout(r, 150));
  await call("POST", "/v1/entries", owner, { entries: [entry(mine, { kind: "soldout", data: { itemId: "maggi" } }, "phone-a")] });
  const r = (await wait).body;
  const ms = performance.now() - t0 - 150;
  is("got it", r.entries.map((e: Entry) => e.kind), ["soldout"]);
  is(`within half a second (${ms.toFixed(0)} ms)`, ms < 500);
  const rename = call("GET", `/v1/entries?after=${r.next}&wait=20`, helper);
  await new Promise((x) => setTimeout(x, 100));
  await call("PATCH", "/v1/shop", owner, { name: "Sharma Kirana Store" });
  is("a new name arrives too", (await rename).body.shop.name, "Sharma Kirana Store");
});

await step("shops can't see each other", async () => {
  const other = newSeed("stationery", false, clock, { id: "shop-other0001", name: "Raj Stationery" });
  const r = (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-z" }, shop: other })).body;
  is("its own ledger is empty", (await pull(r.token)).entries.length, 0);
  // The same entry id in another shop is a different entry, and reveals nothing.
  is("same id, separate books", (await call("POST", "/v1/entries", r.token, { entries: [{ ...written[2], data: { customerId: "x", amount: 5 } }] })).body.saved, 1);
  is("Sharma's entry is untouched", ((await pull(owner)).entries.find((e) => e.id === written[2].id)?.data as Any).amount, 340);
  const theirs = (await call("GET", "/v1/devices", owner)).body.devices.map((d: Any) => d.id);
  is("can't remove another shop's phone", (await call("DELETE", `/v1/devices/${theirs[0]}`, r.token)).status, 404);
  is("a sample shop gets its own id", /^shop-/.test((await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-z" }, shop: newSeed("kirana", true, clock) })).body.shop.id));
});

await step("a removed phone is cut off, even in the middle of waiting", async () => {
  const { next } = await pull(helper);
  const wait = call("GET", `/v1/entries?after=${next}&wait=20`, helper);
  await new Promise((r) => setTimeout(r, 80));
  const d = (await call("GET", "/v1/devices", owner)).body.devices.find((x: Any) => x.name === "Raju's phone");
  is("removed", (await call("DELETE", `/v1/devices/${d.id}`, owner)).status, 200);
  is("told to clear up", (await wait).body.error, "removed");
  is("and stays out", (await call("GET", "/v1/entries", helper)).body.error, "removed");
  is("a made-up token is just unknown", (await call("GET", "/v1/entries", "x".repeat(43))).body.error, "unknown");
});

await step("a lost phone: the owner links a new one and gets everything back", async () => {
  const r = (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-new" } })).body;
  is("choose the shop", r.choose.some((s: Any) => s.id === mine.id));
  const n = (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-new", name: "New phone" }, shopId: mine.id })).body;
  is("all entries", (await pull(n.token)).entries.length, (await pull(owner)).entries.length);
});

await step("the database itself refuses to rewrite history", async () => {
  const tries = (sql: string) => {
    try {
      db.exec(sql);
      return "allowed";
    } catch (e) {
      return (e as Error).message;
    }
  };
  is("change", tries(`UPDATE entry SET data = '{}' WHERE shop_id = '${mine.id}'`), "entries are never changed");
  is("delete", tries(`DELETE FROM entry WHERE shop_id = '${mine.id}'`), "entries are never deleted");
});

await step("rude requests get short answers", async () => {
  is("not JSON", (await call("POST", "/v1/link", undefined, {}, { "content-type": "text/plain" })).status, 415);
  is("broken JSON", (await fetch(`${base}/v1/link`, { method: "POST", headers: { "content-type": "application/json" }, body: "{oops" })).status, 400);
  is("too many entries", (await call("POST", "/v1/entries", owner, { entries: Array(1001).fill(written[0]) })).status, 400);
  const huge = await fetch(`${base}/v1/entries`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${owner}` }, body: JSON.stringify({ entries: ["x".repeat(4_100_000)] }) }).then((r) => r.status, () => 413);
  is("too big", huge, 413);
  is("no such page", (await call("GET", "/v1/nope", owner)).status, 404);
  is("no login", (await call("GET", "/v1/entries")).status, 401);
  is("strange website is not let in", (await call("GET", "/health", undefined, undefined, { origin: "https://evil.example" })).headers.get("access-control-allow-origin"), null);
  is("this computer's own pages are", (await call("GET", "/health", undefined, undefined, { origin: "http://localhost:5173" })).headers.get("access-control-allow-origin"), "http://localhost:5173");
  is("health says nothing about shops", Object.keys((await call("GET", "/health")).body), ["galla", "ok", "up"]);
});

await step("a year of a busy shop stays quick", async () => {
  const big = newSeed("kirana", false, clock, { id: "shop-busy00001", name: "Busy" });
  big.start = "2025-12-22";
  const t = (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "phone-busy" }, shop: big })).body.token;
  const all: Entry[] = [];
  for (let i = 0; i < 20_000; i++) all.push({ id: `b${i}`, shop: big.id, device: "phone-busy", by: "owner", at: new Date(Date.parse("2025-12-22T04:00:00Z") + i * 1_570_000).toISOString(), day: new Date(Date.parse("2025-12-22T04:00:00Z") + i * 1_570_000).toISOString().slice(0, 10), kind: "credit", data: { customerId: `c${i % 60}`, amount: i % 3 ? 40 : -60 } });
  let t0 = performance.now();
  for (let i = 0; i < all.length; i += 1000) await call("POST", "/v1/entries", t, { entries: all.slice(i, i + 1000) });
  const up = performance.now() - t0;
  t0 = performance.now();
  let next = 0;
  let n = 0;
  for (;;) {
    const r = (await call("GET", `/v1/entries?after=${next}&limit=2000`, t)).body;
    n += r.entries.length;
    next = r.next;
    if (!r.more) break;
  }
  const down = performance.now() - t0;
  await call("POST", "/v1/ask", t, { text: "udhaar" });
  t0 = performance.now();
  await call("POST", "/v1/ask", t, { text: "total udhaar kitna hai" });
  const answer = performance.now() - t0;
  is("20,000 entries there and back", n, 20_000);
  console.log(`       20,000 entries: sent in ${(up / 1000).toFixed(1)} s, read back in ${(down / 1000).toFixed(1)} s, a question answered in ${answer.toFixed(0)} ms`);
  is("answers in under half a second", answer < 500);
});

await step("deleting a shop leaves nothing behind", async () => {
  is("needs its name", (await call("DELETE", "/v1/shop", owner, { name: "wrong" })).status, 400);
  is("deleted", (await call("DELETE", "/v1/shop", owner, { name: "Sharma Kirana Store" })).body.deleted);
  for (const t of ["shop", "device", "entry", "inbox", "pair_code"]) is(`${t} empty`, (db.prepare(`SELECT count(*) AS c FROM ${t} WHERE ${t === "shop" ? "id" : "shop_id"} = ?`).get(mine.id) as Any).c, 0);
  is("its phones are told", (await call("GET", "/v1/entries", accountant)).body.error, "removed");
});

await step("guessing codes gets nowhere", async () => {
  let last = 0;
  for (let i = 0; i < 8; i++) last = (await call("POST", "/v1/link", undefined, { code: String(100000 + i), device: { id: "thief" } })).status;
  is("locked out", last, 429);
  is("even with the right code, for a while", (await call("POST", "/v1/link", undefined, { code: SETUP, device: { id: "thief" }, shop: mine })).status, 429);
});

is("no crash in the server's log", errors, []);
app.stop();
server.closeAllConnections();
await new Promise((ok) => server.close(ok));
db.close();

/* The real program: start, save, stop, start again, and restore from its own copy. */
await step("records survive a restart, and the copy can be restored", async () => {
  const run = (dir: string) =>
    new Promise<{ url: string; code: string; stop: () => Promise<void>; crash: () => Promise<void> }>((ok, no) => {
      const p = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", fileURLToPath(new URL("./main.ts", import.meta.url)), "--port", "0", "--data", dir], { stdio: ["ignore", "pipe", "pipe", "ipc"] });
      let out = "";
      const timer = setTimeout(() => (p.kill(), no(new Error(`didn't start: ${out}`))), 15_000);
      p.stderr!.on("data", (d) => (out += d));
      p.stdout!.on("data", (d) => {
        out += d;
        const url = /On this computer:\s+(\S+)/.exec(out)?.[1];
        const code = /Setup code:\s+(\w{4} \w{4})/.exec(out)?.[1];
        if (!url || !code || !/Records:/.test(out)) return;
        clearTimeout(timer);
        const gone = new Promise<void>((done) => p.once("exit", () => done()));
        ok({ url: url.replace("localhost", "127.0.0.1"), code, stop: () => (p.send("shutdown"), gone), crash: () => (p.kill("SIGKILL"), gone) });
      });
    });
  const dir = join(folder, "real");
  const post = (url: string, path: string, token: string, body: unknown) => fetch(url + path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }).then((r) => r.json() as Promise<Any>);
  const read = (url: string, token: string, from = "") => fetch(`${url}/v1/entries${from}`, { headers: { authorization: `Bearer ${token}` } }).then((r) => r.json() as Promise<Any>);
  let s = await run(dir);
  const { token } = await post(s.url, "/v1/link", "", { code: s.code, device: { id: "phone-a" }, shop: mine });
  is("saved", (await post(s.url, "/v1/entries", token, { entries: written })).saved, written.length);
  await s.crash();
  s = await run(dir);
  is("still there after a crash, same login", (await read(s.url, token)).entries.length, written.length);
  await s.stop();
  const copies = () =>
    readdirSync(join(dir, "backup"))
      .sort()
      .map((f) => {
        const c = new DatabaseSync(join(dir, "backup", f), { readOnly: true });
        const rows = c.prepare("SELECT * FROM entry ORDER BY n").all() as Any[];
        c.close();
        return { f, rows };
      });
  is("a copy was made", copies().length > 0);
  const { f: copy, rows } = copies().at(-1)!;
  copyFileSync(join(dir, "backup", copy), join(folder, "older.db"));
  const back = buildShop({ ...mine, entries: rows.map((r) => ({ id: r.id, shop: r.shop_id, device: r.phone, by: r.by, at: r.at, day: r.day, kind: r.kind, data: JSON.parse(r.data) })) as Entry[] }, clock);
  const was = buildShop({ ...mine, entries: written }, clock);
  is("the restored shop is the same shop", [back.stock, back.credit, back.todayRec, back.closed], [was.stock, was.credit, was.todayRec, was.closed]);

  // The copy goes in after more was written. The phones still have those entries, and must be asked for them.
  s = await run(dir);
  const more = [entry(mine, { kind: "credit", data: { customerId: "gupta", amount: 75 } }, "phone-a")];
  is("one more after the copy", (await post(s.url, "/v1/entries", token, { entries: more })).saved, 1);
  const ahead = await read(s.url, token);
  is("the phone knows the last entry it read", [ahead.next, ahead.mark], [written.length + 1, more[0].id]);
  is("same server, nothing to send again", !(await read(s.url, token, `?after=${ahead.next}&mark=${ahead.mark}`)).behind);
  await s.stop();
  is("stopping makes one more copy, with the last entry in it", copies().at(-1)!.rows.length, written.length + 1);
  for (const f of readdirSync(dir)) if (f.startsWith("galla.db")) rmSync(join(dir, f));
  copyFileSync(join(folder, "older.db"), join(dir, "galla.db"));
  s = await run(dir);
  is("the fuller copy isn't replaced by the older one", copies().some((c) => c.rows.length === written.length + 1));
  const behind = await read(s.url, token, `?after=${ahead.next}&mark=${ahead.mark}`);
  is("an older copy says it is behind", [behind.behind, behind.next, behind.entries.length], [true, 0, 0]);
  is("sending everything again fills the gap", (await post(s.url, "/v1/entries", token, { entries: [...written, ...more] })).saved, 1);
  const whole = await read(s.url, token);
  is("and the server has it all", [whole.entries.length, whole.mark], [written.length + 1, more[0].id]);
  await s.stop();
});

rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
console.log(`\n${good} checks passed${bad.length ? `, ${bad.length} failed:\n- ${bad.join("\n- ")}` : ", none failed"}.`);
process.exitCode = bad.length ? 1 : 0;
