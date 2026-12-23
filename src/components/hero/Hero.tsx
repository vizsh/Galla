import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HERO } from "@/content/hero";
import { appUrl } from "@/lib/cta";
import { useMedia, useReduced } from "../state";
import { Khata } from "../art/Khata";
import { Note, SCRAPS, type Scrap } from "./Notes";
import { Phone, type Now, type PhoneApi } from "./Phone";

/** Once the scraps are gone, the same shop can be asked about them. */
const ASKS = ["Sharma ji ka kitna baaki hai?", "Kal kya yaad rakhna hai?", "Kya khatam hone wala hai?"];

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

export function Hero() {
  const phone = useRef<PhoneApi>(null);
  const still = useReduced();
  const mouse = useMedia("(hover: hover) and (pointer: fine)");
  const [gone, setGone] = useState<string[]>([]);
  const [now, setNow] = useState<Now>({ waiting: 0, saved: 0 });
  const [held, setHeld] = useState(false);
  const [over, setOver] = useState(false);
  const [round, setRound] = useState(0);

  const stage = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const land = useCallback(
    (s: Scrap) => {
      setGone((g) => (g.includes(s.id) ? g : [...g, s.id]));
      phone.current?.say(s.say);
      // On a small screen the phone may still be below the fold: bring it up the first time.
      const at = phone.current?.box();
      if (!shown.current && !mouse && at && at.top + at.height * 0.6 > window.innerHeight)
        stage.current?.scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
      shown.current = true;
    },
    [mouse, still],
  );
  const again = () => {
    setGone([]);
    setNow({ waiting: 0, saved: 0 });
    setRound((r) => r + 1);
    phone.current?.reset();
  };

  const left = SCRAPS.length - gone.length;
  const empty = left === 0;
  const coach =
    gone.length === 0
      ? mouse
        ? "Drag a scrap onto the phone, or click it."
        : "Tap a scrap. It goes into the phone."
      : now.waiting > 0
        ? `${WORDS[now.waiting] ?? now.waiting} waiting on one sheet. One “haan” writes ${now.waiting === 1 ? "it" : "them all"}.`
        : empty && now.saved > 0
          ? "All written down. Now ask it."
          : left > 0
            ? `${WORDS[left]} still in your head.`
            : "Reading them now.";

  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-in">
        <div className="hero-copy">
          <h1 id="hero-title">{HERO.title}</h1>
          <p className="hero-hi" lang="hi">
            {HERO.hindi}
          </p>
          <p className="hero-lede">{HERO.lede}</p>
          <div className="hero-actions">
            <a className="btn btn-red" href={appUrl()}>
              Open the app
            </a>
            <a className="btn btn-quiet" href="#day">
              See a shop's day
            </a>
          </div>
        </div>

        <div className="hero-stage" ref={stage} data-held={held || undefined}>
          <Khata />
          <div className="scraps" key={round}>
            {SCRAPS.filter((s) => !gone.includes(s.id)).map((s) => (
              <Note key={s.id} scrap={s} i={SCRAPS.indexOf(s)} phone={phone} drag={mouse} still={still} onHold={setHeld} onOver={setOver} onLand={land} />
            ))}
          </div>
          <Phone ref={phone} onNow={setNow} over={over} held={held} />
          <AnimatePresence>
            {empty && (
              <motion.ul className="after" initial="off" animate="on" exit="off" transition={{ staggerChildren: 0.09, delayChildren: still ? 0 : 0.35 }} aria-label="Ask the same shop">
                {ASKS.map((q) => (
                  <motion.li key={q} variants={{ off: { opacity: 0, scale: still ? 1 : 0.8 }, on: { opacity: 1, scale: 1 } }}>
                    <button type="button" onClick={() => phone.current?.say(q)} lang="hi-Latn">
                      {q}
                    </button>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
          <div className="coach">
            <p role="status">{coach}</p>
            {now.waiting > 0 && (
              <button type="button" onClick={() => phone.current?.say("haan")}>
                Say haan
              </button>
            )}
            {empty && now.waiting === 0 && now.saved > 0 && (
              <button type="button" onClick={again}>
                Again
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
