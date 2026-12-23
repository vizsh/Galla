import type { ReactNode } from "react";

/* Cut-paper goods. Each one stands on its own bottom middle: (0, 0) is where it touches the shelf. */

export const C = {
  red: "#b3202a", redD: "#8a1720", redL: "#dc5a56", rose: "#f4c3b8",
  gold: "#e8a317", goldD: "#c07f0b", goldL: "#f7d072", cream: "#fff3d6",
  ink: "#1e2f6b", inkM: "#4059a8", inkL: "#93a6dc", ice: "#d9e1f6",
  green: "#00806a", greenD: "#005f50", greenL: "#62bca6", mint: "#cfece4",
  violet: "#6a3d9a", lilac: "#cdb8e8",
  kraft: "#cb9d66", kraftD: "#a97b47", kraftL: "#e6c698",
  white: "#ffffff", paper: "#fbfcff", grey: "#c3cbe0", greyD: "#8f9abb",
};

type At = { x?: number; y?: number; s?: number; r?: number };
/** Puts a thing on a shelf. */
export const Put = ({ x = 0, y = 0, s = 1, r = 0, children }: At & { children: ReactNode }) => (
  <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s !== 1 ? ` scale(${s})` : ""}`}>{children}</g>
);

/** Light from the left, shade on the right: the same on everything. */
const Lit = ({ w, h, r = 4, y = 0 }: { w: number; h: number; r?: number; y?: number }) => (
  <>
    <path d={`M${-w / 2 + r} ${-h + y}h${w * 0.1}v${h}h${-w * 0.1}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`} fill="#fff" opacity={0.26} />
    <path d={`M${w / 2 - r} ${-h + y}h${-w * 0.16}v${h}h${w * 0.16}a${r} ${r} 0 0 0 ${r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 0 ${-r} ${-r}z`} fill={C.ink} opacity={0.13} />
  </>
);

/** A sealed packet: crimped at both ends. */
export const Packet = ({ w = 44, h = 62, a = C.red, b = C.goldL, mark = "sun" }: { w?: number; h?: number; a?: string; b?: string; mark?: "sun" | "band" | "wave" | "leaf" }) => {
  const n = Math.round(w / 6);
  const zig = (y: number, up: number) => Array.from({ length: n }, (_, i) => `L${(-w / 2 + ((i + 0.5) * w) / n).toFixed(1)} ${y + up}L${(-w / 2 + ((i + 1) * w) / n).toFixed(1)} ${y}`).join("");
  return (
    <g>
      <path d={`M${-w / 2} ${-h + 3}${zig(-h + 3, -3)}V-3${[...Array(n)].map((_, i) => `L${(w / 2 - ((i + 0.5) * w) / n).toFixed(1)} 0L${(w / 2 - ((i + 1) * w) / n).toFixed(1)} -3`).join("")}Z`} fill={a} />
      <path d={`M${-w / 2} ${-h + 10}h${w}M${-w / 2} -10h${w}`} stroke="#fff" strokeOpacity={0.4} strokeWidth={1.4} />
      {mark === "sun" && <circle cy={-h * 0.5} r={w * 0.29} fill={b} />}
      {mark === "band" && <path d={`M${-w / 2} ${-h * 0.64}h${w}v${h * 0.26}h${-w}z`} fill={b} />}
      {mark === "wave" && <path d={`M${-w / 2} ${-h * 0.44}c${w * 0.28} ${-h * 0.2} ${w * 0.62} ${h * 0.16} ${w} ${-h * 0.08}V-10h${-w}z`} fill={b} />}
      {mark === "leaf" && <path d={`M0 ${-h * 0.72}c${w * 0.34} ${h * 0.1} ${w * 0.3} ${h * 0.38} 0 ${h * 0.44}c${-w * 0.3} ${-h * 0.06} ${-w * 0.34} ${-h * 0.34} 0 ${-h * 0.44}z`} fill={b} />}
      <Lit w={w} h={h - 6} r={1} y={-3} />
    </g>
  );
};

export const Tin = ({ w = 46, h = 58, a = C.inkM, b = C.white, lid = C.grey }: { w?: number; h?: number; a?: string; b?: string; lid?: string }) => (
  <g>
    <rect x={-w / 2} y={-h} width={w} height={h} rx={5} fill={a} />
    <rect x={-w / 2} y={-h * 0.68} width={w} height={h * 0.36} fill={b} />
    <rect x={-w * 0.27} y={-h * 0.55} width={w * 0.54} height={h * 0.08} rx={2} fill={a} />
    <Lit w={w} h={h} r={5} />
    <rect x={-w / 2 - 2} y={-h - 7} width={w + 4} height={11} rx={4} fill={lid} />
  </g>
);

export const Jar = ({ w = 58, h = 74, lid = C.red, fill = [C.gold, C.red, C.green, C.inkM], level = 0.72 }: { w?: number; h?: number; lid?: string; fill?: string[]; level?: number }) => {
  const r = w / 9;
  const rows = Math.floor((h * level) / (r * 1.75));
  const each = Math.floor((w - 10) / (r * 2));
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={12} fill="#eef3ff" />
      <g>
        {Array.from({ length: rows * each }, (_, i) => {
          const row = Math.floor(i / each);
          return <circle key={i} cx={-((each - 1) * r) + (i % each) * 2 * r + (row % 2 ? r * 0.5 : -r * 0.2)} cy={-r - 4 - row * r * 1.72} r={r * 0.98} fill={fill[(i * 7 + row * 3) % fill.length]} />;
        })}
      </g>
      <path d={`M${-w / 2 + 9} ${-h + 14}v${h - 32}`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.75} />
      <rect x={w / 2 - w * 0.15} y={-h} width={w * 0.15} height={h} rx={8} fill={C.ink} opacity={0.09} />
      <rect x={-w / 2 + 3} y={-h - 11} width={w - 6} height={17} rx={5} fill={lid} />
      <rect x={-w / 2 + 3} y={-h - 2} width={w - 6} height={3} fill={C.ink} opacity={0.18} />
    </g>
  );
};

export const Bottle = ({ w = 26, h = 82, a = C.greenL, cap = C.red, label = C.white, neck = 0.3 }: { w?: number; h?: number; a?: string; cap?: string; label?: string; neck?: number }) => (
  <g>
    <path d={`M${-w * 0.2} ${-h}h${w * 0.4}v${h * neck * 0.6}c0 ${h * 0.09} ${w * 0.3} ${h * 0.08} ${w * 0.3} ${h * 0.2}V-6a6 6 0 0 1 -6 6h${-(w - 12)}a6 6 0 0 1 -6 -6V${-h + h * neck * 0.6 + h * 0.2}c0 ${-h * 0.12} ${w * 0.3} ${-h * 0.11} ${w * 0.3} ${-h * 0.2}z`} fill={a} />
    <rect x={-w / 2} y={-h * 0.46} width={w} height={h * 0.26} fill={label} />
    <rect x={w * 0.26} y={-h * 0.6} width={w * 0.24} height={h * 0.6 - 4} fill={C.ink} opacity={0.13} />
    <rect x={-w * 0.27} y={-h - 8} width={w * 0.54} height={12} rx={3} fill={cap} />
  </g>
);

export const Sack = ({ w = 92, h = 74, a = C.kraftL, grain = C.goldL }: { w?: number; h?: number; a?: string; grain?: string }) => (
  <g>
    <path d={`M${-w * 0.38} ${-h * 0.82}c${w * 0.12} ${-h * 0.3} ${w * 0.64} ${-h * 0.3} ${w * 0.76} 0z`} fill={grain} />
    <path d={`M${-w * 0.42} ${-h * 0.84}c${-w * 0.16} ${h * 0.26} ${-w * 0.1} ${h * 0.7} 0 ${h * 0.84}h${w * 0.84}c${w * 0.1} ${-h * 0.14} ${w * 0.16} ${-h * 0.58} 0 ${-h * 0.84}z`} fill={a} />
    <path d={`M${-w * 0.44} ${-h * 0.88}h${w * 0.88}a5 5 0 0 1 0 ${h * 0.14}h${-w * 0.88}a5 5 0 0 1 0 ${-h * 0.14}z`} fill={C.kraft} />
    <path d={`M${w * 0.24} ${-h * 0.72}c${w * 0.08} ${h * 0.2} ${w * 0.08} ${h * 0.5} 0 ${h * 0.72}h${w * 0.18}c${w * 0.1} ${-h * 0.14} ${w * 0.14} ${-h * 0.5} ${w * 0.04} ${-h * 0.72}z`} fill={C.ink} opacity={0.1} />
  </g>
);

export const Carton = ({ w = 78, h = 54, a = C.kraft, tape = C.kraftL, mark = true }: { w?: number; h?: number; a?: string; tape?: string; mark?: boolean }) => (
  <g>
    <rect x={-w / 2} y={-h} width={w} height={h} rx={3} fill={a} />
    <rect x={-w * 0.09} y={-h} width={w * 0.18} height={h * 0.42} fill={tape} />
    {mark && <path d={`M${w * 0.2} ${-h * 0.2}v${-h * 0.22}m${-w * 0.05} ${w * 0.05}l${w * 0.05} ${-w * 0.05}l${w * 0.05} ${w * 0.05}`} stroke={C.kraftD} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    <Lit w={w} h={h} r={3} />
  </g>
);

/** Soaps or tea: small boxes in a stack. */
export const Boxes = ({ n = 3, w = 52, h = 17, tones = [C.green, C.mint, C.green] }: { n?: number; w?: number; h?: number; tones?: string[] }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${i % 2 ? 2 : -1} ${-i * h})`}>
        <rect x={-w / 2} y={-h} width={w} height={h - 1.5} rx={2.5} fill={tones[i % tones.length]} />
        <rect x={-w * 0.24} y={-h * 0.68} width={w * 0.48} height={h * 0.3} rx={1.5} fill="#fff" opacity={0.8} />
        <rect x={w * 0.34} y={-h} width={w * 0.16} height={h - 1.5} fill={C.ink} opacity={0.13} />
      </g>
    ))}
  </g>
);

