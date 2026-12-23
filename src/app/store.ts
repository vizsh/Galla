/* What this device remembers: the shops, the settings, and which shop is open.
   A shop is a list of ledger entries; the figures on screen are rebuilt from them after every change. */
import { useSyncExternalStore } from "react";
import { buildShop, newSeed } from "./data/generate.ts";
import { checkEntry, newId, toEntry, type Draft, type Entry, type EntryBy, type ShopSeed } from "./data/ledger.ts";
import { PACKS } from "./data/packs/index.ts";
import { personOn } from "./brain/wrote.ts";
import * as disk from "./disk.ts";
import { FULL_LANGS, type FullLang, type LangCode, type ShopData, type ShopTypeId } from "./data/types.ts";

export type Role = "owner" | "helper" | "accountant";

/** A shop kept in step with the owner's own Galla server. */
export type Link = {
  url: string;
  token: string;
  role: Role;
  /** How far this device has read the server's list. */
  cursor: number;
  /** The entry at that place. If the server has another one there, it was restored from an older copy. */
  mark?: string;
  /** Entries the server hasn't confirmed yet. */
  waiting: string[];
  /** The shop's name, place and clock as the server last had them. A difference is a change to send. */
  agreed?: string;
  /** Whose phone is whose, as the server knows them. Only an owner or an accountant is told. */
  names?: Record<string, string>;
};

export type Prefs = {
  ui: FullLang;
  /** Answer in the language of the question, or always in one. */
  reply: "auto" | LangCode;
  /** Read typed answers aloud as well as spoken ones. */
  read: boolean;
  /** Customers can hear the phone: leave amounts and names out of what is said. */
  quiet: boolean;
  speed: number;
  ai: boolean;
  model: string;
};

export type Notice = "reset" | "storage";

export type State = {
  device: string;
  shops: ShopSeed[];
  active: string;
  prefs: Prefs;
  links: Record<string, Link>;
  /** The open shop, worked out from its entries. Undefined until setup is done. */
  shop?: ShopData;
  seed?: ShopSeed;
  notice?: Notice;
  /** What was saved in this visit, one list per save and the newest last: "undo" starts here. */
  recent: string[][];
};

type Saved = { device: string; shops: ShopSeed[]; active: string; prefs: Prefs; links?: Record<string, Link> };

const query = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
/** Inside the landing page: sample data only, never kept. */
export const EMBED = query.get("embed") === "1";

const PREFS: Prefs = { ui: "en", reply: "auto", read: false, quiet: false, speed: 1, ai: true, model: "" };

function guessLang(): FullLang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const c = l.slice(0, 2);
    if (c === "hi" || c === "mr" || c === "gu") return c;
  }
  return "en";
}

function clean(x: unknown): Saved | undefined {
  const d = x as Saved;
  if (!d || !Array.isArray(d.shops) || typeof d.device !== "string") return undefined;
  const shops = d.shops.filter((s) => s && PACKS[s.type] && typeof s.id === "string" && typeof s.start === "string" && Array.isArray(s.entries));
  for (const s of shops) {
    s.entries = s.entries.filter((e) => !checkEntry(e));
    s.clock ??= { offsetDays: 0 };
    if (s.sample && s.clock.hour === undefined) s.clock = sampleClock(s.clock.offsetDays);
  }
  const prefs = { ...PREFS, ...d.prefs };
  if (!FULL_LANGS.includes(prefs.ui)) prefs.ui = "en";
  return { device: d.device, shops, active: shops.some((s) => s.id === d.active) ? d.active : (shops[0]?.id ?? ""), prefs, links: d.links ?? {} };
}

// randomUUID only exists on secure pages, and a shop's own server on the Wi-Fi may not be one.
const newDevice = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");

/* ───────── the store ───────── */

