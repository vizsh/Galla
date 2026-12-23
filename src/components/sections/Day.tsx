import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent } from "motion/react";
import { MOMENTS } from "@/content/day";
import { appUrl } from "@/lib/cta";
import { Outside, type Crowd } from "../art/Counter";
import { useReduced } from "../state";
import { Head } from "./Head";
import { PauseSign, PlaySign } from "../signs";

const FROM = 6.5;
const TO = 22.5;
const HOLD_MS = 5200;
const at = (h: number) => `${((h - FROM) / (TO - FROM)) * 100}%`;
const nearest = (h: number) => MOMENTS.reduce((best, m, i) => (Math.abs(m.h - h) < Math.abs(MOMENTS[best].h - h) ? i : best), 0);

/** A day seen from the seller's side of the counter. The slider moves the sun; the shop moves with it. */
export function Day() {
  const still = useReduced();
  const t = useMotionValue(FROM);
  const slider = useRef<HTMLInputElement>(null);
  const stall = useRef<HTMLDivElement>(null);
  const seen = useInView(stall, { once: true, amount: 0.35 });
  const [stop, setStop] = useState(0);
  const [playing, setPlaying] = useState(false);
  const m = MOMENTS[stop];

  // The thumb follows the sun, whoever moved it.
  useMotionValueEvent(t, "change", (v) => {
    if (slider.current) slider.current.value = String(v);
  });

  const go = useCallback(
    (i: number) => {
      setStop(i);
      const far = Math.abs(MOMENTS[i].h - t.get());
      animate(t, MOMENTS[i].h, still ? { duration: 0 } : { duration: Math.min(1.8, 0.7 + far * 0.16), ease: [0.45, 0, 0.2, 1] });
    },
    [t, still],
  );

  // The shutter goes up when the visitor arrives.
  useEffect(() => {
    if (seen) go(0);
  }, [seen, go]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => (stop < MOMENTS.length - 1 ? go(stop + 1) : setPlaying(false)), HOLD_MS);
    return () => window.clearTimeout(id);
  }, [playing, stop, go]);

  const pick = (i: number) => {
    setPlaying(false);
    go(i);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? MOMENTS.length - 1 : step ? Math.min(MOMENTS.length - 1, Math.max(0, stop + step)) : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(to);
  };

  return (
    <section id="day" className="day" aria-labelledby="day-title">
      <div className="wrap">
        <Head id="day-title" title="Stand behind the counter for a day">
          Six moments from a sample shop: what goes round in the owner's head, and what it takes to put it down. Move the
          sun.
        </Head>
      </div>

      <div className="stall" ref={stall} data-night={m.h > 18.5 || undefined}>
        <div className="stall-view">
          <Outside t={t} crowd={stop as Crowd} still={still} />
        </div>

        <div className="stall-wall">
          <div className="moment-card" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={stop} initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={still ? undefined : { opacity: 0, y: -8, transition: { duration: 0.14 } }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
                <p className="moment-time">{m.time}</p>
                <h3 className="moment-title">{m.title}</h3>
                <p className="moment-mind">{m.mind}</p>
                <div className="talk" lang="hi-Latn">
                  {m.talk.map((x) => (
                    <div key={x.you} className="talk-turn">
                      <p className="talk-you">
                        <span className="sr-only">You: </span>
                        {x.you}
                      </p>
                      <p className="talk-galla">
                        <span className="sr-only">Galla: </span>
                        {x.galla}
                      </p>
                      {x.rows && (
                        <ul className="talk-rows">
                          {x.rows.map((r) => (
                            <li key={r.label} data-warn={r.warn || undefined}>
                              <span>
                                <b>{r.label}</b>
                                {r.sub && <small>{r.sub}</small>}
                              </span>
                              {r.value && <span className="num">{r.value}</span>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
                {!m.talk[0].pasted && (
                  <a className="moment-try" href={appUrl({ ask: m.talk[m.talk.length - 1].you })}>
                    Say this in the app
                  </a>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="stall-front">
          <button type="button" className="day-play" aria-pressed={playing} onClick={() => (playing ? setPlaying(false) : (go(stop === MOMENTS.length - 1 ? 0 : stop), setPlaying(true)))}>
            {playing ? <PauseSign /> : <PlaySign />}
            <span>{playing ? "Pause" : "Play the day"}</span>
          </button>
          <div className="day-line">
            <input
              ref={slider}
              type="range"
              min={FROM}
              max={TO}
              step={0.01}
              defaultValue={FROM}
              aria-label="Time of day"
              aria-valuetext={`${m.time}, ${m.title}`}
              onKeyDown={onKey}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPlaying(false);
                t.stop();
                t.set(v);
                setStop(nearest(v));
              }}
              onPointerUp={() => go(nearest(t.get()))}
            />
            <ol className="day-stops">
              {MOMENTS.map((x, i) => (
                <li key={x.time} style={{ left: at(x.h) }}>
                  <button type="button" tabIndex={-1} aria-current={i === stop || undefined} onClick={() => pick(i)}>
                    {x.time.replace(":00", "").split(" ")[0]}
                    <span> {x.time.split(" ")[1]}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
