import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { DAY_SUM, MORNING } from "@/content/copy";
import { InkDraw } from "../Ink";
import { ChatItem, Phone } from "../Phone";
import { useOpening } from "../state";
import { Head } from "./Head";

const STEP_MS = 6000;

export function Day() {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const { reduced } = useOpening();
  const ref = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.45 });
  const beat = MORNING[index];
  const playing = auto && !reduced && inView;

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % MORNING.length), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, index]);

  // Long screens (the 8:00 briefing) open on their first decision.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const t = window.setTimeout(
      () => {
        const target = body.querySelector<HTMLElement>("[data-first]");
        body.scrollTo({ top: target ? target.offsetTop - 10 : 0, behavior: reduced ? "auto" : "smooth" });
      },
      reduced ? 0 : 900,
    );
    return () => window.clearTimeout(t);
  }, [index, reduced]);

  const go = (i: number) => {
    setAuto(false);
    setIndex((i + MORNING.length) % MORNING.length);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else return;
    e.preventDefault();
    window.requestAnimationFrame(() => document.getElementById(`beat-${(index + (e.key === "ArrowRight" ? 1 : -1) + MORNING.length) % MORNING.length}`)?.focus());
  };

  let firstMarked = false;

  return (
    <section id="morning" ref={ref} className="section sheet-pad" aria-labelledby="morning-title">
      <Head id="morning-title" title="One day at the shop, five moments" hi="कल से आज तक">
        <p className="lead">
          From a bill photographed at 11 in the morning to the reminder sent at 8:02 the next day. Play it, or open any
          moment.
        </p>
      </Head>

      <div className="day">
        <div className="day-track">
          <div className="day-strip" role="tablist" aria-label="Moments in the day" onKeyDown={onKey}>
            {MORNING.map((b, i) => {
              const on = i === index;
              return (
                <button
                  key={b.when + b.day}
                  id={`beat-${i}`}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  aria-controls="day-panel"
                  tabIndex={on ? 0 : -1}
                  className="day-stop"
                  data-night-after={i === 2 || undefined}
                  onClick={() => go(i)}
                >
                  <span className="day-when">
                    <span lang="hi">{b.day === "kal" ? "कल" : "आज"}</span> {b.when}
                  </span>
                  <span className="day-dot" aria-hidden="true">
                    {on && <InkDraw shape="circle" className="day-ring" when width={2.2} duration={0.45} />}
                  </span>
                  <span className="day-name">{b.work === "None" ? "No work" : b.work}</span>
                  {on && playing && (
                    <motion.span
                      key={`p${index}`}
                      className="flow-progress"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: STEP_MS / 1000, ease: "linear" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <span className="day-night" aria-hidden="true">
            shop closed
          </span>
        </div>

        <div className="day-body" id="day-panel" role="tabpanel" aria-labelledby={`beat-${index}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={index}
              className="day-text"
              initial={reduced ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: -8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <h3 className="h3">
                <span className="h3-time">
                  <span lang="hi">{beat.day === "kal" ? "कल" : "आज"}</span> {beat.when}
                </span>{" "}
                {beat.title}
              </h3>
              <p className="day-copy">{beat.body}</p>
              <p className="day-work">
                Extra work: <span className="hand">{beat.work}</span>
              </p>
            </motion.div>
          </AnimatePresence>
          <div className="day-ctl">
            <button type="button" className="step-btn" aria-label="Previous moment" onClick={() => go(index - 1)}>
              <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => setAuto((a) => !a)}
              disabled={reduced}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" className="step-btn" aria-label="Next moment" onClick={() => go(index + 1)}>
              <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <span className="day-count">
              {index + 1} of {MORNING.length}
            </span>
          </div>
        </div>

        <table className="ledger day-sum">
          <caption className="day-sum-cap">The day, added up</caption>
          <thead>
            <tr>
              <th scope="col" className="day-sum-when">
                <span className="sr-only">When</span>
              </th>
              <th scope="col">You did</th>
              <th scope="col">Galla did</th>
            </tr>
          </thead>
          <tbody>
            {DAY_SUM.map(([you, galla], i) => (
              <tr key={i} data-on={i === index || undefined} aria-current={i === index ? "step" : undefined}>
                <td className="day-sum-when">{MORNING[i].when}</td>
                <td className="hand">{you}</td>
                <td>{galla}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2} className="hand">
                One photo, 30 seconds, one tap
              </th>
              <td>Everything else, worked out by Galla</td>
            </tr>
          </tfoot>
        </table>

        <figure className="day-phone">
          <Phone ref={bodyRef} time={beat.when.replace(/^0/, "")}>
            <AnimatePresence mode="popLayout" initial={false}>
              {beat.screen.map((msg, i) => {
                const first = !firstMarked && msg.kind === "text" && !!msg.decision;
                if (first) firstMarked = true;
                return (
                  <motion.div
                    key={`${index}-${i}`}
                    className="chat-slot"
                    data-first={first || undefined}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={{ duration: 0.36, delay: reduced ? 0 : 0.12 + i * 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ChatItem msg={msg} />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </Phone>
          <figcaption className="sample-note">Sample screens. Tap an underlined number to see where it came from.</figcaption>
        </figure>
      </div>
    </section>
  );
}