let state: State = { device: newDevice(), shops: [], active: "", prefs: { ...PREFS, ui: guessLang() }, links: {}, recent: [] };
const listeners = new Set<() => void>();
export const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/** Opens what this phone remembers. False if records are there but won't open. */
export async function boot(): Promise<boolean> {
  if (EMBED) return true;
  if (!(await disk.open())) return false;
  let saved: Saved | undefined;
  try {
    const kept = await disk.read();
    saved = fromDisk(kept);
    if (!saved && kept.logs.size) state = { ...state, notice: "reset" };
  } catch {
    return false;
  }
  const old = saved ? undefined : disk.readOld();
  if (old) {
    try {
      saved = clean(JSON.parse(old));
    } catch {
      saved = undefined;
    }
    if (!saved) {
      disk.setAside(old);
      state = { ...state, notice: "reset" };
    }
  }
  if (saved) state = derive({ ...state, ...saved, links: saved.links ?? {} });
  if (disk.how === "none") state = { ...state, notice: "storage" };
  // Records from before the database move over once, and the old copy goes only when they have arrived.
  if (old && saved && disk.how === "db") {
    persist();
    await busy;
    const n = (x: { entries: Entry[] }[]) => x.reduce((a, s) => a + s.entries.length, 0);
    const there = fromDisk(await disk.read());
    if (there && n(there.shops) >= n(saved.shops)) disk.dropOld();
  }
  hearOthers();
  return true;
}

/** What was last written, to know what is new. Entries are never changed in place, so the lists can be compared. */
let written = new Map<string, Entry[]>();
let writtenMain = "";
let busy: Promise<void> | undefined;
let dirty = false;

function fromDisk({ main, logs }: disk.Kept): Saved | undefined {
  if (!main) return undefined;
  const saved = clean({ ...main, shops: main.shops.map((s) => ({ ...s, entries: logs.get(s.id) ?? [] })) });
  if (saved) {
    written = new Map(saved.shops.map((s) => [s.id, s.entries]));
    writtenMain = JSON.stringify(mainOf(saved));
  }
  return saved;
}
const mainOf = (s: Saved | State): disk.Main => ({ v: 2, device: s.device, shops: s.shops.map(({ entries: _, ...info }) => info), active: s.active, prefs: s.prefs, links: s.links ?? {} });

function changes(s: State): disk.Change | undefined {
  const add: disk.Change["add"] = [];
  const cut: disk.Change["cut"] = [];
  for (const { id, entries } of s.shops) {
    const was = written.get(id) ?? [];
    if (was === entries) continue;
    if (was.every((e, i) => entries[i] === e)) add.push({ shop: id, entries: entries.slice(was.length) });
    else {
      const now = new Set(entries);
      const before = new Set(was);
      cut.push({ shop: id, ids: new Set(was.filter((e) => !now.has(e)).map((e) => e.id)) });
      add.push({ shop: id, entries: entries.filter((e) => !before.has(e)) });
    }
  }
  for (const id of written.keys()) if (!s.shops.some((x) => x.id === id)) cut.push({ shop: id });
  const main = mainOf(s);
  const same = JSON.stringify(main) === writtenMain;
  return same && !add.length && !cut.length ? undefined : { main: same ? undefined : main, add, cut };
}

function persist() {
  if (EMBED) return;
  dirty = true;
  busy ??= write().finally(() => (busy = undefined));
}

/** One write at a time; whatever changed meanwhile goes with the next. */
async function write() {
  while (dirty) {
    dirty = false;
    const s = state;
    let ok = true;
    try {
      if (disk.how === "db") {
        const c = changes(s);
        if (!c) continue;
        await disk.save(c);
        written = new Map(s.shops.map((x) => [x.id, x.entries]));
        writtenMain = JSON.stringify(mainOf(s));
        others?.postMessage(1);
      } else if (disk.how === "local") disk.saveOld(JSON.stringify({ v: 1, device: s.device, shops: s.shops, active: s.active, prefs: s.prefs, links: s.links }));
      else ok = false;
    } catch {
      ok = false;
    }
    if (ok === (state.notice === "storage")) {
      state = { ...state, notice: ok ? undefined : "storage" };
      listeners.forEach((f) => f());
    }
  }
}

/* The same shop open in another tab. */
let others: BroadcastChannel | undefined;
let behind = false;
function hearOthers() {
  if (typeof BroadcastChannel === "undefined" || disk.how !== "db") return;
  others = new BroadcastChannel("galla");
  others.onmessage = () => {
    behind = true;
    if (document.visibilityState === "visible") void catchUp();
  };
}
async function catchUp() {
  if (!behind) return;
  behind = false;
  let saved: Saved | undefined;
  do {
    await busy;
    try {
      saved = fromDisk(await disk.read());
    } catch {
      return;
    }
  } while (busy);
  if (!saved) return;
  const { active } = state;
  state = derive({ ...state, ...saved, links: saved.links ?? {}, active: saved.shops.some((s) => s.id === active) ? active : saved.active });
  listeners.forEach((f) => f());
}

