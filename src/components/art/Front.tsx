import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  Ball, Bananas, Bottle, Boxes, Bucket, C, Cabbage, Cake, Carrots, Carton, Charger, Crate, Croissant, Cupcake, Eggs, FirstAid, Gift, Globe,
  Hammer, Handset, Hanging, Headphones, Jar, Lamp, Loaf, MilkCan, Notebooks, Packet, PaintCan, Paneer, PenCup, PillBottle, Pipes, Pot, Pouch,
  Put, Ruler, Sack, Strip, Tape, Tin, Umbrella,
} from "./goods";
import { Person } from "./people";

/* A shop from across the road. The board above it is a real text box; this is everything under it. */

export type Trade = "kirana" | "stationery" | "medical" | "hardware" | "mobile" | "bakery" | "dairy" | "fruitveg" | "general";

type Stock = {
  /** The awning's two colours. */
  cloth: [string, string];
  /** Goods on the shelves behind, on the counter, and out on the pavement: left half, right half. */
  shelf: [ReactNode[], ReactNode[]];
  counter: [ReactNode[], ReactNode[]];
  road: [ReactNode[], ReactNode[]];
  owner: ReactNode;
};

const OWNER = {
  a: <Person skin="#c98c60" hair="short" top={C.white} wear="kurta" trim={C.ice} tache />,
  b: <Person skin="#a86d45" hair="long" top={C.gold} wear="sari" trim={C.redL} />,
  c: <Person skin="#e9b58c" hair="grey" tone="#8d90a3" top={C.inkL} wear="shirt" trim="#fff" glasses />,
  d: <Person skin="#8a5636" hair="curly" top={C.greenL} wear="tee" trim="#fff" />,
  e: <Person skin="#f0c29c" hair="bun" top={C.lilac} wear="stole" trim={C.violet} glasses />,
};

