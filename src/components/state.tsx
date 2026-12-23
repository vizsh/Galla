import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

export const useReduced = () => useReducedMotion() ?? false;

/* The four khate: which page is open, shared so other sections can open one. */

export type KhataId = "regulars" | "stock" | "raksha" | "orders";

type KhataNav = { tab: KhataId; open: (tab: KhataId) => void };

const KhataCtx = createContext<KhataNav>({ tab: "regulars", open: () => {} });

export function KhataProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<KhataId>("regulars");
  const open = useCallback((next: KhataId) => setTab(next), []);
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