function derive(next: State): State {
  const seed = next.shops.find((s) => s.id === next.active);
  if (!seed) return { ...next, seed: undefined, shop: undefined };
  return { ...next, seed, shop: buildShop(seed, new Date()) };
}

function set(patch: Partial<State>, rebuild = false) {
  state = { ...state, ...patch };
  if (rebuild) state = derive(state);
  persist();
  listeners.forEach((f) => f());
}

export const get = () => state;
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state), () => pick(state));
export const useShop = () => useStore((s) => s.shop)!;
export const usePrefs = () => useStore((s) => s.prefs);

export const setPrefs = (p: Partial<Prefs>) => set({ prefs: { ...state.prefs, ...p } });
export const dismissNotice = () => set({ notice: undefined });

const roleIn = (s: State): Role => s.links[s.active]?.role ?? "owner";
/** What this phone's login may do in the open shop. */
export const role = () => roleIn(state);
/** Device to person, for phones whose user gave a name on joining. */
export const people = (names = state.links[state.active]?.names): Record<string, string> => Object.fromEntries(Object.entries(names ?? {}).flatMap(([k, v]) => (personOn(v) ? [[k, personOn(v)!]] : [])));
export const useRole = () => useStore(roleIn);

/** Something to do whenever entries are saved, e.g. send them to the shop's server. */
let afterCommit: ((shopId: string) => void) | undefined;
export const onCommit = (f: typeof afterCommit) => (afterCommit = f);

const replaceSeed = (seed: ShopSeed) => state.shops.map((s) => (s.id === seed.id ? seed : s));

/** Save changes to the open shop's ledger. */
export function commit(drafts: Draft[], by: EntryBy = "owner"): Entry[] {
  const { seed, shop } = state;
  if (!seed || !shop || !drafts.length || role() === "accountant") return [];
  const link = state.links[seed.id];
  const who: EntryBy = by === "owner" && link?.role === "helper" ? "helper" : by;
  const t0 = Date.now();
  // A millisecond apart, so entries saved together keep their order.
  const entries = drafts.map((d, i) => toEntry(d, { shop: seed.id, device: state.device, by: who, today: shop.today, now: new Date(t0 + i) }));
  const next = { ...seed, entries: [...seed.entries, ...entries] };
  set(
    {
      shops: replaceSeed(next),
      recent: [...state.recent, entries.map((e) => e.id)].slice(-40),
      links: link ? { ...state.links, [seed.id]: { ...link, waiting: [...link.waiting, ...entries.map((e) => e.id)] } } : state.links,
    },
    true,
  );
  afterCommit?.(seed.id);
  return entries;
}

/** What was saved earlier today, from the kept conversation: "undo" still knows it. */
export const recall = (recent: string[][]) => (state = { ...state, recent });

export const undo = (ids: string[]) => commit(ids.map((id) => ({ kind: "undo", data: { id } })));

/** Entries from another device or a backup. Ones already here are skipped. */
export function mergeEntries(shopId: string, incoming: Entry[]): number {
  const seed = state.shops.find((s) => s.id === shopId);
  if (!seed) return 0;
  const have = new Set(seed.entries.map((e) => e.id));
  const fresh = incoming.filter((e) => !have.has(e.id) && !checkEntry(e));
  if (!fresh.length) return 0;
  set({ shops: replaceSeed({ ...seed, entries: [...seed.entries, ...fresh] }) }, true);
  return fresh.length;
}

/** Entries the server wouldn't take: this phone must not show something nobody else has. */
export function dropEntries(shopId: string, ids: string[]) {
  const seed = state.shops.find((s) => s.id === shopId);
  if (!seed || !ids.length) return;
  const out = new Set(ids);
  set({ shops: replaceSeed({ ...seed, entries: seed.entries.filter((e) => !out.has(e.id)) }), recent: state.recent.map((ids) => ids.filter((id) => !out.has(id))).filter((ids) => ids.length) }, true);
}

/** The shop's name, place and clock, as another of its phones set them. */
export function applyDetails(shopId: string, d: Pick<ShopSeed, "name" | "area" | "clock">) {
  const seed = state.shops.find((s) => s.id === shopId);
  if (seed) set({ shops: replaceSeed({ ...seed, name: d.name, area: d.area, clock: d.clock }) }, true);
}

