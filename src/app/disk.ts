/* Where the records live on this phone. IndexedDB, because a busy shop outgrows localStorage within a year.
   Every save is added at the end and nothing is written over, so two open tabs can't lose each other's entries. */
import type { Entry, ShopSeed } from "./data/ledger.ts";

export type ShopInfo = Omit<ShopSeed, "entries">;
/** The small part, written whole: settings, links and what each shop is. */
export type Main = { v: 2; device: string; shops: ShopInfo[]; active: string; prefs: unknown; links: unknown };
export type Kept = { main?: Main; logs: Map<string, Entry[]> };
export type Change = {
  main?: Main;
  add: { shop: string; entries: Entry[] }[];
  /** Entries to take out, or with no list the whole shop. */
  cut: { shop: string; ids?: Set<string> }[];
};
type Slice = { shop: string; entries: Entry[] };

const NAME = "galla";
/** Left in localStorage: this phone has records in the database, so never start empty if it won't open. */
const MARK = "galla.disk";
export const OLD_KEY = "galla.app.v1";
const BLOCK = 1000;

let db: IDBDatabase | undefined;
/** How this browser keeps things: the database, plain localStorage when there is none, or nothing at all. */
export let how: "db" | "local" | "none" = "none";

const got = <T,>(r: IDBRequest<T>) =>
  new Promise<T>((ok, bad) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
const done = (tx: IDBTransaction) =>
  new Promise<void>((ok, bad) => {
    tx.oncomplete = () => ok();
    tx.onabort = () => bad(tx.error ?? new Error("aborted"));
    tx.onerror = () => bad(tx.error);
  });
const local = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    localStorage.setItem(k, v);
  },
  drop(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* nothing to drop */
    }
  },
};

const connect = () =>
  new Promise<IDBDatabase>((ok, bad) => {
    // Some browsers never answer when their storage is in trouble.
    const late = window.setTimeout(() => bad(new Error("no answer")), 8000);
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("main");
      r.result.createObjectStore("log", { autoIncrement: true }).createIndex("shop", "shop");
      r.result.createObjectStore("talk");
    };
    r.onsuccess = () => (clearTimeout(late), ok(r.result));
    r.onerror = () => (clearTimeout(late), bad(r.error));
  });

/** Opens the records. False when they are there but won't open: the app must say so, not start empty. */
export async function open(): Promise<boolean> {
  try {
    db = await connect();
    db.onversionchange = () => db?.close();
    how = "db";
    try {
      local.set(MARK, "1");
    } catch {
      /* only the warning is lost */
    }
    return true;
  } catch {
    if (local.get(MARK)) return false;
    try {
      local.set("galla.test", "1");
      local.drop("galla.test");
      how = "local";
    } catch {
      how = "none";
    }
    return true;
  }
}

const log = (tx: IDBTransaction) => tx.objectStore("log");
const of = (tx: IDBTransaction, shop: string) => [log(tx).index("shop"), IDBKeyRange.only(shop)] as const;

export async function read(): Promise<Kept> {
  const logs = new Map<string, Entry[]>();
  if (!db) return { logs };
  const tx = db.transaction(["main", "log"]);
  const main = got<Main | undefined>(tx.objectStore("main").get("main"));
  const slices = await got<Slice[]>(log(tx).getAll());
  const seen = new Set<string>();
  const count = new Map<string, number>();
  for (const s of slices) {
    const list = logs.get(s.shop) ?? [];
    for (const e of s.entries) {
      const k = `${s.shop} ${e?.id}`;
      if (!seen.has(k)) list.push(e);
      seen.add(k);
    }
    logs.set(s.shop, list);
    count.set(s.shop, (count.get(s.shop) ?? 0) + 1);
  }
  // Hundreds of small saves read slower than a few large ones.
  for (const [shop, n] of count) if (n > 300 + (logs.get(shop)!.length / BLOCK) * 2) void tidy(shop);
  return { main: await main, logs };
}

async function tidy(shop: string) {
  if (!db) return;
  const tx = db.transaction("log", "readwrite");
  const [index, all] = of(tx, shop);
  const keys = await got(index.getAllKeys(all));
  const entries = (await got<Slice[]>(index.getAll(all))).flatMap((s) => s.entries);
  for (const k of keys) log(tx).delete(k);
  for (let i = 0; i < entries.length; i += BLOCK) log(tx).add({ shop, entries: entries.slice(i, i + BLOCK) } satisfies Slice);
  await done(tx).catch(() => {});
}

/** Everything in one step: either all of it is kept or none of it. */
export async function save(c: Change): Promise<void> {
  if (!db) return;
  // "Strict": on the disk before it is called saved, not just on its way there.
  const tx = db.transaction(["main", "log", "talk"], "readwrite", { durability: c.add.length || c.cut.length ? "strict" : "relaxed" });
  const end = done(tx);
  if (c.main) tx.objectStore("main").put(c.main, "main");
  for (const { shop, ids } of c.cut) {
    const [index, all] = of(tx, shop);
    if (!ids) {
      index.getAllKeys(all).onsuccess = (e) => (e.target as IDBRequest<IDBValidKey[]>).result.forEach((k) => log(tx).delete(k));
      tx.objectStore("talk").delete(shop);
      continue;
    }
    index.openCursor(all).onsuccess = (e) => {
      const at = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
      if (!at) return;
      const s = at.value as Slice;
      const left = s.entries.filter((x) => !ids.has(x.id));
      if (!left.length) at.delete();
      else if (left.length < s.entries.length) at.update({ shop, entries: left } satisfies Slice);
      at.continue();
    };
  }
  for (const { shop, entries } of c.add) for (let i = 0; i < entries.length; i += BLOCK) log(tx).add({ shop, entries: entries.slice(i, i + BLOCK) } satisfies Slice);
  await end;
}

/* ───────── today's conversation ───────── */

export async function readTalks(): Promise<Map<string, unknown>> {
  if (!db) return new Map();
  const s = db.transaction("talk").objectStore("talk");
  const [keys, all] = await Promise.all([got(s.getAllKeys()), got<unknown[]>(s.getAll())]);
  return new Map(keys.map((k, i) => [String(k), all[i]]));
}
export async function saveTalk(shop: string, talk: unknown): Promise<void> {
  if (!db) return;
  const tx = db.transaction("talk", "readwrite");
  const end = done(tx);
  if (talk) tx.objectStore("talk").put(talk, shop);
  else tx.objectStore("talk").delete(shop);
  await end.catch(() => {});
}

/* ───────── the way it was kept before, and for browsers with no database ───────── */

export const readOld = () => local.get(OLD_KEY);
export const dropOld = () => local.drop(OLD_KEY);
export const setAside = (raw: string) => {
  try {
    local.set(`${OLD_KEY}.damaged`, raw);
  } catch {
    /* no room to keep it */
  }
};
export const saveOld = (json: string) => local.set(OLD_KEY, json);

/** Asks the browser not to clear these records when it runs short of space. */
export const keepSafe = () => void navigator.storage?.persist?.().catch(() => false);