const STOCK: Record<Trade, Stock> = {
  kirana: {
    cloth: [C.gold, C.white],
    shelf: [
      [<Tin a={C.green} />, <Packet a={C.redL} b={C.cream} mark="band" />, <Bottle a={C.goldL} cap={C.green} />, <Packet a={C.inkM} b={C.goldL} mark="wave" />],
      [<Packet a={C.gold} b={C.green} mark="leaf" />, <Tin a={C.redL} />, <Bottle a={C.greenL} />, <Packet a={C.violet} b={C.lilac} mark="sun" />],
    ],
    counter: [[<Jar w={50} h={62} />, <Eggs n={5} />], [<Loaf />, <Boxes tones={[C.green, C.mint, C.green]} />]],
    road: [[<Sack grain={C.white} />, <Sack a={C.kraftL} grain={C.gold} />], [<Sack grain="#b9683a" />, <Carton w={92} h={64} />]],
    owner: OWNER.a,
  },
  stationery: {
    cloth: [C.inkM, C.white],
    shelf: [
      [<Notebooks />, <Boxes tones={[C.gold, C.cream, C.gold, C.cream]} n={4} />, <Ruler />],
      [<Globe />, <Notebooks tones={[C.green, C.gold, C.redL]} />, <Boxes tones={[C.inkL, C.ice, C.inkL]} />],
    ],
    counter: [[<PenCup />, <Boxes n={2} tones={[C.redL, C.rose]} />], [<Notebooks tones={[C.violet, C.gold, C.red]} />, <PenCup />]],
    road: [[<Carton w={104} h={70} />], [<Globe />, <Carton w={84} h={56} />]],
    owner: OWNER.c,
  },
  medical: {
    cloth: [C.green, C.white],
    shelf: [
      [<PillBottle />, <PillBottle a={C.inkL} />, <Bottle a="#a9632f" cap="#fff" />, <Boxes tones={[C.redL, C.white, C.redL]} w={44} />],
      [<Boxes tones={[C.greenL, C.white, C.greenL, C.white]} n={4} w={44} />, <Bottle a={C.greenL} cap={C.inkM} />, <PillBottle a={C.greenL} />, <PillBottle />],
    ],
    counter: [[<Strip />, <Strip a={C.ice} b={C.greenL} />], [<FirstAid />]],
    road: [[<Carton w={96} h={66} />], [<Carton w={84} h={58} />]],
    owner: OWNER.e,
  },
  hardware: {
    cloth: [C.ink, C.gold],
    shelf: [
      [<PaintCan />, <PaintCan a={C.gold} />, <Tape />],
      [<Lamp />, <PaintCan a={C.greenL} />, <PaintCan a={C.inkL} />],
    ],
    counter: [[<Hammer />, <Tape a={C.redL} />], [<Lamp />, <Tape />]],
    road: [[<Pipes />, <Bucket a={C.inkL} />], [<PaintCan a={C.redL} />, <Pipes />]],
    owner: OWNER.d,
  },
  mobile: {
    cloth: [C.violet, C.lilac],
    shelf: [
      [<Handset />, <Handset a={C.redD} b={C.rose} />, <Handset a={C.greenD} b={C.mint} />, <Boxes tones={[C.white, C.ice, C.white]} w={44} />],
      [<Headphones />, <Handset a={C.violet} b={C.lilac} />, <Handset a={C.ink} b={C.goldL} />],
    ],
    counter: [[<Charger />, <Handset a={C.inkM} b={C.ice} />], [<Headphones />, <Charger />]],
    road: [[<Carton w={92} h={62} />], [<Boxes n={3} w={84} h={24} tones={[C.white, C.ice, C.white]} />]],
    owner: OWNER.d,
  },
  bakery: {
    cloth: [C.redL, C.cream],
    shelf: [
      [<Loaf />, <Croissant />, <Cupcake />],
      [<Cupcake a={C.rose} />, <Loaf />, <Croissant />],
    ],
    counter: [[<Cake />, <Cupcake />], [<Croissant />, <Cake />]],
    road: [[<Sack a={C.white} grain={C.cream} />], [<Crate of="apple" n={5} />]],
    owner: OWNER.b,
  },
  dairy: {
    cloth: [C.inkL, C.white],
    shelf: [
      [<Pouch />, <Pouch a={C.green} />, <Pouch a={C.gold} />, <Paneer />],
      [<Pot />, <Pouch a={C.redL} />, <Pouch />, <Pouch a={C.green} />],
    ],
    counter: [[<Paneer />, <Pot />], [<MilkCan />, <Pouch a={C.gold} />]],
    road: [[<MilkCan />, <MilkCan />], [<Boxes n={2} w={96} h={34} tones={[C.inkM, C.inkL]} />, <MilkCan />]],
    owner: OWNER.a,
  },
  fruitveg: {
    cloth: [C.green, C.goldL],
    shelf: [
      [<Crate of="orange" w={120} />, <Bananas />],
      [<Bananas />, <Crate of="apple" w={120} />],
    ],
    counter: [[<Crate of="mango" w={112} />, <Cabbage />], [<Carrots />, <Cabbage />]],
    road: [[<Crate of="tomato" w={128} n={6} />, <Cabbage />], [<Crate of="orange" w={118} />, <Carrots />]],
    owner: OWNER.b,
  },
  general: {
    cloth: [C.redD, C.goldL],
    shelf: [
      [<Gift />, <Tin a={C.violet} />, <Ball />, <Boxes />],
      [<Lamp />, <Bucket a={C.redL} />, <Gift a={C.green} />],
    ],
    counter: [[<Gift a={C.redL} b={C.cream} />, <PenCup />], [<Ball />, <Tin a={C.gold} />]],
    road: [[<Bucket />, <Umbrella />], [<Bucket a={C.inkL} />, <Ball />]],
    owner: OWNER.e,
  },
};

/** Things side by side between two points on a shelf. */
const Row = ({ from, to, y, s, still, things, late }: { from: number; to: number; y: number; s: number; still: boolean; things: ReactNode[]; late: number }) => (
  <>
    {things.map((thing, i) => (
      <motion.g
        key={i}
        initial={still ? false : { opacity: 0, y: -26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 460, damping: 26, delay: late + i * 0.045, opacity: { duration: 0.12, delay: late + i * 0.045 } }}
      >
        <Put x={from + ((i + 0.5) * (to - from)) / things.length} y={y} s={s}>
          {thing}
        </Put>
      </motion.g>
    ))}
  </>
);

const N = 13;
const CLOTH_W = 924 / N;