export const Loaf = ({ a = C.kraft, b = C.kraftL }: { a?: string; b?: string }) => (
  <g>
    <path d="M-38 0c-7 0-8-5-8-14c-10-6-8-24 6-26h80c14 2 16 20 6 26c0 9-1 14-8 14z" fill={a} />
    <path d="M-20 -40h20c-8 8-8 32 0 40h-20c-8-8-8-32 0-40zM14 -40h18c-8 8-8 32 0 40h-18c-8-8-8-32 0-40z" fill={b} />
  </g>
);
export const Pouch = ({ a = C.inkM, b = C.white }: { a?: string; b?: string }) => (
  <g>
    <path d="M-20 -56c6-4 34-4 40 0c-3 10 3 44 0 54c-6 4-34 4-40 0c-3-10 3-44 0-54z" fill={b} />
    <path d="M-20 -30c12 8 28-8 41 0c1 10 1 22-1 28c-6 4-34 4-40 0c-1-6-1-18 0-28z" fill={a} />
    <circle cx={0} cy={-41} r={6.5} fill={a} />
    <path d="M12 -58c3 10 3 48 0 58c4 0 7-1 8-2c3-10-3-44 0-54c-1-1-4-2-8-2z" fill={C.ink} opacity={0.12} />
  </g>
);
export const MilkCan = () => (
  <g>
    <path d="M-15 -72h30v12c16 6 18 16 18 26v28a6 6 0 0 1-6 6h-54a6 6 0 0 1-6-6v-28c0-10 2-20 18-26z" fill={C.grey} />
    <path d="M14 -60c16 6 19 16 19 26v28a6 6 0 0 1-6 6h-8c4-10 5-40-5-60z" fill={C.ink} opacity={0.14} />
    <rect x={-20} y={-82} width={40} height={12} rx={5} fill={C.greyD} />
    <path d="M-36 -44c-8 4-8 20 0 24" stroke={C.greyD} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M-22 -48v34" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
  </g>
);
export const Pot = ({ a = "#c8693f" }: { a?: string }) => (
  <g>
    <path d="M-28 -42c-12 14-8 42 6 42h44c14 0 18-28 6-42z" fill={a} />
    <rect x={-31} y={-51} width={62} height={12} rx={6} fill="#a9522d" />
    <ellipse cx={0} cy={-49} rx={24} ry={4.5} fill="#fff" />
    <path d="M14 -40c10 12 10 32 2 40h6c14 0 18-28 6-40z" fill={C.ink} opacity={0.12} />
  </g>
);
export const Paneer = () => (
  <g>
    <rect x={-34} y={-12} width={68} height={12} rx={4} fill={C.greenL} />
    <path d="M-26 -12v-28l12-8h38v28l-10 8z" fill="#fff" />
    <path d="M14 -12v-28l10-8v28z" fill={C.ice} />
    <path d="M-26 -40h40l10-8h-38z" fill="#f4f7ff" />
  </g>
);

