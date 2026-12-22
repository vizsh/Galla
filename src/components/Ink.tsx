import { useRef, type CSSProperties, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/sources";
import { useOpening } from "./state";

const SHAPES = {
  circle: {
    viewBox: "0 0 100 42",
    d: "M14 21C9 9 44 3 68 5C91 7 100 17 95 28C89 38 52 41 27 37C9 34 2 25 8 15C12 9 21 6 31 5",
  },
  tick: { viewBox: "0 0 26 24", d: "M3 13C6 15 8 18 10 21C13 14 17 8 23 3" },
  strike: { viewBox: "0 0 100 16", d: "M1 9C25 6 50 11 75 7C85 6 93 7 99 6" },
  underline: { viewBox: "0 0 100 10", d: "M1 7C22 4 48 8 70 5C82 4 92 5 99 4" },
  double: { viewBox: "0 0 100 12", d: "M1 4C30 3 70 4 99 3M3 9C34 8 68 9 98 8" },
  arrow: { viewBox: "0 0 60 24", d: "M2 16C16 6 34 4 52 10M45 4C49 7 52 9 55 11C51 13 48 16 46 20" },
  brace: { viewBox: "0 0 20 100", d: "M3 2C10 3 10 10 10 22C10 38 10 44 17 50C10 56 10 62 10 78C10 90 10 97 3 98" },
} as const;

export type InkShape = keyof typeof SHAPES;

type DrawProps = {
  shape: InkShape;
  className?: string;
  style?: CSSProperties;
  color?: string;
  width?: number;
  delay?: number;
  duration?: number;
  /** Controlled: draw when true. Uncontrolled: draw once on scroll into view. */
  when?: boolean;
};

/** A stroked path that draws itself, the page's ink-draw grammar. */
export function InkDraw({
  shape,
  className,
  style,
  color = "currentColor",
  width = 2.2,
  delay = 0,
  duration = 0.7,
  when,
}: DrawProps) {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.9 });
  const { reduced } = useOpening();
  const show = reduced || (when ?? seen);
  const { viewBox, d } = SHAPES[shape];
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={cn("ink", className)}
      style={style}
      fill="none"
    >
      <motion.path
        d={d}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={show ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        transition={{
          pathLength: { duration, delay, ease: [0.65, 0, 0.35, 1] },
          opacity: { duration: 0.01, delay },
        }}
      />
    </svg>
  );
}

type MarkProps = { children: ReactNode; className?: string; color?: string; delay?: number; when?: boolean };

/** Text with a hand-drawn ink ring around it. */
export function Circled({ children, className, color, delay, when }: MarkProps) {
  return (
    <span className={cn("circled", className)}>
      {children}
      <InkDraw shape="circle" className="circled-ink" color={color} delay={delay} when={when} />
    </span>
  );
}

/** Text crossed out in ink. */
export function Struck({ children, className, color, delay, when }: MarkProps) {
  return (
    <span className={cn("struck", className)}>
      {children}
      <InkDraw shape="strike" className="struck-ink" color={color} width={2.4} delay={delay} when={when} duration={0.5} />
    </span>
  );
}

/** A ticked item: the tick draws, the label stays. */
export function Tick({ className, color, delay }: { className?: string; color?: string; delay?: number }) {
  return <InkDraw shape="tick" className={cn("tick", className)} color={color} width={2.6} delay={delay} duration={0.45} />;
}

/** Rough ink edge used by stamps; rendered once per page. */
export function InkFilters() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <filter id="ink-rough" x="-4%" y="-8%" width="108%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="ink-stamp" x="-6%" y="-14%" width="112%" height="128%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="11" result="grain" />
        <feComponentTransfer in="grain" result="speckle">
          <feFuncA type="discrete" tableValues="1 1 1 1 1 1 0.82 0.38 0.1 0" />
        </feComponentTransfer>
        <feComposite in="SourceGraphic" in2="speckle" operator="in" result="inked" />
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="warp" />
        <feDisplacementMap in="inked" in2="warp" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