export function setLink(shopId: string, link: Link | undefined) {
  const links = { ...state.links };
  if (link) links[shopId] = link;
  else delete links[shopId];
  set({ links });
}

/** Link the open shop. The server may give it a new id, because every phone has the same sample shops. */
export function linkShop(id: string, link: Link) {
  const { seed } = state;
  if (!seed) return;
  const links = { ...state.links, [id]: link };
  set({ shops: state.shops.map((s) => (s.id === seed.id ? { ...s, id } : s)), active: id, links }, true);
}

/* ───────── shops ───────── */

/** Before 11 and after 9 a sample shop would look empty, so its clock stands at half past five. */
const sampleClock = (offsetDays = 0): ShopSeed["clock"] => {
  const h = new Date().getHours();
  return h >= 11 && h < 21 ? { offsetDays } : { offsetDays, hour: 17.5 };
};

export function openSample(type: ShopTypeId, fresh = false) {
  const id = `sample-${type}`;
  const old = state.shops.find((s) => s.id === id);
  if (old && !fresh) return switchShop(id);
  const seed: ShopSeed = { ...newSeed(type, true), clock: sampleClock() };
  set({ shops: [...state.shops.filter((s) => s.id !== id), seed], active: id, recent: [] }, true);
}

export function createShop(type: ShopTypeId, name: string, area: string, drafts: Draft[]): string {
  const id = `shop-${newId(state.device)}`;
  set({ shops: [...state.shops, newSeed(type, false, new Date(), { id, name, area })], active: id, recent: [] }, true);
  commit(drafts, "system");
  set({ recent: [] });
  disk.keepSafe();
  return id;
}

/** A whole shop from a backup file or the shop's server. */
export function adoptShop(seed: ShopSeed, link?: Link) {
  const links = link ? { ...state.links, [seed.id]: link } : state.links;
  disk.keepSafe();
  set({ shops: [...state.shops.filter((s) => s.id !== seed.id), { ...seed, entries: seed.entries.filter((e) => !checkEntry(e)) }], active: seed.id, links, recent: [] }, true);
}

/** A backup file. A shop already on this phone keeps all it has and gains what it lacks. */
export function restoreShop(seed: ShopSeed) {
  const old = state.shops.find((s) => s.id === seed.id);
  if (!old) return adoptShop(seed);
  const fresh = missingFrom(seed);
  const link = state.links[seed.id];
  const links = link ? { ...state.links, [seed.id]: { ...link, waiting: [...link.waiting, ...fresh.map((e) => e.id)] } } : state.links;
  set({ shops: replaceSeed({ ...old, entries: [...old.entries, ...fresh] }), active: seed.id, links, recent: [] }, true);
  afterCommit?.(seed.id);
}

/** What a backup holds that this phone doesn't. */
export function missingFrom(seed: ShopSeed): Entry[] {
  const have = new Set(state.shops.find((s) => s.id === seed.id)?.entries.map((e) => e.id));
  return seed.entries.filter((e) => !have.has(e.id) && !checkEntry(e));
}

export function switchShop(id: string) {
  if (state.active === id && state.shop) return;
  if (state.shops.some((s) => s.id === id)) set({ active: id, recent: [] }, true);
}

export function renameShop(name: string, area: string) {
  if (state.seed) set({ shops: replaceSeed({ ...state.seed, name, area }) }, true);
}

export function removeShop(id: string) {
  const shops = state.shops.filter((s) => s.id !== id);
  const links = { ...state.links };
  delete links[id];
  set({ shops, links, active: state.active === id ? (shops[0]?.id ?? "") : state.active, recent: [] }, true);
}

/** Move a sample shop's clock. */
export function setClock(clock: ShopSeed["clock"]) {
  if (state.seed) set({ shops: replaceSeed({ ...state.seed, clock }) }, true);
}

/* ───────── keeping up ───────── */

/** Work the figures out again: the day may have turned while the phone was in a pocket. */
export const refresh = () => {
  state = derive(state);
  listeners.forEach((f) => f());
};

if (typeof window !== "undefined") {
  let last = Date.now();
  const stale = () => {
    if (document.visibilityState === "visible" && behind) void catchUp();
    if (document.visibilityState === "visible" && Date.now() - last > 4 * 60_000) {
      last = Date.now();
      refresh();
    }
  };
  document.addEventListener("visibilitychange", stale);
  window.setInterval(stale, 60_000);
}
