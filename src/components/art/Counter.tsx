import { motion, useMotionTemplate, useTransform, type MotionValue } from "motion/react";
import { Asha, Boy, Mehta, Noor, Sharma, Stockist, Student, Verma } from "./people";
import { Boxes, Bottle, C, Hanging, Jar, Packet, Put, Tin } from "./goods";

/* The view from behind the counter. `t` is the hour of the day, 6.5 to 22.5; everything that changes follows it. */

const H = [6.5, 7, 7.8, 10.5, 13, 17, 18.6, 19.5, 22];
const SKY = ["#8794cc", "#93b1e6", "#a4c8f5", "#97c7f8", "#8fc2f8", "#97bdf0", "#5f68ae", "#2f3e85", "#111b49"];
const MID = ["#e6b9bd", "#f8d6c6", "#dbe8fb", "#cbe3fc", "#cfe5fc", "#fbe6cd", "#d98d9c", "#7a5791", "#1f2d69"];
const LOW = ["#f6ab84", "#ffc89c", "#fdeedd", "#eef6ff", "#f3f9ff", "#ffcf8f", "#fb9f52", "#d4757c", "#34488f"];
/** What the light does to the street: rose at dawn, gold before dusk, ink at night. */
const TINT = ["#d98a78", "#eda07c", "#ffffff", "#ffffff", "#ffffff", "#f7b45f", "#c9604f", "#2b2c70", "#121c50"];
const DEEP = [0.34, 0.2, 0, 0, 0, 0.13, 0.32, 0.56, 0.72];
const WINDOWS = [0.6, 0.2, 0, 0, 0, 0, 0.7, 1, 0.75];
const BULB = [0.5, 0, 0, 0, 0, 0, 0.6, 1, 1];

const at = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

export type Crowd = 0 | 1 | 2 | 3 | 4 | 5;
const WHO: { x: number; s?: number; in: Crowd[]; El: () => React.ReactNode }[] = [
  { x: 330, in: [0], El: Mehta },
  { x: 500, in: [1], El: Student },
  { x: 510, in: [2], El: Stockist },
  { x: 440, in: [3], El: Verma },
  { x: 250, s: 0.94, in: [4], El: Noor },
  { x: 372, s: 0.98, in: [4], El: Sharma },
  { x: 604, s: 0.95, in: [4], El: Asha },
  { x: 490, in: [4], El: Boy },
  { x: 728, s: 0.92, in: [4], El: Mehta },
];

/** What they say across the counter: where the bubble sits, how wide it is, and where its tail points. */
const SAID: Partial<Record<Crowd, { x: number; y: number; w: number; tail: number; text: string }[]>> = {
  0: [{ x: 382, y: 378, w: 250, tail: 26, text: "Bhaiya, doodh aaya?" }],
  1: [{ x: 312, y: 338, w: 268, tail: 190, text: "Payment ho gaya, bhai!" }],
  2: [{ x: 566, y: 372, w: 240, tail: 26, text: "Maal aa gaya. ₹1,450." }],
  3: [{ x: 500, y: 372, w: 296, tail: 26, text: "Kal 2 kilo paneer rakhna." }],
  4: [
    { x: 150, y: 330, w: 224, tail: 188, text: "Khate mein likh do!" },
    { x: 560, y: 322, w: 212, tail: 60, text: "Lo, 500 ka note." },
  ],
};

