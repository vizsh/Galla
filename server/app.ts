/* What the server does for a shop: keeps a copy of its ledger, keeps its phones in step, takes in
   bank alerts, and answers the same questions as the phone with the same code.
   The phone never needs it to work. If it is off, entries wait on the phone. */
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { DatabaseSync } from "node:sqlite";
import { t } from "../src/app/brain/format.ts";
import { ask, type Context } from "../src/app/brain/index.ts";
import { checkPayment } from "../src/app/brain/skills.ts";
import { learn } from "../src/app/brain/model.ts";
import { TABLES, toCsv, type Table } from "../src/app/data/exports.ts";
import { buildShop } from "../src/app/data/generate.ts";
import { newPayments, parseUpiSms, toPayment } from "../src/app/data/imports.ts";
import { checkEntry, HELPER_KINDS, toEntry, type Entry, type ShopSeed } from "../src/app/data/ledger.ts";
import { PACKS } from "../src/app/data/packs/index.ts";
import { FULL_LANGS, type FullLang, type LangCode, type ShopData, type ShopTypeId } from "../src/app/data/types.ts";
import { atOnce, type DeviceRow, type InboxRow, type ServerRole, type ShopRow } from "./db.ts";
import { Limit, readJson, Refuse, sendFile, sendJson, sendSite } from "./http.ts";

export type Options = {
  /** Folder with the built website, if this server should hand it out too. */
  site?: string;
  /** Other websites whose pages may talk to this server. */
  origins?: string[];
  /** Typed once on the owner's phone to put a shop on this server. Shown in the server's own window. */
  setupCode: string;
  /** Addresses where other phones can find this server. None when it only answers this computer. */
  reach?: () => string[];
  log?: (line: string) => void;
  now?: () => Date;
};

// The trained part of the understanding, before the first question comes in.
await learn();

type Call = { req: IncomingMessage; res: ServerResponse; url: URL; body: Record<string, unknown>; device: DeviceRow };
type Handler = (c: Call) => unknown | Promise<unknown>;

const ROLES: ServerRole[] = ["owner", "helper", "accountant"];
const hash = (x: string) => createHash("sha256").update(x).digest("hex");
const tidyCode = (x: unknown) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 32);
const text = (x: unknown, max: number, what: string): string => {
  if (typeof x !== "string" || !x.trim() || x.length > max) throw new Refuse(400, "bad_input", `${what} is missing or too long.`);
  return x.trim();
};

/** What a helper's phone is sent: what it may write itself, and the lists it needs for that. Takings, payments, costs and dues
    stay with the owner, and so does any kind of entry that isn't named here. */
const SHOWN = new Set<Entry["kind"]>([...HELPER_KINDS, "item", "supplier", "price"]);
function forHelper(e: Entry): Entry | undefined {
  if (!SHOWN.has(e.kind)) return undefined;
  // The owner's own reminders are the owner's business.
  if (e.kind === "note" && e.by !== "helper") return undefined;
  if (e.kind === "sale") return { ...e, data: { ...e.data, amount: 0 } };
  if (e.kind === "delivery") return { ...e, data: { ...e.data, total: 0, lines: e.data.lines.map((l) => ({ ...l, cost: 0 })) } };
  if (e.kind === "item") return { ...e, data: { ...e.data, cost: 0, costKnown: undefined } };
  if (e.kind === "price") return { ...e, data: { ...e.data, cost: undefined } };
  return e;
}

