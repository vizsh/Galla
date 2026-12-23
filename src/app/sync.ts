/* Keeps a linked shop in step with its server: sends what this phone wrote, fetches what the others
   wrote. The phone's own copy is always complete, so nothing here can stop a sale being written:
   when the server can't be reached, entries simply wait. */
import { useSyncExternalStore } from "react";
import type { Entry, ShopSeed } from "./data/ledger.ts";
import { adoptShop, applyDetails, dropEntries, EMBED, get, linkShop, mergeEntries, onCommit, removeShop, setLink, subscribe, type Link, type Role } from "./store.ts";

export type SyncState = {
  state: "off" | "linking" | "ok" | "offline";
  /** When the server last answered. */
  at?: number;
  /** Things in the server's inbox for the owner to look at. */
  review: number;
};
let status: SyncState = { state: "off", review: 0 };
const watchers = new Set<() => void>();
const setStatus = (p: Partial<SyncState>) => {
  status = { ...status, ...p };
  watchers.forEach((f) => f());
};
export const useSync = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    () => status,
  );

/** Entries other phones or the bank's messages have just added. */
let arrived: ((entries: Entry[]) => void) | undefined;
export const onArrived = (f: typeof arrived) => (arrived = f);

/** What the screen should say when the server settles something by itself. */
export type SyncNews = "removed" | "unlinked" | "refused";
let tell: ((n: SyncNews) => void) | undefined;
export const onSyncNews = (f: typeof tell) => (tell = f);

/* ───────── talking to the server ───────── */

export class SyncError extends Error {
  code: string;
  status: number;
  wait: number;
  constructor(code: string, status: number, say: string, wait = 0) {
    super(say);
    this.code = code;
    this.status = status;
    this.wait = wait;
  }
}

/** Gives up after `ms`, or when `also` says so. */
function within(ms: number, also?: AbortSignal): AbortSignal {
  const c = new AbortController();
  window.setTimeout(() => c.abort(), ms);
  also?.addEventListener("abort", () => c.abort(), { once: true });
  return c.signal;
}

async function call<T>(to: { url: string; token?: string }, method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let r: Response;
  try {
    r = await fetch(to.url + path, {
      method,
      headers: { ...(to.token ? { authorization: `Bearer ${to.token}` } : {}), ...(method === "GET" ? {} : { "content-type": "application/json" }) },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
      signal: within(signal ? 35_000 : 15_000, signal),
    });
  } catch {
    throw new SyncError("offline", 0, "");
  }
  const d = (await r.json().catch(() => ({}))) as T & { error?: string; say?: string };
  if (!r.ok) throw new SyncError(d.error ?? "server", r.status, d.say ?? "", Number(r.headers.get("retry-after")) || 0);
  return d;
}

/** The open shop's server, for the screens that show its phones and inbox. */
export function onServer<T>(method: string, path: string, body?: unknown): Promise<T> {
  const link = get().links[get().active];
  return link ? call<T>(link, method, path, body) : Promise.reject(new SyncError("unlinked", 0, ""));
}

type Info = Pick<ShopSeed, "id" | "type" | "name" | "area" | "seed" | "start" | "sample" | "clock">;
type News = { entries: Entry[]; next: number; mark?: string; behind?: boolean; more: boolean; shop: Info; role: Role; review: number; names?: Record<string, string> };
const from = (l: Link) => `after=${l.cursor}${l.mark ? `&mark=${encodeURIComponent(l.mark)}` : ""}`;

/* ───────── the shop's own details travel too ───────── */

const details = (s: Pick<ShopSeed, "name" | "area" | "clock">) => JSON.stringify([s.name, s.area, s.clock.offsetDays, s.clock.hour ?? null]);
/** The owner has renamed or moved the shop on this phone, and the server doesn't know yet. */
const changedHere = (id: string) => {
  const seed = get().shops.find((s) => s.id === id);
  const link = get().links[id];
  return seed && link?.role === "owner" && link.agreed !== undefined && link.agreed !== details(seed) ? { seed, link } : undefined;
};
async function sendDetails(id: string) {
  const c = changedHere(id);
  if (!c) return;
  await call(c.link, "PATCH", "/v1/shop", { name: c.seed.name, area: c.seed.area, clock: c.seed.clock });
  const now = get().links[id];
  if (now) setLink(id, { ...now, agreed: details(c.seed) });
}

/* ───────── sending ───────── */

