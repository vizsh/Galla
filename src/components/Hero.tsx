import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BookOpen } from "lucide-react";
import { BRIEFING, DECISIONS, YESTERDAY } from "@/content/copy";
import { startLink } from "@/lib/cta";
import { SOURCES, SOURCE_ORDER, cn } from "@/lib/sources";
import { Circled, InkDraw } from "./Ink";
import { ChatItem, Phone } from "./Phone";
import { TL, useLegend, useOpening } from "./state";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  return (
    <section id="top" className="hero sheet-pad" aria-labelledby="hero-title">
      <p className="shubh" lang="hi" aria-hidden="true">
        ॥ शुभ लाभ ॥
      </p>
      <div className="hero-grid">
        <div className="hero-copy">
          <DateRail />
          <h1 id="hero-title" className="hero-title">
            Your shop's memory, kept for you.
          </h1>
          <p className="hero-dev" lang="hi">
            दुकान की याददाश्त
          </p>
          <p className="hero-lede">
            No new data entry: Galla reads the UPI alerts, supplier bills, WhatsApp orders and khata your shop already
            has, and sends you three decisions on WhatsApp every morning at 8.
          </p>
          <div className="hero-actions">
            <a className="btn-stamp" {...startLink}>
              Start on WhatsApp
              <ArrowRight size={19} strokeWidth={2.2} aria-hidden="true" />
            </a>
            <a className="btn-ink" href="#khate">
              <BookOpen size={18} strokeWidth={2} aria-hidden="true" />
              Try the four khate
            </a>
          </div>
        </div>
        <BriefingPhone />
        <Yesterday />
        <Stamps />
      </div>
    </section>
  );
}

function DateRail() {
  const { play } = useOpening();
  const today = new Date();
  const days = [7, 6, 5, 4, 3, 2, 1].map((n) => {
    const d = new Date(today);
    d.setDate(today.getDate() - n);
    return d.getDate();
  });
  const hiMonth = new Intl.DateTimeFormat("hi-IN", { month: "long" }).format(today);
  const spoken = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(today);
  return (
    <p className="rail">
      <span className="sr-only">Today is {spoken}.</span>
      <span className="rail-days" aria-hidden="true">
        {days.map((d, i) => (
          <span key={i} className={i < 3 ? "rail-old" : undefined}>
            {d}
          </span>
        ))}
        <Circled className="rail-aaj" when={play} delay={TL.aaj}>
          <span lang="hi">आज</span> {today.getDate()} <span lang="hi">{hiMonth}</span>
        </Circled>
      </span>
    </p>
  );
}

function Legend() {
  const { active, locked, preview, toggle } = useLegend();
  return (
    <div className="legend" role="group" aria-label="Sources. Choose one to light up what it feeds.">
      <span className="legend-hint" aria-hidden="true">
        <span className="hint-hover">point at a source</span>
        <span className="hint-touch">tap a source</span>
        <InkDraw shape="arrow" className="legend-arrow" width={2} />
      </span>
      {SOURCE_ORDER.map((s) => (
        <button
          key={s}
          type="button"
          className="legend-key"
          data-on={active === s || undefined}
          aria-pressed={locked === s}
          style={{ color: SOURCES[s].ink }}
          onPointerEnter={(e) => e.pointerType === "mouse" && preview(s)}
          onPointerLeave={(e) => e.pointerType === "mouse" && preview(null)}
          onClick={() => toggle(s)}
        >
          {SOURCES[s].label}
          <span className="legend-swatch" aria-hidden="true" />
          {locked === s && <InkDraw shape="circle" className="legend-ring" when duration={0.45} width={2.4} />}
        </button>
      ))}
    </div>
  );
}

