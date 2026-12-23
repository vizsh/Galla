import "@fontsource-variable/roboto/wght.css";
import "../../styles/tools.css";
import type { ComponentType, KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Orders } from "../tools/Orders";
import { Raksha } from "../tools/Raksha";
import { Regulars } from "../tools/Regulars";
import { Stock } from "../tools/Stock";
import { KhataProvider, useKhata, useReduced, type KhataId } from "../state";

const KHATE: { id: KhataId; name: string; ask: string }[] = [
  { id: "regulars", name: "Regulars", ask: "Who stopped coming?" },
  { id: "stock", name: "Stock", ask: "What runs out next?" },
  { id: "raksha", name: "Raksha", ask: "Is this payment safe?" },
  { id: "orders", name: "Orders and udhaar", ask: "What did they order?" },
];

const PANELS: Record<KhataId, ComponentType> = { regulars: Regulars, stock: Stock, raksha: Raksha, orders: Orders };

/** The four sums, open to be changed. Loaded only when somebody asks for them. */
export default function Sums() {
  return (
    <KhataProvider>
      <Tabs />
    </KhataProvider>
  );
}

function Tabs() {
  const { tab, open } = useKhata();
  const reduced = useReduced();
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
    <>
      <div role="tablist" aria-label="The four sums" className="ktabs" onKeyDown={onKey}>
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
            <span className="ktab-name">{k.name}</span>
            <span className="ktab-ask">{k.ask}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="kpanel" tabIndex={-1}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Panel />
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}