export function Front({ trade, still }: { trade: Trade; still: boolean }) {
  const k = STOCK[trade];
  return (
    <svg viewBox="0 0 1000 760" aria-hidden="true" className="front-art">
      {/* The building, cut off by the edges of the picture. */}
      <path d="M0 640V34A34 34 0 0 1 34 0h932a34 34 0 0 1 34 34v606z" fill="#f6d9b4" />
      <path d="M0 640V34A34 34 0 0 1 34 0h932a34 34 0 0 1 34 34v8H0z" fill="#e9c08d" />
      <path d="M0 640h1000v86a34 34 0 0 1-34 34H34a34 34 0 0 1-34-34z" fill="#c9d2ea" />
      <path d="M0 640h1000v12H0z" fill="#b3bedd" />

      {/* Inside */}
      <rect x={62} y={250} width={876} height={390} fill="#dbe4fa" />
      <path d="M62 250h876v46H62z" fill={C.ink} opacity={0.14} />
      {[62, 612].map((x) => (
        <g key={x}>
          <rect x={x} y={414} width={326} height={11} fill={C.inkM} />
          <path d={`M${x} 425h326v9h-326z`} fill={C.ink} opacity={0.1} />
        </g>
      ))}
      <rect x={378} y={250} width={10} height={300} fill={C.inkM} />
      <rect x={612} y={250} width={10} height={300} fill={C.inkM} />
      <Put x={500} y={540} s={1.02}>
        {k.owner}
      </Put>

      <g key={trade}>
        <Row from={70} to={380} y={414} s={1.24} still={still} things={k.shelf[0]} late={0.02} />
        <Row from={620} to={930} y={414} s={1.24} still={still} things={k.shelf[1]} late={0.08} />

        {/* The counter */}
        <path d="M62 536h876v104H62z" fill={C.red} />
        <path d="M62 552h876v10H62z" fill={C.ink} opacity={0.2} />
        <path d="M44 532h912a8 8 0 0 1 0 20H44a8 8 0 0 1 0-20z" fill="#fff" />
        <Row from={84} to={384} y={533} s={1.2} still={still} things={k.counter[0]} late={0.16} />
        <Row from={634} to={918} y={533} s={1.2} still={still} things={k.counter[1]} late={0.22} />
        <Put x={576} y={533} s={0.94}>
          <rect x={-19} y={-4} width={38} height={5} rx={2} fill={C.greyD} />
          <g transform="rotate(-5)">
            <rect x={-21} y={-78} width={42} height={76} rx={8} fill={C.ink} />
            <rect x={-17} y={-73} width={34} height={66} rx={4.5} fill="#fff" />
            <path d="M-17 -68.500a4.500 4.500 0 0 1 4.500-4.500h25a4.500 4.500 0 0 1 4.500 4.500v12.500h-34z" fill={C.red} />
            <rect x={-2} y={-51} width={15} height={7} rx={3.500} fill={C.ink} />
            <rect x={-13} y={-39} width={21} height={17} rx={3.500} fill={C.ice} />
            <circle cx={10} cy={-14} r={4.200} fill={C.red} />
          </g>
        </Put>

        <Row from={34} to={336} y={694} s={1.5} still={still} things={k.road[0]} late={0.26} />
        <Row from={672} to={966} y={694} s={1.5} still={still} things={k.road[1]} late={0.32} />
      </g>

      {/* The awning, and what hangs from it */}
      {trade === "kirana" || trade === "general" ? (
        <>
          <Put x={412} y={278} s={0.9}><Hanging n={4} tones={[C.inkM, C.goldL]} /></Put>
          <Put x={588} y={278} s={0.9}><Hanging n={3} tones={[C.green, C.goldL]} mark="band" /></Put>
        </>
      ) : null}
      {Array.from({ length: N }, (_, i) => (
        <path
          key={i}
          d={`M${38 + i * CLOTH_W} 196h${CLOTH_W}v66a${CLOTH_W / 2} ${CLOTH_W / 2.6} 0 0 1 ${-CLOTH_W} 0z`}
          fill={k.cloth[i % 2]}
          style={{ transition: "fill .4s cubic-bezier(.16,1,.3,1)" }}
        />
      ))}
      <path d="M38 196h924v13H38z" fill={C.ink} opacity={0.16} />
      <rect x={30} y={184} width={940} height={14} rx={7} fill={C.ink} />
    </svg>
  );
}
