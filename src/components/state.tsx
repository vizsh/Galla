import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import type { SourceId } from "@/lib/sources";

/* Opening sequence: rows write in, stamps come down, the phone receives the briefing. */

type Opening = { play: boolean; reduced: boolean };
const OpeningCtx = createContext<Opening>({ play: true, reduced: true });

/** Seconds after the opening starts. */
export const TL = {
  aaj: 0.05,
  rows: 0.3,
  row: 0.17,
  cell: 0.06,
  stamps: 1.5,
  stamp: 0.26,
  /** Phone messages of the 8:00 briefing, in order. */
  msgs: [0.35, 0.6, 1.0, 1.55, 1.81, 2.07],
};

export function OpeningProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  const [play, setPlay] = useState(false);

  useEffect(() => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      requestAnimationFrame(() => setPlay(true));
    };
    const timer = window.setTimeout(go, 1100);
    document.fonts?.ready.then(go, go);
    return () => window.clearTimeout(timer);
  }, []);

  const value = useMemo(() => ({ play: play || reduced, reduced }), [play, reduced]);
  return <OpeningCtx.Provider value={value}>{children}</OpeningCtx.Provider>;
}

export const useOpening = () => useContext(OpeningCtx);

/* Ink legend: pointing at or tapping a source lights every entry and decision it feeds. */

type Legend = {
  active: SourceId | null;
  locked: SourceId | null;
  preview: (source: SourceId | null) => void;
  toggle: (source: SourceId) => void;
};

const LegendCtx = createContext<Legend>({ active: null, locked: null, preview: () => {}, toggle: () => {} });

export function LegendProvider({ children }: { children: ReactNode }) {
  const [hover, setHover] = useState<SourceId | null>(null);
  const [locked, setLocked] = useState<SourceId | null>(null);
  const toggle = useCallback((source: SourceId) => {
    setHover(null);
    setLocked((current) => (current === source ? null : source));
  }, []);
  const value = useMemo(
    () => ({ active: hover ?? locked, locked, preview: setHover, toggle }),
    [hover, locked, toggle],
  );
  return <LegendCtx.Provider value={value}>{children}</LegendCtx.Provider>;
}

export const useLegend = () => useContext(LegendCtx);

/* The four khate: which page is open, shared so other sections can open one. */

export type KhataId = "regulars" | "stock" | "raksha" | "orders";

type KhataNav = { tab: KhataId; open: (tab: KhataId, scroll?: boolean) => void };

const KhataCtx = createContext<KhataNav>({ tab: "regulars", open: () => {} });

export function KhataProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<KhataId>("regulars");
  const open = useCallback((next: KhataId, scroll = false) => {
    setTab(next);
    if (scroll) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("khate")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.setTimeout(() => document.getElementById(`tab-${next}`)?.focus({ preventScroll: true }), reduce ? 0 : 600);
    }
  }, []);
  const value = useMemo(() => ({ tab, open }), [tab, open]);
  return <KhataCtx.Provider value={value}>{children}</KhataCtx.Provider>;
}

export const useKhata = () => useContext(KhataCtx);

export function useMedia(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}
