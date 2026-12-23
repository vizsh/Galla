/* Which screen and which panel are open, kept in the address so the phone's back button works:
   #/khata/stock, and with the Maggi panel open #/khata/stock/~item/maggi. #/chat/~voice is listening. */
import { useSyncExternalStore } from "react";

export type Tab = "chat" | "khata" | "shop";
export type SheetName = "item" | "who" | "bill" | "udhaar" | "soldout" | "came" | "close" | "history" | "try" | "sms" | "shops" | "voice" | "additem" | "all" | "owe";
export type Route = { tab: Tab; rest: string[]; sheet?: { name: SheetName; args: string[] } };

const TABS = ["chat", "khata", "shop"];

function parse(hash: string): Route {
  const parts = hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .map((x) => {
      try {
        return decodeURIComponent(x);
      } catch {
        return x;
      }
    });
  const at = parts.findIndex((x) => x.startsWith("~"));
  const [tab, ...rest] = at < 0 ? parts : parts.slice(0, at);
  return {
    // Addresses from before the chat was the first screen (#/today, #/ask) lead here too.
    tab: (TABS.includes(tab) ? tab : "chat") as Tab,
    rest: TABS.includes(tab) ? rest : [],
    sheet: at < 0 ? undefined : { name: parts[at].slice(1) as SheetName, args: parts.slice(at + 1) },
  };
}

let route = parse(location.hash);
const watchers = new Set<() => void>();
/** How many steps back stay inside the app. */
let depth = 0;
/** Where each screen was scrolled to, so Back returns to the same row. */
const scrolls = new Map<string, number>();
let cameBack = false;
history.scrollRestoration = "manual";
const changed = (back: boolean) => {
  scrolls.set(basePath(), window.scrollY);
  cameBack = back;
  route = parse(location.hash);
  watchers.forEach((f) => f());
};
window.addEventListener("popstate", () => {
  depth = Number((history.state as { d?: number } | null)?.d ?? 0);
  changed(true);
});
export const startAt = () => (cameBack ? (scrolls.get(basePath()) ?? 0) : 0);

export const useRoute = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    () => route,
  );
export const current = () => route;

export function go(path: string, replace = false) {
  const next = `#/${path}`;
  if (location.hash === next) return;
  if (replace) history.replaceState({ d: depth }, "", next);
  else history.pushState({ d: ++depth }, "", next);
  changed(false);
}

const enc = encodeURIComponent;
export const basePath = (r = route) => [r.tab, ...r.rest].map(enc).join("/");

/** Open a panel over the current screen. From one panel to another replaces it, so Back closes. */
export function openSheet(name: SheetName, ...args: string[]) {
  go([basePath(), `~${name}`, ...args.map(enc)].join("/"), !!route.sheet);
}
export function closeSheet() {
  if (!route.sheet) return;
  if (depth > 0) history.back();
  else go(basePath(), true);
}
export function back(fallback: string) {
  if (depth > 0) history.back();
  else go(fallback, true);
}
/** Start listening, from any screen. Closing it leaves the owner in the conversation. */
export function listenNow() {
  if (route.tab !== "chat") go("chat");
  openSheet("voice");
}
/** Leave a panel for another screen without a half-open step in between. */
export const leaveTo = (path: string) => go(path, !!route.sheet);