function Yesterday() {
  const { play, reduced } = useOpening();
  const { active, preview } = useLegend();
  return (
    <div className="rows">
      <div className="rows-head">
        <p className="rows-title" id="rows-title">
          <span lang="hi">कल</span> Yesterday, already written in
        </p>
        <Legend />
      </div>
      <table className="ledger ledger-hero" aria-labelledby="rows-title">
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col" className="col-from">
              From
            </th>
            <th scope="col">Entry</th>
            <th scope="col" className="num">
              ₹
            </th>
          </tr>
        </thead>
        <tbody>
          {YESTERDAY.map((row, r) => {
            const on = active === row.source;
            const cells = [row.time, SOURCES[row.source].label, row.entry, row.amount];
            return (
              <tr
                key={r}
                data-dim={(!!active && !on) || undefined}
                onPointerEnter={(e) => e.pointerType === "mouse" && preview(row.source)}
                onPointerLeave={(e) => e.pointerType === "mouse" && preview(null)}
              >
                {cells.map((text, c) => (
                  <td
                    key={c}
                    className={cn(c === 1 ? "src col-from" : "hand", c === 2 && "entry", c === 3 && "num")}
                  >
                    {c === 2 && (
                      <span className="src src-inline" style={{ color: SOURCES[row.source].ink }} aria-hidden="true">
                        {SOURCES[row.source].label}
                      </span>
                    )}
                    <motion.span
                      className="write"
                      style={c === 1 ? { color: SOURCES[row.source].ink } : undefined}
                      initial={reduced ? false : { clipPath: "inset(0 100% 0 0)" }}
                      animate={play ? { clipPath: "inset(0 0% 0 0)" } : undefined}
                      transition={{ duration: 0.5, delay: TL.rows + r * TL.row + c * TL.cell, ease: [0.33, 1, 0.68, 1] }}
                    >
                      {text}
                    </motion.span>
                    {c === 2 && on && (
                      <InkDraw
                        shape="underline"
                        className="row-underline"
                        color={SOURCES[row.source].ink}
                        when
                        width={2.6}
                        duration={0.4}
                      />
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="carried">
        <span className="carried-label">
          <span lang="hi">कल</span> total
        </span>
        <span className="carried-figs hand">
          <span>UPI ₹18,420</span>
          <span>Cash ₹9,600</span>
          <span>Udhaar ₹340</span>
        </span>
      </p>
    </div>
  );
}

function Stamps() {
  const { play, reduced } = useOpening();
  const { active } = useLegend();
  return (
    <ol className="stamps" aria-label="Today's three decisions">
      {DECISIONS.map((d, i) => {
        const fed = !!active && d.feeds.includes(active);
        const delay = TL.stamps + i * TL.stamp;
        return (
          <li key={d.id} className="stamp-slot" data-dim={(!!active && !fed) || undefined}>
            <motion.div
              className="stamp"
              style={{ rotate: d.tilt }}
              initial={reduced ? false : { opacity: 0, scale: 1.45, rotate: d.tilt + 7 }}
              animate={play ? { opacity: 1, scale: 1, rotate: d.tilt } : undefined}
              transition={{
                type: "spring",
                stiffness: 560,
                damping: 16,
                mass: 0.9,
                delay,
                opacity: { duration: 0.1, delay },
              }}
            >
              <span className="stamp-title">{d.title}</span>
              <span className="stamp-detail">{d.detail}</span>
            </motion.div>
            {fed && active && (
              <span className="stamp-from" style={{ color: SOURCES[active].ink }}>
                fed by {SOURCES[active].label}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function BriefingPhone() {
  const { play, reduced } = useOpening();
  const { active } = useLegend();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) {
      setCount(BRIEFING.length);
      return;
    }
    if (!play) return;
    const timers = TL.msgs.map((t, i) => window.setTimeout(() => setCount((n) => Math.max(n, i + 1)), t * 1000));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [play, reduced]);

  // Follow the messages in; once all are in, settle where the totals and the first decision both show.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body || count === 0) return;
    const done = count >= BRIEFING.length;
    const anchor = body.querySelector<HTMLElement>("[data-feeds]");
    const top = done && anchor ? anchor.offsetTop - 132 : body.scrollHeight;
    const t = window.setTimeout(() => body.scrollTo({ top, behavior: reduced ? "auto" : "smooth" }), done && !reduced ? 450 : 0);
    return () => window.clearTimeout(t);
  }, [count, reduced]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !active) return;
    const target = body.querySelector<HTMLElement>(`[data-feeds~="${active}"]`);
    if (target) body.scrollTo({ top: target.offsetTop - 12, behavior: reduced ? "auto" : "smooth" });
  }, [active, reduced]);

  return (
    <figure className="hero-phone">
      <Phone ref={bodyRef} time="8:00" className="phone-tilt">
        <AnimatePresence initial={false}>
          {BRIEFING.slice(0, count).map((msg, i) => {
            const decision = msg.kind === "text" ? DECISIONS.find((d) => d.id === msg.decision) : undefined;
            return (
              <motion.div
                key={i}
                className="chat-slot"
                data-feeds={decision?.feeds.join(" ")}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: EASE_OUT }}
              >
                <div
                  className="chat-dim"
                  data-dim={(!!active && !!decision && !decision.feeds.includes(active)) || undefined}
                >
                  <ChatItem msg={msg} />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </Phone>
      <figcaption className="sample-note">Sample screen. Tap an underlined number to see where it came from.</figcaption>
    </figure>
  );
}
