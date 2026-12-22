import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import RotatingText from "@/components/reactbits/RotatingText";
import { MORNING, SOURCE_TABLE, type Beat } from "@/content/copy";
import { SOURCES } from "@/lib/sources";
import { Struck, Tick } from "../Ink";
import { ChatItem, Phone } from "../Phone";
import { useMedia, useOpening } from "../state";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const LEAKS: { slip: string; where: { label: string; ink: string }[] }[] = [
  {
    slip: "A regular stops coming, and nobody notices for weeks.",
    where: [
      { label: "UPI alerts", ink: SOURCES.upi.ink },
      { label: "WhatsApp", ink: SOURCES.wa.ink },
    ],
  },
  {
    slip: "A fast seller runs out two days before the salesman comes.",
    where: [
      { label: "Bills", ink: SOURCES.bill.ink },
      { label: "Closing notes", ink: "var(--color-ink)" },
    ],
  },
  {
    slip: "A stranger's payment turns out to be a trap.",
    where: [{ label: "The UPI alert itself", ink: SOURCES.upi.ink }],
  },
  {
    slip: "Udhaar grows old on loose pages.",
    where: [{ label: "Khata", ink: SOURCES.khata.ink }],
  },
];

export function Why() {
  return (
    <section id="why" className="section sheet-pad" aria-labelledby="why-title">
      <header className="head">
        <h2 id="why-title" className="h2">
          The delivery apps remember every household. Your shop remembers in your head.
        </h2>
      </header>
      <div className="split">
        <div className="prose">
          <p className="lead">
            A kirana runs on knowing its people: who comes every four days, what runs out before the salesman visits,
            whose udhaar is getting old. Quick commerce made that a machine's job. In a busy shop it is still one
            person's memory, and four things keep slipping through it.
          </p>
          <p className="cite-note">
            About 2 lakh kiranas closed in FY25, by the distributors' federation's count (AICPDF).
          </p>
        </div>
        <table className="ledger leaks">
          <caption className="sr-only">What slips, and where it was already recorded</caption>
          <thead>
            <tr>
              <th scope="col">What slips</th>
              <th scope="col">Already on record in</th>
            </tr>
          </thead>
          <tbody>
            {LEAKS.map((leak) => (
              <tr key={leak.slip}>
                <td className="hand leak-slip">{leak.slip}</td>
                <td className="leak-where">
                  {leak.where.map((w) => (
                    <span key={w.label} style={{ color: w.ink }}>
                      {w.label}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const ROTATING = [
  { text: "UPI alerts", ink: SOURCES.upi.ink },
  { text: "supplier bills", ink: SOURCES.bill.ink },
  { text: "WhatsApp orders", ink: SOURCES.wa.ink },
  { text: "the khata", ink: SOURCES.khata.ink },
  { text: "your closing note", ink: "var(--color-ink)" },
];

export function How() {
  const { reduced } = useOpening();
  const [index, setIndex] = useState(0);
  return (
    <section id="how" className="section sheet-pad" aria-labelledby="how-title">
      <header className="head">
        <h2 id="how-title" className="h2">
          No new data entry
          <span className="gloss" lang="hi">
            कोई नई एंट्री नहीं
          </span>
        </h2>
        <p className="lead rotate-line">
          Galla reads{" "}
          <RotatingText
            texts={ROTATING.map((r) => r.text)}
            auto={!reduced}
            rotationInterval={2200}
            splitBy="words"
            effect="slide"
            staggerDuration={0.04}
            mainClassName="rotating"
            style={{ color: ROTATING[index].ink }}
            onNext={setIndex}
          />
        </p>
      </header>

      <table className="ledger sources">
        <caption className="sr-only">What Galla reads, and the extra work it asks of the shop</caption>
        <thead>
          <tr>
            <th scope="col">Source</th>
            <th scope="col">What Galla reads</th>
            <th scope="col">Extra work for you</th>
          </tr>
        </thead>
        <tbody>
          {SOURCE_TABLE.map((row, i) => (
            <tr key={row.name}>
              <th scope="row" className="src-name" style={{ color: row.source === "voice" ? "var(--color-ink)" : SOURCES[row.source].ink }}>
                {row.name}
              </th>
              <td>{row.reads}</td>
              <td className="hand work">
                {row.work ?? (
                  <span className="none">
                    <Tick delay={i * 0.08} />
                    None
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="refuse">
        <p className="hand refuse-line">
          <Struck>Type every sale into an app</Struck>
        </p>
        <p className="refuse-note">
          Galla never asks for this. What it can't see is cash sales item by item: it takes the cash total you say at
          closing, and learns stock from what you buy rather than what you sell.
        </p>
      </div>
    </section>
  );
}

export function Morning() {
  const wide = useMedia("(min-width: 1024px)");
  const [active, setActive] = useState(0);
  return (
    <section id="morning" className="section sheet-pad" aria-labelledby="morning-title">
      <header className="head">
        <h2 id="morning-title" className="h2">
          One morning with Galla
          <span className="gloss" lang="hi">
            एक सुबह
          </span>
        </h2>
        <p className="lead">Yesterday's records go in on their own. At 8:00 they come back as decisions.</p>
      </header>
      <div className="morning-grid">
        <ol className="beats">
          {MORNING.map((beat, i) => (
            <BeatItem key={beat.when} beat={beat} active={wide && active === i} onEnter={() => setActive(i)} inline={!wide} />
          ))}
        </ol>
        {wide && (
          <div className="morning-phone">
            <StickyPhone beat={MORNING[active]} index={active} />
          </div>
        )}
      </div>
    </section>
  );
}

function BeatItem({ beat, active, onEnter, inline }: { beat: Beat; active: boolean; onEnter: () => void; inline: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
  useEffect(() => {
    if (inView) onEnter();
  }, [inView, onEnter]);
  return (
    <li ref={ref} className="beat" data-active={active || undefined}>
      <p className="beat-time">
        <span lang="hi">{beat.day === "kal" ? "कल" : "आज"}</span> <span className="hand">{beat.when}</span>
      </p>
      <h3 className="h3">{beat.title}</h3>
      <p className="beat-body">{beat.body}</p>
      <p className="beat-work">
        Extra work: <span className="hand">{beat.work}</span>
      </p>
      {inline && (
        <div className="crop" aria-label={`Sample chat at ${beat.when}`} role="group">
          {beat.screen.map((msg, i) => (
            <ChatItem key={i} msg={msg} />
          ))}
        </div>
      )}
    </li>
  );
}

function StickyPhone({ beat, index }: { beat: Beat; index: number }) {
  const { reduced } = useOpening();
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    body.scrollTo({ top: 0 });
    const timer = window.setTimeout(
      () => body.scrollTo({ top: body.scrollHeight, behavior: reduced ? "auto" : "smooth" }),
      reduced ? 0 : 700,
    );
    return () => window.clearTimeout(timer);
  }, [index, reduced]);
  return (
    <figure className="sticky-phone">
      <Phone ref={bodyRef} time={beat.when.replace(/^0/, "")} className="phone-tilt">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            className="chat-stack"
            initial="hidden"
            animate="shown"
            exit="gone"
            variants={{
              hidden: {},
              shown: { transition: { staggerChildren: reduced ? 0 : 0.14 } },
              gone: { opacity: 0, transition: { duration: 0.14 } },
            }}
          >
            {beat.screen.map((msg, i) => (
              <motion.div
                key={i}
                className="chat-slot"
                variants={{
                  hidden: reduced ? {} : { opacity: 0, y: 8 },
                  shown: { opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE_OUT } },
                }}
              >
                <ChatItem msg={msg} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </Phone>
      <figcaption className="sample-note">Sample screens. Scroll the morning on the left.</figcaption>
    </figure>
  );
}
