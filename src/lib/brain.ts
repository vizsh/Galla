/* The app's own understanding, on the landing page. It is fetched only when a section that needs it comes near;
   what it says there is what the app would say. */
import { useEffect, useState, type RefObject } from "react";
import type { Answer, SheetLine } from "@/app/brain/answer.ts";
import type { LangCode } from "@/app/data/types.ts";

export type Brain = { ask: (text: string, lang?: LangCode) => Answer };
export type { Answer, SheetLine };

let loading: Promise<Brain> | undefined;

export const wake = (): Promise<Brain> =>
  (loading ??= Promise.all([import("@/app/brain/index.ts"), import("@/app/brain/model.ts"), import("@/app/data/generate.ts")]).then(async ([{ ask }, { learn }, { buildShop, newSeed }]) => {
    await learn();
    const now = new Date();
    const shop = buildShop(newSeed("kirana", true, now), now);
    return { ask: (text, lang) => ask(text, shop, lang ? { lang } : {}, { role: "owner", fixed: lang }).answer };
  }));

/** Ready once the element has come within a screen of the visitor. */
export function useBrain(near: RefObject<Element | null>): Brain | undefined {
  const [brain, setBrain] = useState<Brain>();
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        void wake().then((b) => setBrain(b));
      },
      { rootMargin: "900px 0px" },
    );
    if (near.current) io.observe(near.current);
    return () => io.disconnect();
  }, [near]);
  return brain;
}
