import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { SOURCES, type SourceId } from "@/lib/sources";
import { TickSign } from "../signs";
import { useReduced } from "../state";

/** A range input with its value beside the label. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  valueText,
  marks,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display: ReactNode;
  valueText?: string;
  marks?: { at: number; label: string }[];
}) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="slider">
      <div className="slider-top">
        <label htmlFor={id} className="ctl-label">
          {label}
        </label>
        <output htmlFor={id} className="slider-val">
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--pct": `${pct}%` } as CSSProperties}
      />
      {marks && (
        <div className="slider-marks" aria-hidden="true">
          {marks.map((m) => (
            <span key={m.label} style={{ left: `${((m.at - min) / (max - min)) * 100}%` }}>
              {m.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A checkbox. */
export function InkCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inkcheck">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="inkcheck-box" aria-hidden="true">
        {checked && <TickSign size={17} />}
      </span>
      <span>{label}</span>
    </label>
  );
}

/** The decision a khata comes to. Give it a new `stampKey` and it appears again. */
export function Stamp({ title, detail, stampKey }: { title: string; detail?: string; stampKey: string }) {
  const reduced = useReduced();
  return (
    <motion.div
      key={stampKey}
      className="stamp"
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="stamp-title">{title}</span>
      {detail && <span className="stamp-detail">{detail}</span>}
    </motion.div>
  );
}

/** A small tick before a line that is fine. */
export function Tick() {
  return <TickSign className="tick" />;
}

export type Feed = SourceId | "voice";

export const feedInk = (f: Feed) => (f === "voice" ? "var(--color-ink)" : SOURCES[f].ink);
export const feedLabel = (f: Feed) => (f === "voice" ? "Closing note" : SOURCES[f].label);

/** One khata page: the promise, what it reads, its limit, and the working tool. */
export function KhataPage({
  name,
  promise,
  reads,
  limit,
  method,
  children,
  aside,
}: {
  name: string;
  promise: string;
  reads: Feed[];
  limit: string;
  method: string;
  children: ReactNode;
  aside: ReactNode;
}) {
  return (
    <div className="kpage">
      <header className="kpage-head">
        <div>
          <h3 className="h3">
            {promise}
            <span className="sr-only"> {name}</span>
          </h3>
        </div>
        <div className="kpage-decision" aria-live="polite">
          {aside}
        </div>
      </header>
      {children}
      <footer className="kpage-foot">
        <p className="reads">
          <span className="reads-label">Reads</span>
          {reads.map((f) => (
            <span key={f} className="src" style={{ color: feedInk(f) }}>
              {feedLabel(f)}
            </span>
          ))}
        </p>
        <p className="kpage-method">{method}</p>
        <p className="kpage-limit">
          <b>Limit:</b> {limit}
        </p>
      </footer>
    </div>
  );
}

/* Chart scaffolding: plain SVG, sized by viewBox, numbers in ink. */

/** The chart's rendered width: the viewBox is drawn at 1:1, so text keeps its set size on a phone. */
export function useChartWidth(initial = 600) {
  const ref = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(280, Math.round(el.getBoundingClientRect().width)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

export const logScale = (d0: number, d1: number, r0: number, r1: number) => {
  const l0 = Math.log(d0);
  const l1 = Math.log(d1);
  return (v: number) => r0 + ((Math.log(Math.max(v, d0)) - l0) / (l1 - l0)) * (r1 - r0);
};

export function SampleTag({ children = "Sample shop" }: { children?: ReactNode }) {
  return <span className="sample-tag">{children}</span>;
}
