import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ArrowRight, Pause, Play } from "lucide-react";
import RotatingText, { type RotatingTextRef } from "@/components/reactbits/RotatingText";
import { SOURCES } from "@/lib/sources";
import { InkDraw, Tick } from "../Ink";
import { BillPhoto } from "../Phone";
import { useKhata, useOpening, type KhataId } from "../state";
import { feedInk, type Feed } from "../tools/kit";
import { KHATE } from "./Khate";
import { Head } from "./Head";

type Flow = {
  id: Feed;
  name: string;
  reading: string;
  work: string | null;
  raw: ReactNode;
  record: [string, string][];
  feeds: KhataId[];
};

const FLOWS: Flow[] = [
  {
    id: "upi",
    name: "UPI alerts",
    reading: "UPI alerts",
    work: null,
    raw: (
      <div className="notif">
        <span className="notif-top">
          <span className="notif-app">UPI app</span> · 7:42 AM
        </span>
        <b className="notif-amt">₹240 received</b>
        <span className="notif-from">from RAHUL S</span>
      </div>
    ),
    record: [
      ["Payer", "RAHUL S → Rahul, A-4, a regular"],
      ["Amount", "₹240"],
      ["When", "Kal, 7:42 AM"],
    ],
    feeds: ["regulars", "raksha"],
  },
  {
    id: "bill",
    name: "Supplier bills",
    reading: "supplier bills",
    work: "One photo per bill",
    raw: (
      <div className="raw-bill">
        <BillPhoto />
      </div>
    ),
    record: [
      ["Supplier", "HUL stockist"],
      ["Lines", "14 items, ₹4,820, totals match"],
      ["One question", "\u201cLFBY TOT 125\u201d = Lifebuoy Total 125g?"],
    ],
    feeds: ["stock"],
  },
  {
    id: "wa",
    name: "WhatsApp orders",
    reading: "WhatsApp orders",
    work: null,
    raw: (
      <div className="wa-bubble">
        <span className="wa-who">Mehta ji · 5:40 PM</span>
        <p className="wa-text">Bhaiya 2 Maggi, 1 kilo aata aur vo wala sabun bhej do</p>
      </div>
    ),
    record: [
      ["Customer", "Mehta ji, A-12"],
      ["Items", "2 Maggi, 1 kg atta, Lifebuoy 125g"],
      ["Total", "₹137, packing list ready"],
    ],
    feeds: ["orders", "regulars", "stock"],
  },
  {
    id: "khata",
    name: "Khata",
    reading: "the khata",
    work: "A photo a day, or a few words",
    raw: (
      <div className="raw-khata hand" role="img" aria-label="Photo of a khata page with three handwritten udhaar entries, the newest for Gupta ji, 340 rupees">
        <span>04/12 &nbsp; Joshi ji &nbsp; 1100/-</span>
        <span>18/12 &nbsp; Verma ji &nbsp; 180/-</span>
        <span>21/12 &nbsp; Gupta ji (C-7) &nbsp; 340/-</span>
      </div>
    ),
    record: [
      ["Household", "Gupta ji, C-7"],
      ["Udhaar", "₹340, yesterday"],
      ["Open for him", "₹340 in total"],
    ],
    feeds: ["orders", "regulars"],
  },
  {
    id: "voice",
    name: "Closing note",
    reading: "your closing note",
    work: "30 seconds of voice",
    raw: (
      <div className="raw-voice">
        <span className="wave" aria-hidden="true">
          {[6, 12, 18, 9, 22, 14, 7, 19, 24, 12, 8, 16, 20, 10, 6, 13, 18, 22, 11, 7].map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </span>
        <p className="hand">“Galle mein nau hazaar chhe sau. Amul Taaza khatam. Do log Kissan jam maang rahe the.”</p>
      </div>
    ),
    record: [
      ["Cash in the galla", "₹9,600"],
      ["Ran out", "Amul Taaza"],
      ["Asked for", "Kissan jam, 2 people"],
    ],
    feeds: ["stock"],
  },
];

const label = (f: Feed) => (f === "voice" ? "Closing note" : SOURCES[f].label);

export function Pipeline() {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const { reduced } = useOpening();
  const { open } = useKhata();
  const ref = useRef<HTMLElement>(null);
  const textRef = useRef<RotatingTextRef>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const flow = FLOWS[index];
  const playing = auto && !reduced && inView;

  useEffect(() => {
    textRef.current?.jumpTo(index);
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % FLOWS.length), 5200);
    return () => window.clearTimeout(t);
  }, [playing, index]);

  const choose = (i: number) => {
    setAuto(false);
    setIndex(i);
  };

  return (
    <section id="how" ref={ref} className="section sheet-pad" aria-labelledby="how-title">
      <Head id="how-title" title="No new data entry" hi="कोई नई एंट्री नहीं">
        <p className="lead rotate-line">
          Galla reads{" "}
          <RotatingText
            ref={textRef}
            texts={FLOWS.map((f) => f.reading)}
            auto={false}
            splitBy="words"
            effect="slide"
            staggerDuration={0.03}
            mainClassName="rotating"
            style={{ color: feedInk(flow.id) }}
          />
          <span className="sr-only">: UPI alerts, supplier bills, WhatsApp orders, the khata and your closing note.</span>
          <span className="rotate-rest">and writes the ledger itself. Pick a source to see the record it makes and the khate it feeds.</span>
        </p>
      </Head>

      <div className="flow">
        <div className="flow-sources" role="group" aria-label="Sources the shop already has">
          {FLOWS.map((f, i) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={i === index}
              aria-controls="flow-panel"
              className="flow-src"
              onClick={() => choose(i)}
            >
              <span className="flow-src-name" style={{ color: feedInk(f.id) }}>
                {f.name}
              </span>
              <span className="flow-src-work hand">
                {f.work ?? (
                  <>
                    <Tick />
                    No extra work
                  </>
                )}
              </span>
              {i === index && playing && (
                <motion.span
                  key={`p${index}`}
                  className="flow-progress"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 5.2, ease: "linear" }}
                />
              )}
            </button>
          ))}
          <button type="button" className="link-btn flow-auto" onClick={() => setAuto((a) => !a)} disabled={reduced}>
            {auto && !reduced ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {auto && !reduced ? "Pause the tour" : "Play the tour"}
          </button>
        </div>

        <div id="flow-panel" className="flow-stage" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={flow.id}
              className="flow-grid"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flow-col">
                <span className="ctl-label">What the shop already has</span>
                <div className="flow-raw" data-scan={!reduced || undefined}>
                  {flow.raw}
                </div>
              </div>
              <InkDraw shape="arrow" className="flow-arrow" when width={2.2} delay={0.15} />
              <div className="flow-col">
                <span className="ctl-label">What Galla writes in the ledger</span>
                <dl className="flow-record">
                  {flow.record.map(([k, v], i) => (
                    <motion.div
                      key={k}
                      initial={reduced ? false : { clipPath: "inset(0 100% 0 0)" }}
                      animate={{ clipPath: "inset(0 0% 0 0)" }}
                      transition={{ duration: 0.45, delay: 0.35 + i * 0.16, ease: [0.33, 1, 0.68, 1] }}
                    >
                      <dt>{k}</dt>
                      <dd className="hand">{v}</dd>
                    </motion.div>
                  ))}
                </dl>
              </div>
              <InkDraw shape="arrow" className="flow-arrow" when width={2.2} delay={0.6} />
              <div className="flow-col">
                <span className="ctl-label">Which khate it feeds</span>
                <ul className="flow-feeds">
                  {KHATE.map((k) => {
                    const on = flow.feeds.includes(k.id);
                    return (
                      <li key={k.id} data-on={on || undefined}>
                        {on ? (
                          <button type="button" className="feed-link" onClick={() => open(k.id, true)}>
                            {k.name}
                            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                            <span className="sr-only"> (open this khata)</span>
                          </button>
                        ) : (
                          <span className="feed-off">{k.name}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>
          <p className="flow-foot">
            <span className="src" style={{ color: feedInk(flow.id) }}>
              {label(flow.id)}
            </span>{" "}
            Extra work for you: <span className="hand">{flow.work ?? "none"}</span>. Galla asks only when it isn't sure.
          </p>
        </div>
      </div>
    </section>
  );
}