export function Outside({ t, crowd, still }: { t: MotionValue<number>; crowd: Crowd; still: boolean }) {
  const top = useTransform(t, H, SKY);
  const mid = useTransform(t, H, MID);
  const low = useTransform(t, H, LOW);
  const sky = useMotionTemplate`linear-gradient(${top} 6%, ${mid} 48%, ${low} 82%)`;
  const tint = useTransform(t, H, TINT);
  const deep = useTransform(t, H, DEEP);
  const lit = useTransform(t, H, WINDOWS);
  const bulb = useTransform(t, H, BULB);
  const stars = useTransform(t, [19, 20.5], [0, 1]);
  const day = (v: number) => at(v, 6, 19);
  const sunX = useTransform(t, (v) => 288 + day(v) * 432);
  const sunY = useTransform(t, (v) => 508 - Math.sin(Math.PI * day(v)) ** 0.6 * 396);
  const moonX = useTransform(t, (v) => 210 + at(v, 18.8, 23.5) * 330);
  const moonY = useTransform(t, (v) => 480 - Math.sin(at(v, 18.8, 23.5) * 2.1) * 330);
  const auto = useTransform(t, [6.5, 7, 9, 10.5, 13, 16.2, 17, 19.5, 22], [-160, 610, 1180, 1180, -160, -160, 170, 1180, 1180]);
  const rider = useTransform(t, [6.5, 9.4, 10.5, 12, 18.4, 19.5, 21, 22], [-160, -160, 686, 1160, -160, 130, 1160, 1160]);
  const shutter = useTransform(t, [6.5, 7, 21.2, 22, 22.5], [560, 0, 0, 236, 560]);
  return (
    <div className="outside">
      <motion.div className="sky" style={{ background: sky }} />
      <svg viewBox="0 0 1000 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="sun-glow">
            <stop offset="0.2" stopColor="#ffd978" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffd978" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bulb-glow">
            <stop offset="0" stopColor="#ffdf96" stopOpacity="0.85" />
            <stop offset="0.45" stopColor="#ffcf6e" stopOpacity="0.26" />
            <stop offset="1" stopColor="#ffcf6e" stopOpacity="0" />
          </radialGradient>
        </defs>

        <motion.g style={{ opacity: stars }} fill="#fff">
          {[[120, 120, 2.2], [210, 70, 1.6], [300, 170, 1.8], [380, 90, 2.4], [470, 150, 1.5], [560, 70, 2], [640, 130, 1.7], [735, 86, 2.3], [250, 235, 1.5], [585, 215, 1.6], [815, 165, 1.8], [430, 240, 1.6]].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </motion.g>
        <motion.g style={{ x: sunX, y: sunY }}>
          <circle r={150} fill="url(#sun-glow)" />
          <circle r={46} fill="#f9b934" />
          <circle r={37} fill="#fdd163" />
        </motion.g>
        <motion.g style={{ x: moonX, y: moonY }}>
          <circle r={30} fill="#f4f1de" />
          <circle cx={-9} cy={-6} r={6} fill="#ddd9c4" />
          <circle cx={9} cy={9} r={4} fill="#ddd9c4" />
        </motion.g>

        {/* Far away */}
        <g fill="#c5d3ef">
          <path d="M0 720V392h52v-34h38v60h30v-92h72v64h30v-26h58v88h40v-128h66v74h34v-38h60v96h26v-66h70v-54h54v90h42v-48h64v84h34v-118h72v66h46v-40h62v360z" />
          <path d="M232 300h26v24h-26zM410 262h22v22h-22zM842 262h26v24h-26z" />
        </g>

        {/* Across the road */}
        <Block x={-14} y={226} w={214} h={382} tone="#eebba7" edge="#d99c87" cols={3} rows={4} lit={lit} on={[0, 4, 5, 9]} />
        <Block x={200} y={356} w={186} h={252} tone="#f6e1b4" edge="#dfc48b" cols={2} rows={2} lit={lit} on={[1, 2]} tank />
        <Block x={712} y={232} w={164} h={376} tone="#b7c8f0" edge="#97abdc" cols={2} rows={4} lit={lit} on={[1, 2, 5]} />
        <g transform="translate(-8 0)">
          <path d="M508 608c4-60 0-86-4-120h22c-4 34-6 62-2 120z" fill="#8a6447" />
          <path d="M516 372c44-6 70 20 62 50 26 24 6 66-28 62-18 22-60 20-72 0-36 4-54-38-26-62-8-32 22-56 64-50z" fill="#4fa58a" />
          <path d="M516 372c-24-2-46 6-56 22 22-8 44 0 50 20 22-10 46 4 44 28 18-4 26-18 24-32 0-24-26-42-62-38z" fill="#6fc0a4" />
        </g>
        <path d="M0 208c300 36 700 20 1000-26M0 228c330 30 690 18 1000-24" stroke={C.ink} strokeOpacity={0.24} strokeWidth={2.4} fill="none" />
        <rect y={596} width={1000} height={22} fill="#e3e8f4" />
        <rect y={616} width={1000} height={104} fill="#c2cce3" />
        <path d="M30 664h80M190 664h80M350 664h80M510 664h80M670 664h80M830 664h80" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
        <motion.g style={{ x: auto }}>
          <g transform="translate(0 650)">
            <Auto />
          </g>
        </motion.g>
        <motion.g style={{ x: rider }}>
          <g transform="translate(0 668)">
            <Rider />
          </g>
        </motion.g>

        <motion.rect width={1000} height={720} style={{ opacity: deep, fill: tint }} />
        <path d="M642 610V398c0-16 -26-16 -26 0" stroke="#7f8cb8" strokeWidth={6} fill="none" />
        <motion.g style={{ opacity: lit }}>
          <circle cx={616} cy={408} r={70} fill="url(#bulb-glow)" />
          <ellipse cx={616} cy={404} rx={13} ry={7} fill="#fff2c9" />
        </motion.g>

        {/* The shutter, inside its box, with the shop's sign painted on it */}
        <motion.g style={{ y: shutter }}>
          <rect y={-560} width={1000} height={606} fill="#8f9cc4" />
          <rect x={268} y={-232} width={464} height={196} rx={20} fill="#b3202a" />
          <rect x={279} y={-221} width={442} height={174} rx={12} fill="none" stroke="#f3c55c" strokeWidth={3} />
          <text className="shutter-name" x={500} y={-86} textAnchor="middle">
            गल्ला
          </text>
          <rect y={34} width={1000} height={16} fill="#5f6fa6" />
          <rect x={455} y={36} width={90} height={9} rx={4.5} fill="#33448a" />
        </motion.g>

        {/* Who is at the counter */}
        {WHO.map(({ x, s = 1, in: when, El }, i) => {
          const here = when.includes(crowd);
          return (
            <motion.g
              key={i}
              initial={false}
              animate={{ y: here ? 0 : 330, opacity: here ? 1 : 0 }}
              transition={still ? { duration: 0 } : here ? { type: "spring", stiffness: 210, damping: 24, delay: 0.12 + (i % 5) * 0.06 } : { duration: 0.28, ease: [0.5, 0, 0.8, 0.4] }}
            >
              <g transform={`translate(${x} 712) scale(${1.24 * s})`}>
                <El />
              </g>
            </motion.g>
          );
        })}

        {/* The shop's own frame */}
        <rect width={1000} height={48} fill="#33448a" />
        <rect y={42} width={1000} height={8} fill="#22316f" />
        <g>
          {[[34, 6, [C.red, C.goldL], 1], [74, 4, [C.greenL, C.cream], -1], [114, 7, [C.inkM, C.goldL], 0], [154, 5, [C.gold, C.red], 1], [194, 3, [C.violet, C.lilac], -1]].map(([x, n, tones, swing]) => (
            <Put key={String(x)} x={Number(x)} y={50}>
              <Hanging n={Number(n)} w={33} h={30} tones={tones as string[]} swing={Number(swing)} mark={(["dot", "band", "slant"] as const)[Number(x) % 3]} />
            </Put>
          ))}
          {[[702, 3, [C.redL, C.cream], -1], [742, 5, [C.green, C.goldL], 1], [782, 4, [C.goldL, C.red], 0], [822, 6, [C.inkL, "#fff"], 1]].map(([x, n, tones, swing]) => (
            <Put key={String(x)} x={Number(x)} y={50}>
              <Hanging n={Number(n)} w={33} h={30} tones={tones as string[]} swing={Number(swing)} mark={(["dot", "band", "slant"] as const)[Number(x) % 3]} />
            </Put>
          ))}
        </g>
        <g>
          <rect x={862} y={48} width={138} height={672} fill="#cfd9f1" />
          <rect x={862} y={48} width={12} height={672} fill="#4059a8" />
          {[232, 392, 552].map((y) => <rect key={y} x={870} y={y} width={130} height={11} fill="#4059a8" />)}
          <Put x={906} y={232}><Tin w={48} h={66} a={C.red} b={C.cream} lid={C.goldL} /></Put>
          <Put x={962} y={232}><Tin w={48} h={52} a={C.green} b="#fff" /></Put>
          <Put x={904} y={392}><Bottle w={30} h={92} a={C.gold} cap={C.ink} /></Put>
          <Put x={940} y={392}><Bottle w={30} h={92} a={C.redL} cap="#fff" /></Put>
          <Put x={978} y={392}><Bottle w={30} h={78} a={C.greenL} cap={C.ink} /></Put>
          <Put x={912} y={552}><Boxes n={4} w={58} h={21} tones={[C.violet, C.lilac, C.violet, C.lilac]} /></Put>
          <Put x={972} y={552}><Packet w={46} h={74} a={C.inkM} b={C.goldL} mark="wave" /></Put>
          <Put x={904} y={716}><Packet w={54} h={92} a={C.redL} b={C.cream} mark="band" /></Put>
          <Put x={962} y={716}><Packet w={54} h={92} a={C.gold} b={C.green} mark="leaf" /></Put>
        </g>
        <path d="M286 48v52" stroke="#22316f" strokeWidth={4} />
        <motion.circle cx={286} cy={132} r={360} fill="url(#bulb-glow)" style={{ opacity: bulb }} />
        <rect x={276} y={96} width={20} height={17} rx={4} fill="#5f6fa6" />
        <circle cx={286} cy={130} r={21} fill="#eef2fb" />
        <motion.circle cx={286} cy={130} r={21} fill="#ffe7a6" style={{ opacity: bulb }} />

        {(SAID[crowd] ?? []).map((b, i) => (
          <motion.g
            key={`${crowd}-${i}`}
            initial={still ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 340, damping: 24, delay: 0.5 + i * 0.28 }}
            style={{ transformBox: "fill-box", originX: `${(b.tail / b.w) * 100}%`, originY: "100%" }}
          >
            <g transform={`translate(${b.x} ${b.y})`}>
              <path d={`M20 0h${b.w - 40}a20 20 0 0 1 20 20v16a20 20 0 0 1-20 20H${b.tail + 18}l-14 18-4-18H20a20 20 0 0 1-20-20V20A20 20 0 0 1 20 0z`} fill="#fff" />
              <text x={b.w / 2} y={36} textAnchor="middle" className="said">
                {b.text}
              </text>
            </g>
          </motion.g>
        ))}

        {/* On the counter */}
        <Put x={120} y={712}><Scale /></Put>
        <Put x={232} y={712}><Jar w={66} h={82} /></Put>
        <Put x={742} y={712}><Chai /></Put>
        <Put x={820} y={712}><OnePhone /></Put>
      </svg>
    </div>
  );
}

