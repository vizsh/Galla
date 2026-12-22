import type { ComponentType, KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InkDraw } from "../Ink";
import { Orders } from "../tools/Orders";
import { Raksha } from "../tools/Raksha";
import { Regulars } from "../tools/Regulars";
import { Stock } from "../tools/Stock";
import { useKhata, useOpening, type KhataId } from "../state";
import { Head } from "./Head";

export const KHATE: { id: KhataId; name: string; hi: string; ask: string }[] = [
  { id: "regulars", name: "Regulars", hi: "ग्राहक", ask: "Who stopped coming?" },
  { id: "stock", name: "Stock", hi: "माल", ask: "What runs out next?" },
  { id: "raksha", name: "Raksha", hi: "रक्षा", ask: "Is this payment safe?" },
  { id: "orders", name: "Orders and udhaar", hi: "ऑर्डर, उधार", ask: "What did they order?" },
];

const PANELS: Record<KhataId, ComponentType> = {
  regulars: Regulars,
  stock: Stock,
  raksha: Raksha,
  orders: Orders,
};

export function Khate() {
  const { tab, open } = useKhata();
  const { reduced } = useOpening();
  const Panel = PANELS[tab];

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = KHATE.findIndex((k) => k.id === tab);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? KHATE.length - 1 : step ? (i + step + KHATE.length) % KHATE.length : -1;
    if (to < 0) return;
    e.preventDefault();
    open(KHATE[to].id);
    document.getElementById(`tab-${KHATE[to].id}`)?.focus();
  };

  return (
    <section id="khate" className="section sheet-pad" aria-labelledby="khate-title">
      <Head id="khate-title" title="Four khate, each one working" hi="चार खाते">
        <p className="lead">
          Every decision comes from one of four pages. Change a number on any page and watch the decision change. The shop is
          a sample; the arithmetic is the real kind.
        </p>
      </Head>
      <div className="kbook">
        <div role="tablist" aria-label="The four khate" className="ktabs" onKeyDown={onKey}>
          {KHATE.map((k) => (
            <button
              key={k.id}
              id={`tab-${k.id}`}
              role="tab"
              type="button"
              aria-selected={tab === k.id}
              aria-controls={`panel-${k.id}`}
              tabIndex={tab === k.id ? 0 : -1}
              className="ktab"
              onClick={() => open(k.id)}
            >
              <span className="ktab-name">
                {k.name} <span lang="hi">{k.hi}</span>
                {tab === k.id && <InkDraw shape="underline" className="ktab-under" when width={2.6} duration={0.42} />}
              </span>
              <span className="ktab-ask">{k.ask}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="kpanel" tabIndex={-1}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <Panel />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