export function createApp(db: DatabaseSync, opt: Options) {
  const now = opt.now ?? (() => new Date());
  const iso = () => now().toISOString();
  const log = opt.log ?? (() => {});

  const q = {
    shop: db.prepare("SELECT * FROM shop WHERE id = ?"),
    shops: db.prepare("SELECT * FROM shop ORDER BY created_at DESC LIMIT 100"),
    addShop: db.prepare("INSERT INTO shop (id, type, name, area, seed, start, sample, clock, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    editShop: db.prepare("UPDATE shop SET name = ?, area = ?, clock = ? WHERE id = ?"),
    nextN: db.prepare("UPDATE shop SET last_n = last_n + 1 WHERE id = ? RETURNING last_n"),
    delShop: db.prepare("DELETE FROM shop WHERE id = ?"),
    device: db.prepare("SELECT * FROM device WHERE token_hash = ?"),
    devices: db.prepare("SELECT * FROM device WHERE shop_id = ? AND removed_at IS NULL ORDER BY created_at"),
    addDevice: db.prepare("INSERT INTO device (id, shop_id, phone, role, name, token_hash, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"),
    seen: db.prepare("UPDATE device SET last_seen = ? WHERE id = ?"),
    dropDevice: db.prepare("UPDATE device SET removed_at = ? WHERE id = ? AND shop_id = ? AND removed_at IS NULL"),
    replaceLogins: db.prepare("UPDATE device SET removed_at = ? WHERE shop_id = ? AND phone = ? AND role != 'alerts' AND removed_at IS NULL"),
    addCode: db.prepare("INSERT INTO pair_code (code_hash, shop_id, role, expires_at) VALUES (?, ?, ?, ?)"),
    useCode: db.prepare("DELETE FROM pair_code WHERE code_hash = ? RETURNING *"),
    oldCodes: db.prepare("DELETE FROM pair_code WHERE expires_at < ?"),
    noCodes: db.prepare("DELETE FROM pair_code"),
    hasEntry: db.prepare("SELECT n, phone, kind FROM entry WHERE shop_id = ? AND id = ?"),
    addEntry: db.prepare("INSERT INTO entry (shop_id, n, id, device_id, phone, by, at, day, kind, data, got_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    entries: db.prepare("SELECT * FROM entry WHERE shop_id = ? AND n > ? ORDER BY n LIMIT ?"),
    at: db.prepare("SELECT id FROM entry WHERE shop_id = ? AND n = ?"),
    addInbox: db.prepare("INSERT INTO inbox (id, shop_id, source, got_at, body, status, note) VALUES (?, ?, ?, ?, ?, ?, ?)"),
    inbox: db.prepare("SELECT * FROM inbox WHERE shop_id = ? AND status = 'review' ORDER BY got_at DESC LIMIT 100"),
    waiting: db.prepare("SELECT count(*) AS c FROM inbox WHERE shop_id = ? AND status = 'review'"),
    settle: db.prepare("UPDATE inbox SET status = ? WHERE id = ? AND shop_id = ? AND status = 'review'"),
    emptyInbox: db.prepare("UPDATE inbox SET body = '' WHERE status != 'review' AND got_at < ? AND body != ''"),
    audit: db.prepare("INSERT INTO audit (at, shop_id, device_id, action, detail) VALUES (?, ?, ?, ?, ?)"),
    gone: db.prepare("SELECT 1 FROM gone WHERE token_hash = ?"),
    addGone: db.prepare("INSERT OR IGNORE INTO gone SELECT token_hash, ? FROM device WHERE shop_id = ?"),
    oldGone: db.prepare("DELETE FROM gone WHERE at < ?"),
  };
  type Raw = { n: number; id: string; phone: string; by: string; at: string; day: string; kind: string; data: string };
  const toRead = (shop: string, r: Raw) => ({ id: r.id, shop, device: r.phone, by: r.by, at: r.at, day: r.day, kind: r.kind, data: JSON.parse(r.data) }) as Entry;
  const shopRow = (id: string) => q.shop.get(id) as ShopRow | undefined;
  const info = (s: ShopRow) => ({ id: s.id, type: s.type, name: s.name, area: s.area, seed: s.seed, start: s.start, sample: !!s.sample, clock: JSON.parse(s.clock) as ShopSeed["clock"] });

  /* ───────── the shop, worked out from its entries ───────── */

  const open = new Map<string, { n: number; entries: Entry[] }>();
  function seedOf(id: string): ShopSeed {
    const row = shopRow(id);
    if (!row) throw new Refuse(404, "no_shop", "That shop isn't on this server.");
    let c = open.get(id);
    open.delete(id);
    c ??= { n: 0, entries: [] };
    while (c.n < row.last_n) {
      const more = q.entries.all(id, c.n, 5000) as Raw[];
      if (!more.length) break;
      c = { n: more[more.length - 1].n, entries: [...c.entries, ...more.map((r) => toRead(id, r))] };
    }
    // Most recently used last, so the oldest is the one dropped.
    open.set(id, c);
    if (open.size > 40) open.delete(open.keys().next().value!);
    return { ...info(row), entries: c.entries };
  }
  const shopOf = (id: string): ShopData => buildShop(seedOf(id), now());

  /* ───────── phones waiting for news ───────── */

  const waiting = new Map<string, Set<() => void>>();
  const wake = (shop: string) => {
    const w = waiting.get(shop);
    waiting.delete(shop);
    w?.forEach((f) => f());
  };
  function news(shop: string, ms: number, req: IncomingMessage): Promise<void> {
    return new Promise((ok) => {
      const set = waiting.get(shop) ?? new Set();
      waiting.set(shop, set);
      const done = () => {
        clearTimeout(timer);
        set.delete(done);
        req.socket.off("close", done);
        ok();
      };
      const timer = setTimeout(done, ms);
      set.add(done);
      req.socket.once("close", done);
    });
  }

  /* ───────── logins ───────── */

  const wrong = new Limit(6, 10 * 60_000);
  const wrongAll = new Limit(60, 10 * 60_000);
  const asks = new Limit(300, 60_000);

  function login(req: IncomingMessage): DeviceRow {
    const token = /^Bearer ([\w-]{20,100})$/.exec(req.headers.authorization ?? "")?.[1];
    if (!token) throw new Refuse(401, "unknown", "This phone isn't linked.");
    const h = hash(token);
    const d = q.device.get(h) as DeviceRow | undefined;
    if (d?.removed_at || (!d && q.gone.get(h))) throw new Refuse(401, "removed", "The owner has removed this phone.");
    if (!d) throw new Refuse(401, "unknown", "This phone isn't linked.");
    const wait = asks.wait(d.id);
    if (wait) throw new Refuse(429, "slow_down", "Too many requests.", wait);
    asks.hit(d.id);
    if (!d.last_seen || now().getTime() - Date.parse(d.last_seen) > 60_000) q.seen.run(iso(), d.id);
    return d;
  }
  const only = (d: DeviceRow, ...roles: ServerRole[]) => {
    if (!roles.includes(d.role)) throw new Refuse(403, "not_allowed", "This login can't do that.");
  };
  const note = (d: Pick<DeviceRow, "shop_id" | "id">, action: string, detail = "") => q.audit.run(iso(), d.shop_id, d.id, action, detail);

  function addDevice(shop: string, role: ServerRole, phone: string, name: string) {
    const token = randomBytes(32).toString("base64url");
    const id = `d-${randomBytes(6).toString("hex")}`;
    q.addDevice.run(id, shop, phone, role, name, hash(token), iso(), iso());
    return { token, id };
  }

  /* ───────── saving entries ───────── */

  type Refusal = { id: string; why: string };
  function save(d: DeviceRow, list: unknown[]): { saved: number; refused: Refusal[] } {
    const refused: Refusal[] = [];
    let saved = 0;
    atOnce(db, () => {
      for (const x of list) {
        const bad = checkEntry(x);
        const e = x as Entry;
        const no = (why: string) => void refused.push({ id: String((x as { id?: unknown })?.id ?? "").slice(0, 64), why });
        if (bad) {
          no(bad);
          continue;
        }
        if (Date.parse(e.at) > now().getTime() + 26 * 3_600_000) {
          no("this phone's clock is ahead");
          continue;
        }
        let { by, device } = e;
        if (d.role === "helper") {
          if (!HELPER_KINDS.has(e.kind)) {
            no("only the owner can do this");
            continue;
          }
          if (e.kind === "undo") {
            const was = q.hasEntry.get(d.shop_id, e.data.id) as Raw | undefined;
            if (was && was.phone !== d.phone) {
              no("only the owner can undo this");
              continue;
            }
          }
          by = "helper";
          device = d.phone;
        }
        // The same entry sent twice is one entry. That is what makes a patchy network safe.
        if (q.hasEntry.get(d.shop_id, e.id)) continue;
        const { last_n } = q.nextN.get(d.shop_id) as { last_n: number };
        q.addEntry.run(d.shop_id, last_n, e.id, d.id, device, by, e.at, e.day, e.kind, JSON.stringify(e.data), iso());
        saved++;
      }
    });
    if (saved) wake(d.shop_id);
    return { saved, refused };
  }

  /* ───────── the calls ───────── */

  const calls: Record<string, Handler> = {
    /** Send what this phone has written. Repeating it is harmless. */
    "POST /v1/entries": ({ device, body }) => {
      only(device, "owner", "helper");
      const list = body.entries;
      if (!Array.isArray(list) || list.length > 1000) throw new Refuse(400, "bad_input", "Send up to 1,000 entries at a time.");
      return save(device, list);
    },

    /** Everything after number `after`. With `wait`, answers as soon as something new arrives.
        `mark` is the entry the phone last read. If that isn't what sits at that number here, this
        server was restored from an older copy, and `behind` asks the phone to send everything again. */
    "GET /v1/entries": async ({ device, url, req }) => {
      only(device, "owner", "helper", "accountant");
      const after = Math.max(0, Math.floor(Number(url.searchParams.get("after")) || 0));
      const wait = Math.min(25, Math.max(0, Number(url.searchParams.get("wait")) || 0));
      const limit = Math.min(2000, Math.max(1, Number(url.searchParams.get("limit")) || 1000));
      const idAt = (n: number) => (n ? (q.at.get(device.shop_id, n) as { id: string } | undefined)?.id : undefined);
      const mark = url.searchParams.get("mark");
      const behind = after > 0 && !!mark && idAt(after) !== mark;
      let rows = behind ? [] : (q.entries.all(device.shop_id, after, limit) as Raw[]);
      if (!rows.length && wait && !behind) {
        const was = JSON.stringify([shopRow(device.shop_id), q.waiting.get(device.shop_id)]);
        const until = Date.now() + wait * 1000;
        while (!rows.length && Date.now() < until && !req.socket.destroyed) {
          await news(device.shop_id, until - Date.now(), req);
          // The owner may have removed this phone while it was waiting.
          login(req);
          rows = q.entries.all(device.shop_id, after, limit) as Raw[];
          if (JSON.stringify([shopRow(device.shop_id), q.waiting.get(device.shop_id)]) !== was) break;
        }
      }
      const row = shopRow(device.shop_id);
      if (!row) throw new Refuse(401, "removed", "This shop was deleted.");
      const all = rows.map((r) => toRead(device.shop_id, r));
      const next = behind ? 0 : rows.length ? rows[rows.length - 1].n : Math.min(after, row.last_n);
      return {
        ...(behind ? { behind } : {}),
        entries: device.role === "helper" ? all.flatMap((e) => forHelper(e) ?? []) : all,
        next,
        mark: idAt(next),
        more: next < row.last_n,
        shop: info(row),
        role: device.role,
        review: device.role === "owner" ? (q.waiting.get(device.shop_id) as { c: number }).c : 0,
        ...(device.role === "helper" ? {} : { names: Object.fromEntries((q.devices.all(device.shop_id) as DeviceRow[]).filter((d) => d.role !== "alerts").map((d) => [d.phone, d.name])) }),
      };
    },

    "PATCH /v1/shop": ({ device, body }) => {
      only(device, "owner");
      const s = shopRow(device.shop_id)!;
      const clock = body.clock as ShopSeed["clock"] | undefined;
      const okClock = clock && Number.isInteger(clock.offsetDays) && Math.abs(clock.offsetDays) < 400 && (clock.hour === undefined || (clock.hour >= 0 && clock.hour < 24));
      q.editShop.run(
        body.name === undefined ? s.name : text(body.name, 60, "The shop's name"),
        body.area === undefined ? s.area : String(body.area).trim().slice(0, 60),
        // Only a sample shop can be moved in time.
        s.sample && okClock ? JSON.stringify({ offsetDays: clock.offsetDays, ...(clock.hour === undefined ? {} : { hour: clock.hour }) }) : s.clock,
        s.id,
      );
      wake(s.id);
      return { shop: info(shopRow(s.id)!) };
    },

    /** Everything about the shop, gone for good. The name has to be typed to prove it's meant. */
    "DELETE /v1/shop": ({ device, body }) => {
      only(device, "owner");
      const s = shopRow(device.shop_id)!;
      if (String(body.name ?? "").trim() !== s.name) throw new Refuse(400, "name_differs", "Type the shop's name to delete it.");
      atOnce(db, () => {
        note(device, "shop deleted");
        q.addGone.run(iso(), s.id);
        q.delShop.run(s.id);
      });
      open.delete(s.id);
      wake(s.id);
      return { deleted: true };
    },

    /** A six-digit code for another phone. It works once, for ten minutes. */
    "POST /v1/codes": ({ device, body }) => {
      only(device, "owner");
      const role = body.role as ServerRole;
      if (!ROLES.includes(role)) throw new Refuse(400, "bad_input", "Choose owner, helper or accountant.");
      q.oldCodes.run(iso());
      for (let i = 0; i < 20; i++) {
        const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
        try {
          q.addCode.run(hash(code), device.shop_id, role, new Date(now().getTime() + 10 * 60_000).toISOString());
        } catch {
          continue;
        }
        note(device, "code made", role);
        return { code, role, minutes: 10, at: opt.reach?.() ?? [] };
      }
      throw new Refuse(503, "try_again", "Try again.");
    },

    /** A key for an app that forwards bank SMS. It can only drop messages in; it can't read anything. */
    "POST /v1/alerts-key": ({ device }) => {
      only(device, "owner");
      const made = addDevice(device.shop_id, "alerts", "sms", "Bank SMS");
      note(device, "alerts key made", made.id);
      return { token: made.token, id: made.id, at: opt.reach?.() ?? [] };
    },

    "GET /v1/devices": ({ device }) => {
      only(device, "owner");
      return { devices: (q.devices.all(device.shop_id) as DeviceRow[]).map((d) => ({ id: d.id, name: d.name, role: d.role, since: d.created_at, seen: d.last_seen, me: d.id === device.id })) };
    },
    "DELETE /v1/devices/:id": ({ device, url }) => {
      const which = decodeURIComponent(url.pathname.split("/")[3]);
      const id = which === "me" ? device.id : which;
      if (id !== device.id) only(device, "owner");
      const { changes } = q.dropDevice.run(iso(), id, device.shop_id);
      if (!changes) throw new Refuse(404, "no_device", "That phone isn't linked.");
      note(device, "phone removed", id);
      wake(device.shop_id);
      return { removed: id };
    },

    /** Bank alerts go straight into the books. Anything else waits for the owner to look at it. */
    "POST /v1/inbox": ({ device, body }) => {
      only(device, "owner", "helper", "alerts");
      const source = device.role === "alerts" ? "sms" : String(body.source ?? "");
      if (!["sms", "order", "note"].includes(source)) throw new Refuse(400, "bad_input", "Say what this is: sms, order or note.");
      const said = text(body.text ?? body.message ?? body.body, 20_000, "The message");
      const id = `in-${randomBytes(8).toString("hex")}`;
      if (source !== "sms") {
        q.addInbox.run(id, device.shop_id, source, iso(), said, "review", "");
        wake(device.shop_id);
        return { id, status: "review", added: 0 };
      }
      // One-time passwords are never written down, not even for a moment.
      if (/\botp\b|one[- ]time pass|verification code|do not share/i.test(said)) return { id: "", status: "ignored", added: 0 };
      const s = shopOf(device.shop_id);
      const read = parseUpiSms(said, s.today, s.hour);
      if (!read.length) {
        // Money seems to have come in, but the wording is new: the owner decides, and we learn the format.
        const maybe = /(?:rs\.?|inr|₹)\s*\d/i.test(said) && /credit|receiv|deposit|जमा|मिले|મળ્યા/i.test(said) && !/debited|requested|will be|due/i.test(said);
        if (!maybe) return { id: "", status: "ignored", added: 0 };
        q.addInbox.run(id, device.shop_id, source, iso(), said, "review", "new wording");
        wake(device.shop_id);
        return { id, status: "review", added: 0 };
      }
      const fresh = newPayments(read, s);
      const entries = fresh.map((p) => toEntry(toPayment(p, s), { shop: s.id, device: device.phone, by: "import", today: s.today, now: now() }));
      // The bank's own words are kept 30 days, so a wrong reading can be traced.
      q.addInbox.run(id, device.shop_id, source, iso(), said, "read", "");
      const { saved } = save({ ...device, role: "owner" }, entries);
      const after = shopOf(device.shop_id);
      const warnings = device.role === "helper" ? [] : entries.flatMap((e) => {
        const p = after.payments.find((x) => x.id === e.id);
        const v = p && checkPayment(after, p).verdict;
        return v && v.level !== "normal" ? [{ amount: p.amount, level: v.level }] : [];
      });
      return { id, status: "read", added: saved, repeated: read.length - fresh.length, warnings };
    },
    "GET /v1/inbox": ({ device }) => {
      only(device, "owner");
      return { inbox: (q.inbox.all(device.shop_id) as InboxRow[]).map((x) => ({ id: x.id, source: x.source, at: x.got_at, text: x.body, note: x.note })) };
    },
    "POST /v1/inbox/:id": ({ device, url, body }) => {
      only(device, "owner");
      const status = body.status === "ignored" ? "ignored" : "done";
      const { changes } = q.settle.run(status, decodeURIComponent(url.pathname.split("/")[3]), device.shop_id);
      if (!changes) throw new Refuse(404, "not_there", "Already dealt with.");
      wake(device.shop_id);
      return { status };
    },

    /** The same brain as the phone's. It proposes; saving is always a separate, signed step. */
    "POST /v1/ask": ({ device, body }) => {
      only(device, "owner", "helper", "accountant");
      const said = text(body.text, 600, "The question");
      const ctx = (body.ctx && typeof body.ctx === "object" ? body.ctx : {}) as Context;
      const r = ask(said, shopOf(device.shop_id), ctx, { fixed: body.lang as LangCode | undefined, role: device.role === "helper" ? "helper" : "owner" });
      return { answer: r.answer, ctx: r.ctx };
    },
    "GET /v1/briefing": ({ device, url }) => {
      only(device, "owner", "accountant");
      const l = url.searchParams.get("lang") as FullLang;
      const lang: FullLang = FULL_LANGS.includes(l) ? l : "en";
      const s = shopOf(device.shop_id);
      return { day: s.today, lang, answer: ask(t(lang, "f_brief"), s, {}, { fixed: lang }).answer };
    },

    "GET /v1/export": ({ device, res }) => {
      only(device, "owner", "accountant");
      note(device, "exported", "all");
      sendFile(res, `galla-${device.shop_id}.json`, "application/json", JSON.stringify({ galla: 1, shop: seedOf(device.shop_id) }));
      return undefined;
    },
    "GET /v1/export/:table": ({ device, url, res }) => {
      only(device, "owner", "accountant");
      const what = url.pathname.split("/")[3].replace(/\.csv$/, "") as Table;
      if (!TABLES.includes(what)) throw new Refuse(404, "no_table", `Choose one of: ${TABLES.join(", ")}.`);
      note(device, "exported", what);
      sendFile(res, `galla-${what}.csv`, "text/csv", toCsv(shopOf(device.shop_id), what));
      return undefined;
    },
  };

  /** A code from the server's window puts a shop here; a code from the owner's phone joins one. */
  function link(req: IncomingMessage, body: Record<string, unknown>) {
    const from = req.socket.remoteAddress ?? "";
    const wait = Math.max(wrong.wait(from), wrongAll.wait("all"));
    if (wait) throw new Refuse(429, "slow_down", "Too many wrong codes. Wait a few minutes.", wait);
    const code = tidyCode(body.code);
    const d = (body.device ?? {}) as { id?: unknown; name?: unknown };
    const phone = text(d.id, 64, "The phone's id");
    const name = String(d.name ?? "").trim().slice(0, 40) || "Phone";

    const a = Buffer.from(hash(code));
    const b = Buffer.from(hash(tidyCode(opt.setupCode)));
    if (code && timingSafeEqual(a, b)) {
      const s = (body.shop ?? {}) as Partial<ShopSeed>;
      // A new phone after the old one was lost: whoever can read the server's window may open its shops.
      if (!body.shop) {
        const shops = q.shops.all() as ShopRow[];
        const pick = shops.find((x) => x.id === body.shopId);
        if (!pick && !shops.length) throw new Refuse(400, "needs_shop", "This server has no shop yet. Set up the shop on this phone first.");
        if (!pick) return { choose: shops.map((x) => ({ id: x.id, name: x.name, area: x.area })) };
        const made = addDevice(pick.id, "owner", phone, name);
        note({ shop_id: pick.id, id: made.id }, "owner linked with the setup code");
        return { token: made.token, role: "owner", created: false, shop: info(pick) };
      }
      if (!s.type || !PACKS[s.type as ShopTypeId]) throw new Refuse(400, "bad_input", "That shop's details are incomplete.");
      if (typeof s.start !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s.start) || !Number.isInteger(s.seed)) throw new Refuse(400, "bad_input", "That shop's details are incomplete.");
      const own = typeof s.id === "string" && /^shop-[\w-]{6,60}$/.test(s.id) ? s.id : `shop-${randomBytes(8).toString("hex")}`;
      const old = shopRow(own);
      const made = atOnce(db, () => {
        if (!old) q.addShop.run(own, s.type!, text(s.name, 60, "The shop's name"), String(s.area ?? "").slice(0, 60), s.seed!, s.start!, s.sample ? 1 : 0, JSON.stringify(s.sample ? (s.clock ?? { offsetDays: 0 }) : { offsetDays: 0 }), iso());
        q.replaceLogins.run(iso(), own, phone);
        return addDevice(own, "owner", phone, name);
      });
      note({ shop_id: own, id: made.id }, old ? "owner linked again" : "shop added");
      return { token: made.token, role: "owner", created: !old, shop: info(shopRow(own)!) };
    }

    const pair = code ? (q.useCode.get(hash(code)) as { shop_id: string; role: ServerRole; expires_at: string } | undefined) : undefined;
    if (!pair || pair.expires_at < iso()) {
      wrong.hit(from);
      wrongAll.hit("all");
      // Someone is guessing: make every open code useless.
      if (wrongAll.wait("all")) q.noCodes.run();
      throw new Refuse(401, "wrong_code", "That code is wrong or too old.");
    }
    wrong.clear(from);
    const made = atOnce(db, () => {
      q.replaceLogins.run(iso(), pair.shop_id, phone);
      return addDevice(pair.shop_id, pair.role, phone, name);
    });
    note({ shop_id: pair.shop_id, id: made.id }, "phone linked", pair.role);
    return { token: made.token, role: pair.role, created: false, shop: info(shopRow(pair.shop_id)!) };
  }

  /* ───────── every request comes through here ───────── */

  const started = Date.now();
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
  const known = (path: string) => path.replace(/^\/v1\/(devices|inbox)\/[^/]+$/, "/v1/$1/:id").replace(/^\/v1\/export\/[^/]+$/, "/v1/export/:table");

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const t0 = performance.now();
    const method = req.method ?? "GET";
    let path = "/";
    try {
      const url = new URL(req.url ?? "/", "http://galla");
      path = url.pathname;
      const origin = req.headers.origin;
      const api = path.startsWith("/v1/") || path === "/health";
      res.setHeader("x-content-type-options", "nosniff");
      if (api && origin && (local.test(origin) || opt.origins?.includes(origin))) {
        res.setHeader("access-control-allow-origin", origin);
        res.setHeader("vary", "origin");
        if (method === "OPTIONS") {
          res.writeHead(204, { "access-control-allow-methods": "GET, POST, PATCH, DELETE", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "600", ...(req.headers["access-control-request-private-network"] ? { "access-control-allow-private-network": "true" } : {}) });
          return void res.end();
        }
      }
      if (path === "/health" && method === "GET") return sendJson(res, 200, { galla: true, ok: true, up: Math.round((Date.now() - started) / 1000) });
      if (!api) {
        if (opt.site && (method === "GET" || method === "HEAD") && sendSite(res, opt.site, path, method === "HEAD")) return;
        throw new Refuse(404, "nothing_here", "Nothing here.");
      }
      if (path === "/v1/link" && method === "POST") return sendJson(res, 200, link(req, await readJson(req)));
      const f = calls[`${method} ${known(path)}`];
      if (!f) throw new Refuse(404, "nothing_here", "Nothing here.");
      const device = login(req);
      const body = method === "GET" ? {} : await readJson(req);
      const out = await f({ req, res, url, body, device });
      if (out !== undefined) sendJson(res, 200, out);
    } catch (e) {
      const no = e instanceof Refuse ? e : undefined;
      // Details go to the server's own window, never to whoever asked.
      if (!no) log(`! ${method} ${known(path)} failed: ${(e as Error)?.stack ?? e}`);
      if (res.headersSent) return void res.end();
      if (no?.wait) res.setHeader("retry-after", String(no.wait));
      if (no?.status === 413) res.setHeader("connection", "close");
      sendJson(res, no?.status ?? 500, { error: no?.code ?? "server", say: no?.message ?? "Something went wrong on the server." });
    } finally {
      log(`${res.statusCode} ${method} ${known(path)} ${(performance.now() - t0).toFixed(0)} ms`);
    }
  }

  return {
    handle,
    /** Once a day: forget what is no longer needed. */
    tidy() {
      const ago = (days: number) => new Date(now().getTime() - days * 86_400_000).toISOString();
      q.oldCodes.run(iso());
      q.emptyInbox.run(ago(30));
      q.oldGone.run(ago(180));
    },
    /** Let waiting phones go, so the server can stop at once. */
    stop: () => [...waiting.keys()].forEach(wake),
  };
}