function Block({ x, y, w, h, tone, edge, cols, rows, lit, on, tank }: { x: number; y: number; w: number; h: number; tone: string; edge: string; cols: number; rows: number; lit: MotionValue<number>; on: number[]; tank?: boolean }) {
  const gapX = w / cols;
  const gapY = (h - 74) / rows;
  const ww = Math.min(46, gapX * 0.52);
  const wh = Math.min(54, gapY * 0.58);
  const spots = Array.from({ length: cols * rows }, (_, i) => ({ i, wx: x + gapX * ((i % cols) + 0.5) - ww / 2, wy: y + 26 + gapY * Math.floor(i / cols) }));
  return (
    <g>
      {tank && <path d={`M${x + w * 0.56} ${y - 6}h52v-34h-52zM${x + w * 0.56 + 6} ${y}v-8M${x + w * 0.56 + 46} ${y}v-8`} fill="#4b5f9e" stroke="#4b5f9e" strokeWidth={5} />}
      <rect x={x} y={y} width={w} height={h} fill={tone} />
      <rect x={x - 5} y={y - 6} width={w + 10} height={14} rx={2} fill={edge} />
      <rect x={x + w * 0.8} y={y + 8} width={w * 0.2} height={h - 8} fill={edge} opacity={0.34} />
      {spots.map(({ i, wx, wy }) => (
        <g key={i}>
          <rect x={wx} y={wy} width={ww} height={wh} rx={3} fill="#fff" />
          <rect x={wx + 4} y={wy + 4} width={ww - 8} height={wh - 8} rx={2} fill="#7f98d4" />
          <path d={`M${wx + ww / 2} ${wy + 4}v${wh - 8}`} stroke="#fff" strokeWidth={3} />
          {on.includes(i) && <motion.rect x={wx + 4} y={wy + 4} width={ww - 8} height={wh - 8} rx={2} fill="#ffd36b" style={{ opacity: lit }} />}
          <rect x={wx - 5} y={wy + wh} width={ww + 10} height={6} rx={2} fill={edge} />
        </g>
      ))}
      <path d={`M${x + w * 0.12} ${y + h}v-44h${w * 0.5}v44z`} fill="#5b6ea9" />
      <path d={`M${x + w * 0.07} ${y + h - 42}h${w * 0.6}l7 14h${-w * 0.6 - 14}z`} fill={edge} />
    </g>
  );
}

