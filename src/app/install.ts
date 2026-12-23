/* Putting the app on the home screen, and keeping a copy so it opens with no signal. */
import { useSyncExternalStore } from "react";

type Offer = Event & { prompt: () => Promise<{ outcome: string }> };
let offer: Offer | undefined;
const watchers = new Set<() => void>();
const changed = (x?: Offer) => {
  offer = x;
  watchers.forEach((f) => f());
};

const standing = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
/** Safari on an iPhone never offers it by itself; the owner has to use the Share button. */
const byHand = () => /iPhone|iPad/.test(navigator.userAgent) && !standing();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    changed(e as Offer);
  });
  window.addEventListener("appinstalled", () => changed());
}

export const useInstall = (): "ask" | "hand" | undefined =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    () => (offer ? "ask" : byHand() ? "hand" : undefined),
  );

export async function install() {
  const was = offer;
  if (!was) return;
  changed();
  await was.prompt().catch(() => {});
}

/** Only on the built site: while developing, a kept copy would hide every change. */
export function keepOffline() {
  if (import.meta.env.PROD && window.isSecureContext && "serviceWorker" in navigator) void navigator.serviceWorker.register(new URL("sw.js", new URL("./", location.href))).catch(() => {});
}