export const Notebooks = ({ tones = [C.red, C.inkM, C.gold, C.green, C.violet] }: { tones?: string[] }) => (
  <g>
    {tones.map((c, i) => (
      <g key={i} transform={`translate(${(i - (tones.length - 1) / 2) * 15} 0)`}>
        <rect x={-7} y={-66 - (i % 3) * 5} width={14} height={66 + (i % 3) * 5} rx={2} fill={c} />
        <rect x={-4} y={-56} width={8} height={16} rx={1} fill="#fff" opacity={0.85} />
        <rect x={3} y={-66 - (i % 3) * 5} width={4} height={66 + (i % 3) * 5} fill={C.ink} opacity={0.14} />
      </g>
    ))}
  </g>
);
export const PenCup = () => (
  <g>
    <path d="M-13 -30l-6-44M-3 -30v-52M8 -30l5-46M15 -30l12-36" strokeWidth={6} strokeLinecap="round" stroke={C.gold} />
    <path d="M-19 -74l-1.500-7M13 -76l1-7" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    <path d="M-3 -82v-6" stroke={C.red} strokeWidth={6} strokeLinecap="round" />
    <path d="M-22 -44h44l-4 40a4 4 0 0 1-4 4h-28a4 4 0 0 1-4-4z" fill={C.inkM} />
    <path d="M10 -44h12l-4 40a4 4 0 0 1-4 4h-7z" fill={C.ink} opacity={0.2} />
  </g>
);
export const Globe = () => (
  <g>
    <path d="M-16 0h32M0 0v-10" stroke={C.goldD} strokeWidth={6} strokeLinecap="round" />
    <circle cy={-40} r={28} fill={C.inkL} />
    <path d="M-20 -58c10-6 20-2 18 6s-14 4-14 14-8 4-12-2c0-8 3-14 8-18zM8 -44c8-6 18-2 19 6-2 10-8 16-14 18-6-4-2-10-6-14s-3-8 1-10z" fill={C.green} />
    <path d="M12 -66a30 30 0 0 1 0 52" stroke={C.goldD} strokeWidth={4} fill="none" strokeLinecap="round" />
  </g>
);
export const Ruler = () => (
  <g transform="rotate(8)">
    <rect x={-8} y={-88} width={16} height={88} rx={2} fill={C.goldL} />
    <path d={Array.from({ length: 9 }, (_, i) => `M-8 ${-80 + i * 9}h${i % 2 ? 5 : 8}`).join("")} stroke={C.goldD} strokeWidth={1.6} />
  </g>
);