const Auto = () => (
  <g>
    <path d="M-88 -26c0-22 2-40 6-56h150l18 40c4 12 0 22-12 22h-158z" fill="#26325f" />
    <path d="M-84 -78c0-36 14-54 44-54h52c30 0 46 24 56 54z" fill={C.gold} />
    <path d="M-62 -80v-18c0-14 8-20 20-20h22v38zM-8 -80v-38h20c16 0 26 18 34 38z" fill="#e6effd" />
    <path d="M-86 -62h152" stroke={C.gold} strokeWidth={5} />
    <circle cx={-48} cy={-16} r={18} fill="#1a2144" />
    <circle cx={-48} cy={-16} r={7} fill={C.grey} />
    <circle cx={54} cy={-16} r={18} fill="#1a2144" />
    <circle cx={54} cy={-16} r={7} fill={C.grey} />
    <circle cx={82} cy={-44} r={6} fill="#fff2c9" />
  </g>
);

/** Ten-minute delivery, going past. */
const Rider = () => (
  <g>
    <rect x={-66} y={-112} width={48} height={44} rx={5} fill="#fff" />
    <rect x={-66} y={-98} width={48} height={12} fill={C.redL} />
    <path d="M-60 -58h52l20 24h26l-8-52" stroke="#5b6ea9" strokeWidth={11} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M-14 -62c-4-30 2-46 14-50 12 2 16 12 18 26l14 8" stroke={C.green} strokeWidth={19} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M-8 -56l22 6 4 26" stroke="#26325f" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx={4} cy={-134} r={17} fill={C.ink} />
    <path d="M8 -140h14v9h-14z" fill="#cfe0fb" />
    <circle cx={-44} cy={-14} r={15} fill="#1a2144" />
    <circle cx={-44} cy={-14} r={6} fill={C.grey} />
    <circle cx={42} cy={-14} r={15} fill="#1a2144" />
    <circle cx={42} cy={-14} r={6} fill={C.grey} />
  </g>
);