const sending = new Set<string>();
async function send(id: string): Promise<void> {
  if (sending.has(id)) return;
  sending.add(id);
  try {
    for (;;) {
      const link = get().links[id];
      const seed = get().shops.find((s) => s.id === id);
      if (!link?.waiting.length || !seed) break;
      const batch = new Set(link.waiting.slice(0, 500));
      const { refused } = await call<{ refused: { id: string }[] }>(link, "POST", "/v1/entries", { entries: seed.entries.filter((e) => batch.has(e.id)) });
      if (refused.length) {
        dropEntries(id, refused.map((r) => r.id));
        tell?.("refused");
      }
      const now = get().links[id];
      if (now) setLink(id, { ...now, waiting: now.waiting.filter((x) => !batch.has(x)) });
    }
    await sendDetails(id);
  } catch (e) {
    settle(id, e);
  } finally {
    sending.delete(id);
  }
}

/** A login that no longer works, or a server that can't be reached. */
function settle(id: string, e: unknown) {
  const x = e instanceof SyncError ? e : new SyncError("offline", 0, "");
  const link = get().links[id];
  if (!link) return;
  if (x.code === "removed") {
    // A helper's or accountant's copy goes with the login. The owner's records are the owner's.
    if (link.role === "owner") setLink(id, undefined);
    else removeShop(id);
    tell?.(link.role === "owner" ? "unlinked" : "removed");
  } else if (x.code === "unknown") {
    setLink(id, undefined);
    tell?.("unlinked");
  } else if (get().active === id) setStatus({ state: "offline" });
}

/* ───────── listening ───────── */

let line: { id: string; token: string; stop: AbortController } | undefined;
const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((ok) => {
    const t = window.setTimeout(ok, ms);
    signal.addEventListener("abort", () => (window.clearTimeout(t), ok()), { once: true });
  });

async function listen(id: string, signal: AbortSignal) {
  let fails = 0;
  let wait = 0;
  while (!signal.aborted) {
    const link = get().links[id];
    if (!link) return;
    try {
      const r = await call<News>(link, "GET", `/v1/entries?${from(link)}&wait=${wait}`, undefined, signal);
      if (signal.aborted) return;
      fails = 0;
      if (r.behind) {
        // The server was restored from an older copy. What this phone wrote since then goes back up.
        const mine = get().shops.find((s) => s.id === id)?.entries.filter((e) => r.role === "owner" || (r.role === "helper" && e.device === get().device)) ?? [];
        setLink(id, { ...get().links[id], cursor: 0, mark: undefined, waiting: mine.map((e) => e.id) });
        wait = 0;
        void send(id);
        continue;
      }
      wait = r.more ? 0 : 25;
      const had = new Set(get().shops.find((s) => s.id === id)?.entries.map((e) => e.id));
      const fresh = r.entries.filter((e) => !had.has(e.id));
      if (fresh.length) mergeEntries(id, fresh);
      const now = get().links[id];
      const seed = get().shops.find((s) => s.id === id);
      if (!now || !seed) return;
      // This phone's own unsent change of name wins until the server has it.
      const agreed = changedHere(id) ? now.agreed : details(r.shop);
      if (agreed === details(r.shop) && details(seed) !== agreed && !changedHere(id)) applyDetails(id, r.shop);
      const told = JSON.stringify(now.names) !== JSON.stringify(r.names);
      if (now.cursor !== r.next || now.role !== r.role || now.agreed !== agreed || told) setLink(id, { ...get().links[id], cursor: r.next, mark: r.mark, role: r.role, agreed, names: r.names });
      // Only what is new since the phone was last open, not the whole history on the first visit.
      if (fresh.length && now.cursor > 0 && fresh.length < 50) arrived?.(fresh);
      setStatus({ state: "ok", at: Date.now(), review: r.review });
      void send(id);
    } catch (e) {
      if (signal.aborted) return;
      settle(id, e);
      await pause(Math.min(60_000, 2000 * 2 ** fails++), signal);
    }
  }
}

/** Follow the open shop. Called whenever something could have changed; does nothing if it hasn't. */
function follow(again = false) {
  const id = get().active;
  const token = get().links[id]?.token;
  if (!again && line && line.id === id && line.token === token) return;
  line?.stop.abort();
  line = undefined;
  if (!token) {
    if (status.state !== "off") setStatus({ state: "off", at: undefined, review: 0 });
    return;
  }
  if (document.visibilityState === "hidden") return;
  line = { id, token, stop: new AbortController() };
  if (status.state === "off") setStatus({ state: "linking" });
  void listen(id, line.stop.signal);
}
export const syncNow = () => follow(true);

export function startSync() {
  if (EMBED) return;
  onCommit((id) => {
    if (get().links[id]) void send(id);
  });
  subscribe(() => {
    follow();
    if (status.state === "ok" && changedHere(get().active)) void send(get().active);
  });
  window.addEventListener("online", () => follow(true));
  // A phone in a pocket shouldn't hold a line open; it catches up the moment it's looked at.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") follow(true);
    else line?.stop.abort(), (line = undefined);
  });
  follow();
}

