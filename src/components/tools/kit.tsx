import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { SOURCES, cn, type SourceId } from "@/lib/sources";
import { InkDraw } from "../Ink";
import { useOpening } from "../state";

/** Choices that behave as radio buttons, drawn as ledger tabs with an ink underline. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  hideLabel,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={cn("seg", className)}>
      <legend className={cn("ctl-label", hideLabel && "sr-only")}>{label}</legend>
      <div className="seg-row">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label key={o.value} className="seg-opt" data-on={on || undefined}>
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span className="seg-text">{o.label}</span>
              {on && (
                <motion.span
                  layoutId={`${name}-ink`}
                  className="seg-ink"
                  transition={{ type: "spring", stiffness: 520, damping: 40 }}
                />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A range input on a ruled track, with its value written beside the label. */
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

/** A checkbox ticked in ink. */
export function InkCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inkcheck">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="inkcheck-box" aria-hidden="true">
        {checked && <InkDraw shape="tick" when width={2.8} duration={0.28} />}
      </span>
      <span>{label}</span>
    </label>
  );
}

/** A decision stamp. Give it a new `stampKey` and it comes down again. */
export function Stamp({
  title,
  detail,
  tilt = -1.2,
  stampKey,
  className,
}: {
  title: string;
  detail?: string;
  tilt?: number;
  stampKey: string;
  className?: string;
}) {
  const { reduced } = useOpening();
  return (
    <motion.div
      key={stampKey}
      className={cn("stamp", className)}
      style={{ rotate: tilt }}
      initial={reduced ? false : { opacity: 0, scale: 1.4, rotate: tilt + 6 }}
      animate={{ opacity: 1, scale: 1, rotate: tilt }}
      transition={{ type: "spring", stiffness: 560, damping: 17, mass: 0.9, opacity: { duration: 0.08 } }}
    >
      <span className="stamp-title">{title}</span>
      {detail && <span className="stamp-detail">{detail}</span>}
    </motion.div>
  );
}

export type Feed = SourceId | "voice";

export const feedInk = (f: Feed) => (f === "voice" ? "var(--color-ink)" : SOURCES[f].ink);
export const feedLabel = (f: Feed) => (f === "voice" ? "Closing note" : SOURCES[f].label);

/** One khata page: the promise, what it reads, its limit, and the working tool. */
export function KhataPage({
  name,
  hi,
  promise,
  reads,
  limit,
  method,
  children,
  aside,
}: {
  name: string;
  hi: string;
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
            {name}{" "}
            <span className="kpage-hi" lang="hi">
              {hi}
            </span>
          </h3>
          <p className="kpage-promise">{promise}</p>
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
          <span className="hand">Limit:</span> {limit}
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