const Scale = () => (
  <g>
    <rect x={-66} y={-46} width={132} height={11} rx={5} fill="#dfe5f3" />
    <path d="M-40 -36h80v8h-80z" fill={C.greyD} />
    <path d="M-60 -28h120l8 28h-136z" fill="#fff" />
    <path d="M24 -28h36l8 28h-40z" fill={C.ink} opacity={0.1} />
    <rect x={-46} y={-22} width={58} height={16} rx={3} fill="#24302b" />
    <text x={-17} y={-9.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#8ff0b5" style={{ fontVariantNumeric: "tabular-nums" }}>0.500</text>
    <circle cx={26} cy={-14} r={4} fill={C.red} />
    <circle cx={40} cy={-14} r={4} fill={C.green} />
  </g>
);

const Chai = () => (
  <g>
    <path d="M-15 -44h30l-5 40a4 4 0 0 1-4 4h-12a4 4 0 0 1-4-4z" fill="#eaf1ff" opacity={0.9} />
    <path d="M-13 -32h26l-3.5 27a4 4 0 0 1-4 3h-11a4 4 0 0 1-4-3z" fill="#c07a3c" />
    <path d="M-13 -32h26l-.6 5h-24.800z" fill="#dba463" />
    <path className="steam" d="M-5 -52c-5-8 5-12 0-20M6 -52c-5-8 5-12 0-20" stroke="#fff" strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" fill="none" />
  </g>
);

const OnePhone = () => (
  <g>
    <path d="M-34 0h68l-10-14h-48z" fill="#5f6fa6" />
    <g transform="rotate(-4)">
      <rect x={-38} y={-150} width={76} height={142} rx={13} fill="#1a2144" />
      <rect x={-32} y={-144} width={64} height={130} rx={8} fill="#fff" />
      <path d="M-32 -136a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v24h-64z" fill={C.red} />
      <path d="M-24 -130h22M-24 -120h34" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <rect x={-6} y={-102} width={32} height={12} rx={6} fill={C.ink} />
      <rect x={-26} y={-84} width={52} height={36} rx={6} fill="#eceef5" />
      <path d="M-19 -74h22M-19 -58h16M14 -74h6M14 -58h6" stroke={C.inkM} strokeWidth={4} strokeLinecap="round" />
      <rect x={-26} y={-42} width={30} height={12} rx={6} fill={C.ink} />
      <circle cx={18} cy={-26} r={8} fill={C.red} />
      <rect x={-26} y={-31} width={34} height={10} rx={5} fill="#eceef5" />
    </g>
  </g>
);