/* ───────── linking and leaving ───────── */

const HERE = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/** "192.168.1.5:8787/app" → "http://192.168.1.5:8787" */
export function tidyAddress(x: string): string | undefined {
  try {
    const u = new URL(/^https?:\/\//i.test(x.trim()) ? x.trim() : `http://${x.trim()}`);
    return u.origin;
  } catch {
    return undefined;
  }
}
/** A secure page isn't allowed to call a plain address, except on this very computer. */
export const blockedByHttps = (url: string) => location.protocol === "https:" && url.startsWith("http:") && !HERE.test(new URL(url).hostname);

/** The address to give another phone. "localhost" only means something on this computer. */
export const forOthers = (url: string, at: string[]): string | undefined => (HERE.test(new URL(url).hostname) ? at[0] : url);

/** The address to suggest: this page's own, when a Galla server is what handed it out. */
export async function guessServer(): Promise<string> {
  const tries = [location.origin, ...(HERE.test(location.hostname) ? [`http://${location.hostname}:8787`] : [])];
  for (const url of tries) {
    try {
      const d = (await (await fetch(`${url}/health`, { signal: within(1500) })).json()) as { galla?: boolean };
      if (d.galla) return url;
    } catch {
      /* not a Galla server */
    }
  }
  return "";
}

/** "Raju (Android phone)" when the person gave a name, or just the kind of phone. */
const phoneName = (person = "") => {
  const a = navigator.userAgent;
  const what = /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android phone" : /Windows/.test(a) ? "Windows computer" : /Mac OS/.test(a) ? "Mac" : "Computer";
  const by = /Edg\//.test(a) ? "Edge" : /SamsungBrowser/.test(a) ? "Samsung Internet" : /Firefox/.test(a) ? "Firefox" : /Chrome/.test(a) ? "Chrome" : /Safari/.test(a) ? "Safari" : "";
  if (person.trim()) return `${person.trim().replace(/[()]/g, "").slice(0, 20)} (${what})`;
  return by ? `${what}, ${by}` : what;
};

export type Linked = { kind: "done"; joined: boolean; name: string } | { kind: "choose"; shops: { id: string; name: string; area: string }[] };

/** `offer` puts the open shop on the server if the code is the server's own; a phone's code joins that phone's shop. */
export async function linkTo(url: string, code: string, offer: boolean, shopId?: string, person?: string): Promise<Linked> {
  const { seed, device } = get();
  const mine = offer && seed ? { id: seed.id, type: seed.type, name: seed.name, area: seed.area, seed: seed.seed, start: seed.start, sample: seed.sample, clock: seed.clock } : undefined;
  const r = await call<{ token: string; role: Role; created: boolean; shop: Info; choose?: { id: string; name: string; area: string }[] }>({ url }, "POST", "/v1/link", { code, device: { id: device, name: phoneName(person) }, ...(shopId ? { shopId } : { shop: mine }) });
  if (r.choose) return { kind: "choose", shops: r.choose };
  const link: Link = { url, token: r.token, role: r.role, cursor: 0, waiting: [] };
  if (seed && mine && r.role === "owner" && (r.created || r.shop.id === seed.id)) {
    linkShop(r.shop.id, { ...link, waiting: seed.entries.map((e) => e.id) });
    return { kind: "done", joined: false, name: seed.name };
  }
  // Fetch everything first, so the shop never appears half full.
  const entries: Entry[] = [];
  for (let more = true; more; ) {
    const n = await call<News>(link, "GET", `/v1/entries?${from(link)}`);
    entries.push(...n.entries);
    link.cursor = n.next;
    link.mark = n.mark;
    more = n.more;
  }
  // Anything this phone wrote for the same shop before, and never sent, isn't lost.
  const old = get().shops.find((s) => s.id === r.shop.id);
  const have = new Set(entries.map((e) => e.id));
  const unsent = r.role === "accountant" ? [] : (old?.entries.filter((e) => !have.has(e.id)) ?? []);
  adoptShop({ ...r.shop, entries: [...entries, ...unsent] }, { ...link, waiting: unsent.map((e) => e.id) });
  return { kind: "done", joined: true, name: r.shop.name };
}

/** Leave the server. The owner keeps this phone's copy; anyone else's goes. */
export async function leave(): Promise<void> {
  const id = get().active;
  const link = get().links[id];
  if (!link) return;
  await call(link, "DELETE", "/v1/devices/me").catch(() => {});
  if (link.role === "owner") setLink(id, undefined);
  else removeShop(id);
}