export const PillBottle = ({ a = "#e07b39" }: { a?: string }) => (
  <g>
    <rect x={-19} y={-50} width={38} height={50} rx={6} fill={a} />
    <rect x={-19} y={-38} width={38} height={24} fill="#fff" />
    <path d="M0 -33v14M-7 -26h14" stroke={C.red} strokeWidth={4.5} strokeLinecap="round" />
    <Lit w={38} h={50} r={6} />
    <rect x={-22} y={-63} width={44} height={16} rx={4} fill="#fff" />
    <rect x={-22} y={-51} width={44} height={4} fill={C.ink} opacity={0.12} />
  </g>
);
export const Strip = ({ a = C.grey, b = C.redL }: { a?: string; b?: string }) => (
  <g transform="rotate(-6)">
    <rect x={-20} y={-66} width={40} height={66} rx={5} fill={a} />
    {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={i % 2 ? 9 : -9} cy={-55 + Math.floor(i / 2) * 15} rx={6.5} ry={5} fill={b} />)}
  </g>
);
export const FirstAid = () => (
  <g>
    <path d="M-12 -52v-8h24v8" stroke={C.greyD} strokeWidth={5} fill="none" strokeLinejoin="round" />
    <rect x={-37} y={-52} width={74} height={52} rx={8} fill="#fff" />
    <path d="M0 -40v28M-14 -26h28" stroke={C.red} strokeWidth={9} strokeLinecap="round" />
    <Lit w={74} h={52} r={8} />
  </g>
);

export const PaintCan = ({ a = C.redL }: { a?: string }) => (
  <g>
    <path d="M-26 -50c0-30 52-30 52 0" stroke={C.greyD} strokeWidth={3.500} fill="none" />
    <rect x={-29} y={-52} width={58} height={52} rx={4} fill={C.grey} />
    <path d="M-29 -46h58v10c-5 0-5 12-11 12s-4-8-10-8-4 16-11 16-5-12-11-12-6 6-10 6-5-6-5-10z" fill={a} />
    <Lit w={58} h={52} r={4} />
  </g>
);
export const Hammer = () => (
  <g transform="rotate(14)">
    <rect x={-5} y={-66} width={11} height={66} rx={4} fill={C.kraft} />
    <path d="M-26 -82h40c8 0 14 6 14 14h-10v4h-44z" fill={C.greyD} />
    <rect x={-32} y={-84} width={13} height={22} rx={3} fill={C.ink} />
  </g>
);
export const Pipes = () => (
  <g>
    {[[-22, 86, C.grey], [-6, 98, C.white], [10, 78, C.grey], [25, 90, C.white]].map(([x, h, c]) => (
      <g key={String(x)}>
        <rect x={Number(x) - 7} y={-Number(h)} width={14} height={Number(h)} fill={String(c)} />
        <ellipse cx={Number(x)} cy={-Number(h)} rx={7} ry={3.500} fill={C.greyD} />
        <rect x={Number(x) + 2} y={-Number(h)} width={5} height={Number(h)} fill={C.ink} opacity={0.12} />
      </g>
    ))}
  </g>
);
export const Lamp = () => (
  <g>
    <path d="M-10 -16h20v10c0 4-4 6-10 6s-10-2-10-6z" fill={C.greyD} />
    <path d="M-10 -16c0-14-16-18-16-36a26 26 0 0 1 52 0c0 18-16 22-16 36z" fill={C.goldL} />
    <path d="M-6 -18l-5-26 6 6 5-7 5 7 6-6-5 26" stroke={C.goldD} strokeWidth={2.500} fill="none" strokeLinejoin="round" />
    <path d="M-16 -58c2-8 7-12 13-13" stroke="#fff" strokeWidth={4.500} strokeLinecap="round" fill="none" />
  </g>
);
export const Tape = ({ a = C.gold }: { a?: string }) => (
  <g>
    <circle cy={-23} r={23} fill={a} />
    <circle cy={-23} r={14} fill={C.kraftL} />
    <circle cy={-23} r={10.500} fill={C.ink} opacity={0.28} />
  </g>
);

export const Handset = ({ a = C.ink, b = C.inkL }: { a?: string; b?: string }) => (
  <g>
    <rect x={-20} y={-76} width={40} height={76} rx={8} fill={a} />
    <rect x={-16} y={-71} width={32} height={66} rx={4.500} fill={b} />
    <path d="M-16 -36c10-9 20 5 32-5v31a4.500 4.500 0 0 1-4.500 4.500h-23a4.500 4.500 0 0 1-4.500-4.500z" fill="#fff" opacity={0.45} />
    <rect x={-5} y={-69} width={10} height={3} rx={1.500} fill={a} />
  </g>
);
export const Headphones = () => (
  <g>
    <path d="M-26 -22v-14a26 26 0 0 1 52 0v14" stroke={C.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
    <rect x={-35} y={-34} width={17} height={30} rx={7} fill={C.red} />
    <rect x={18} y={-34} width={17} height={30} rx={7} fill={C.redD} />
  </g>
);
export const Charger = () => (
  <g>
    <path d="M6 -48c0-20 30-18 28 4s-24 14-24 30v14" stroke={C.greyD} strokeWidth={4} fill="none" strokeLinecap="round" />
    <rect x={-22} y={-46} width={30} height={34} rx={6} fill="#fff" />
    <path d="M-14 -46v-10M0 -46v-10" stroke={C.greyD} strokeWidth={4.500} strokeLinecap="round" />
    <rect x={2} y={-46} width={6} height={34} rx={3} fill={C.ink} opacity={0.12} />
  </g>
);

export const Cake = () => (
  <g>
    <path d="M-44 0h88" stroke={C.grey} strokeWidth={6} strokeLinecap="round" />
    <rect x={-34} y={-44} width={68} height={42} rx={6} fill={C.rose} />
    <path d="M-34 -40a6 6 0 0 1 6-6h56a6 6 0 0 1 6 6v8c-6 0-5 9-11 9s-5-7-11-7-5 12-12 12-6-12-12-12-5 7-11 7-5-9-11-9z" fill="#fff" />
    <circle cy={-51} r={6.500} fill={C.red} />
    <circle cx={-19} cy={-50} r={5} fill={C.red} />
    <circle cx={19} cy={-50} r={5} fill={C.red} />
    <rect x={22} y={-24} width={12} height={22} rx={4} fill={C.ink} opacity={0.1} />
  </g>
);
export const Cupcake = ({ a = C.lilac }: { a?: string }) => (
  <g>
    <path d="M-17 -22h34l-5 22h-24z" fill={C.goldD} />
    <path d="M-9 -22l2 22M0 -22v22M9 -22l-2 22" stroke={C.goldL} strokeWidth={2} />
    <path d="M-20 -22c-4-10 4-14 8-14 0-10 24-10 24 0 5 0 12 4 8 14z" fill={a} />
    <circle cy={-46} r={4.500} fill={C.red} />
  </g>
);
export const Croissant = () => (
  <g>
    <path d="M-40 -6c0-24 18-34 40-34s40 10 40 34c-8 4-14-2-18-10-6-6-38-6-44 0-4 8-10 14-18 10z" fill="#d98f3e" />
    <path d="M-22 -34c-4 6-6 12-4 20M0 -40v22M22 -34c4 6 6 12 4 20" stroke="#b86f22" strokeWidth={3} fill="none" strokeLinecap="round" />
  </g>
);

const Leaf = ({ x, y, r }: { x: number; y: number; r: number }) => <path transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0c2-9 12-10 15-7-2 7-9 10-15 7z" fill={C.green} />;
export const Fruit = ({ kind = "apple" }: { kind?: "apple" | "orange" | "mango" | "tomato" }) => {
  const tone = { apple: C.redL, orange: "#f0932b", mango: C.gold, tomato: C.red }[kind];
  return (
    <g>
      <path d={kind === "mango" ? "M-13 -8c-4-16 10-26 20-22 10 5 8 24-2 29-7 3-15 1-18-7z" : "M0 -27c8-5 17 2 16 12-1 9-8 15-16 15s-15-6-16-15c-1-10 8-17 16-12z"} fill={tone} />
      <path d="M-8 -20c-3 2-4 5-4 8" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.7} />
      <Leaf x={0} y={-26} r={-10} />
    </g>
  );
};
export const Crate = ({ w = 108, of = "apple", n = 5 }: { w?: number; of?: "apple" | "orange" | "mango" | "tomato"; n?: number }) => (
  <g>
    {Array.from({ length: n - 1 }, (_, i) => <Put key={`b${i}`} x={-w / 2 + 28 + (i * (w - 56)) / (n - 2)} y={-32}><Fruit kind={of} /></Put>)}
    {Array.from({ length: n }, (_, i) => <Put key={i} x={-w / 2 + 17 + (i * (w - 34)) / (n - 1)} y={-20}><Fruit kind={of} /></Put>)}
    <rect x={-w / 2} y={-34} width={w} height={14} rx={2} fill={C.kraft} />
    <rect x={-w / 2} y={-16} width={w} height={16} rx={2} fill={C.kraft} />
    <path d={`M${-w / 2 + 8} -36v36M${w / 2 - 8} -36v36`} stroke={C.kraftD} strokeWidth={9} />
  </g>
);
export const Cabbage = () => (
  <g>
    <circle cy={-25} r={25} fill={C.greenL} />
    <path d="M-24 -20c6-22 20-30 26-30M24 -20c-6-22-18-30-22-30M0 -49c-4 14-6 34-2 49M-20 -10c8-14 14-22 18-26M20 -10c-8-14-14-22-18-26" stroke={C.mint} strokeWidth={3} fill="none" strokeLinecap="round" />
  </g>
);
export const Bananas = () => (
  <g>
    <path d="M-6 -58c-2 24-16 40-34 44 14 14 44 6 52-42zM2 -58c6 24 0 44-14 56 20 4 38-24 30-56z" fill={C.gold} />
    <path d="M2 -58c6 24 0 44-14 56" stroke={C.goldD} strokeWidth={2.500} fill="none" />
    <path d="M-7 -66h15l2 11h-17z" fill={C.kraftD} />
  </g>
);
export const Carrots = () => (
  <g>
    {[-18, 0, 18].map((x, i) => (
      <g key={x} transform={`translate(${x} 0) rotate(${(i - 1) * 9})`}>
        <path d="M-8 -48c0-7 16-7 16 0 0 18-4 36-8 48-4-12-8-30-8-48z" fill="#ee7f2d" />
        <path d="M0 -52v-22M-3 -52l-9-16M3 -52l9-16" stroke={C.green} strokeWidth={4.500} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

export const Gift = ({ a = C.violet, b = C.goldL }: { a?: string; b?: string }) => (
  <g>
    <rect x={-29} y={-46} width={58} height={46} rx={4} fill={a} />
    <rect x={-7} y={-46} width={14} height={46} fill={b} />
    <Lit w={58} h={46} r={4} />
    <rect x={-33} y={-56} width={66} height={14} rx={4} fill={a} />
    <rect x={-7} y={-56} width={14} height={14} fill={b} />
    <path d="M0 -56c-6-16-24-16-22-6 2 6 14 7 22 6 8 1 20 0 22-6 2-10-16-10-22 6z" fill={b} />
  </g>
);
export const Umbrella = () => (
  <g transform="rotate(-10)">
    <path d="M0 -84v76c0 10 14 10 14 0" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
    <path d="M0 -88c18 0 24 40 16 60h-32c-8-20-2-60 16-60z" fill={C.red} />
    <path d="M0 -88c6 0 8 40 5 60h-10c-3-20-1-60 5-60z" fill={C.redL} />
  </g>
);
export const Ball = () => (
  <g>
    <circle cy={-24} r={24} fill={C.inkM} />
    <path d="M-24 -24c12 10 36 10 48 0M0 -48c-10 12-10 36 0 48" stroke="#fff" strokeWidth={4.500} fill="none" />
  </g>
);
export const Bucket = ({ a = C.greenL }: { a?: string }) => (
  <g>
    <path d="M-28 -48c0-28 56-28 56 0" stroke={C.greyD} strokeWidth={3.500} fill="none" />
    <path d="M-32 -48h64l-8 44a5 5 0 0 1-5 4h-38a5 5 0 0 1-5-4z" fill={a} />
    <path d="M14 -48h18l-8 44a5 5 0 0 1-5 4h-9z" fill={C.ink} opacity={0.13} />
    <rect x={-35} y={-54} width={70} height={10} rx={5} fill={a} />
  </g>
);
export const Eggs = ({ n = 6 }: { n?: number }) => (
  <g>
    {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={(i - (n - 1) / 2) * 16} cy={-18} rx={7.500} ry={10.500} fill={i % 3 ? C.cream : "#f3dcb4"} />)}
    <path d={`M${-n * 8 - 6} -16h${n * 16 + 12}l-5 16h${-(n * 16 + 2)}z`} fill={C.greyD} />
    <path d={Array.from({ length: n - 1 }, (_, i) => `M${(i - (n - 2) / 2) * 16} -15v13`).join("")} stroke={C.ink} strokeOpacity={0.2} strokeWidth={2} />
  </g>
);
/** Sachets in one long strip, hung from the shutter box: shampoo, coffee, chips. */
export const Hanging = ({ n = 5, w = 30, h = 30, tones = [C.red, C.goldL], swing = 0, mark = "dot" }: { n?: number; w?: number; h?: number; tones?: string[]; swing?: number; mark?: "dot" | "band" | "slant" }) => (
  <g transform={`rotate(${swing})`}>
    <path d="M0 -4v8" stroke={C.greyD} strokeWidth={2.500} />
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(0 ${4 + i * (h + 1.500)})`}>
        <rect x={-w / 2} width={w} height={h} rx={2.500} fill={tones[0]} />
        {mark === "dot" && <circle cy={h * 0.52} r={w * 0.25} fill={tones[1]} />}
        {mark === "band" && <rect x={-w / 2} y={h * 0.34} width={w} height={h * 0.38} fill={tones[1]} />}
        {mark === "slant" && <path d={`M${-w / 2} ${h * 0.86}L${w / 2} ${h * 0.3}v${h * 0.32}L${-w / 2 + w * 0.3} ${h}h${-w * 0.3}z`} fill={tones[1]} />}
        <rect x={w * 0.28} width={w * 0.22} height={h} rx={1} fill={C.ink} opacity={0.12} />
        <path d={`M${-w / 2 + 2} 4h${w - 4}`} stroke="#fff" strokeOpacity={0.45} strokeWidth={1.300} />
      </g>
    ))}
  </g>
);
