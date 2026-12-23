import type { ReactNode } from "react";
import { C } from "./goods";

/* Customers, as the shopkeeper sees them. Each stands on the counter line at (0, 0), about 210 tall. */

type Hair = "short" | "bun" | "long" | "grey" | "cap" | "curly" | "scarf";
type Look = {
  skin: string;
  hair: Hair;
  tone?: string;
  top: string;
  wear?: "shirt" | "kurta" | "sari" | "tee" | "stole";
  trim?: string;
  glasses?: boolean;
  tache?: boolean;
  mood?: "smile" | "flat" | "talk";
  flip?: boolean;
  children?: ReactNode;
};

const Back = ({ hair, tone }: { hair: Hair; tone: string }) =>
  hair === "bun" ? (
    <circle cy={-213} r={17} fill={tone} />
  ) : hair === "long" ? (
    <path d="M-42 -166c-6-62 90-62 84 0 0 30 6 52 10 70-22 10-82 10-104 0 6-18 10-40 10-70z" fill={tone} />
  ) : hair === "scarf" ? (
    <path d="M-44 -162c-6-66 94-66 88 0 2 34 14 58 24 78-30 12-106 12-136 0 10-20 22-44 24-78z" fill={tone} />
  ) : null;

const Front = ({ hair, tone }: { hair: Hair; tone: string }) => {
  switch (hair) {
    case "short":
      return <path d="M-39 -158c-8-34 2-58 32-60 34-8 54 18 46 60-3-14-6-24-12-30-14 6-34 6-46 0-10 6-16 16-20 30z" fill={tone} />;
    case "grey":
      return <path d="M-39 -154c-8-32 2-56 38-58 38-0 48 28 40 58-4-6-5-16-8-26-16-14-44-14-62 0-3 10-4 20-8 26z" fill={tone} />;
    case "curly":
      return (
        <g fill={tone}>
          {[[-34, -176, 15], [-22, -198, 17], [0, -207, 19], [22, -198, 17], [35, -176, 15], [-10, -192, 15], [12, -192, 15]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}
        </g>
      );
    case "bun":
    case "long":
      return <path d="M-40 -150c-6-40 6-60 40-62 34 2 46 22 40 62-4-16-14-32-40-40-26 8-36 24-40 40z" fill={tone} />;
    case "scarf":
      return <path d="M-40 -140c-8-48 6-74 40-76 34 2 48 28 40 76-4-26-14-44-40-50-26 6-36 24-40 50z" fill={tone} />;
    case "cap":
      return (
        <g>
          <path d="M-39 -176c-2-26 12-40 39-40s41 14 39 40z" fill={tone} />
          <path d="M-42 -178h72c14 0 24 4 28 10-30 2-70 2-100 0z" fill={C.ink} opacity={0.9} />
        </g>
      );
  }
};

export function Person({ skin, hair, tone = "#2a2333", top, wear = "shirt", trim = "#fff", glasses, tache, mood = "smile", flip, children }: Look) {
  const shade = "#1e2f6b";
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      <Back hair={hair} tone={tone} />
      {/* Shoulders run below the counter, so nobody floats when they lean. */}
      <path d="M-94 40c0-86 6-120 66-136h56c60 16 66 50 66 136z" fill={top} />
      <path d="M34 -94c50 16 60 50 60 134h-34c4-50 0-100-26-134z" fill={shade} opacity={0.12} />
      <path d="M-15 -130h30v32c0 12-30 12-30 0z" fill={skin} />
      <path d="M-15 -122c8 10 22 10 30 0v8c-8 10-22 10-30 0z" fill={shade} opacity={0.16} />
      {wear === "shirt" && (
        <>
          <path d="M-20 -98l20 22 20-22 10 5-20 32-10-12-10 12-20-32z" fill={trim} />
          <path d="M0 -62v102" stroke={shade} strokeOpacity={0.22} strokeWidth={2.5} />
          <path d="M0 -40v1M0 -16v1M0 8v1" stroke={trim} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      {wear === "kurta" && (
        <>
          <path d="M-18 -97c4 14 32 14 36 0l6 3c-4 22-44 22-48 0z" fill={trim} />
          <path d="M-7 -80h14v58h-14z" fill={shade} opacity={0.12} />
          <path d="M0 -66v1M0 -50v1M0 -34v1" stroke={trim} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      {wear === "tee" && <path d="M-20 -98c6 18 34 18 40 0l6 2c-6 26-46 26-52 0z" fill={trim} />}
      {wear === "sari" && (
        <>
          <path d="M-18 -97c4 14 32 14 36 0l4 2c-4 20-40 20-44 0z" fill={trim} />
          <path d="M-30 -96c-20 6-34 14-44 26 40 20 96 60 140 110h28c0-12 0-20-1-28-40-40-80-80-123-108z" fill={trim} />
          <path d="M-36 -93c44 26 88 66 129 110" stroke={C.goldL} strokeWidth={4} fill="none" />
        </>
      )}
      {wear === "stole" && (
        <>
          <path d="M-18 -97c4 14 32 14 36 0l6 3c-4 22-44 22-48 0z" fill={shade} opacity={0.14} />
          <path d="M-30 -98c-12 4-18 10-18 24v114h26c0-50-4-92 6-112zM30 -98c12 4 18 10 18 24v114h-26c0-50 4-92-6-112z" fill={trim} />
        </>
      )}
      <ellipse cx={-38} cy={-160} rx={7} ry={10} fill={skin} />
      <ellipse cx={38} cy={-160} rx={7} ry={10} fill={skin} />
      <path d="M-37 -168c0-28 14-42 37-42s37 14 37 42c0 32-16 54-37 54s-37-22-37-54z" fill={skin} />
      <path d="M14 -207c16 6 23 19 23 39 0 32-16 54-37 54 22-14 30-52 14-93z" fill={shade} opacity={0.08} />
      <Front hair={hair} tone={tone} />
      <circle cx={-13} cy={-160} r={3.4} fill="#2a2333" />
      <circle cx={13} cy={-160} r={3.4} fill="#2a2333" />
      {glasses && <path d="M-24 -160a11 10 0 1 0 22 0a11 10 0 1 0 -22 0zM2 -160a11 10 0 1 0 22 0a11 10 0 1 0 -22 0zM-2 -161h4" stroke={C.ink} strokeWidth={2.6} fill="none" />}
      {tache && <path d="M-15 -142c5-7 11-7 15-3 4-4 10-4 15 3-6 3-11 2-15-1-4 3-9 4-15 1z" fill={hair === "cap" ? "#2a2333" : tone} />}
      {mood === "smile" && <path d={tache ? "M-6 -133q6 4 12 0" : "M-9 -139q9 9 18 0"} stroke="#7d3b34" strokeWidth={3} fill="none" strokeLinecap="round" />}
      {mood === "flat" && <path d="M-7 -135h14" stroke="#7d3b34" strokeWidth={3} strokeLinecap="round" />}
      {mood === "talk" && <ellipse cy={-135} rx={6.5} ry={5} fill="#7d3b34" />}
      {children}
    </g>
  );
}

const SKIN = ["#e9b58c", "#c98c60", "#a86d45", "#f0c29c", "#8a5636"];

/** A hand holding a phone out over the counter. */
const PhoneOut = ({ skin }: { skin: string }) => (
  <g transform="translate(58 -46)">
    <path d="M22 70c4-30 0-52-12-62" stroke={skin} strokeWidth={24} strokeLinecap="round" fill="none" />
    <rect x={-26} y={-58} width={48} height={84} rx={9} fill={C.ink} transform="rotate(-8)" />
    <rect x={-21} y={-52} width={38} height={72} rx={5} fill="#fff" transform="rotate(-8)" />
    <circle cx={-6} cy={-24} r={11} fill={C.greenL} transform="rotate(-8)" />
    <path d="M-12 -24l4.5 5 8-9" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" transform="rotate(-8)" />
    <path d="M-20 0h26M-20 8h18" stroke={C.grey} strokeWidth={4} strokeLinecap="round" transform="rotate(-8)" />
    <path d="M20 -22c8 2 10 8 8 14M20 -8c8 2 9 7 7 13" stroke={skin} strokeWidth={9} strokeLinecap="round" fill="none" />
  </g>
);
const Load = ({ skin }: { skin: string }) => (
  <g>
    <rect x={-66} y={-66} width={132} height={104} rx={5} fill={C.kraft} />
    <rect x={-12} y={-66} width={24} height={46} fill={C.kraftL} />
    <rect x={48} y={-66} width={18} height={104} fill={C.ink} opacity={0.12} />
    <path d="M-44 14h34" stroke={C.kraftD} strokeWidth={6} strokeLinecap="round" />
    <path d="M-72 -4c10-4 16 2 18 10M72 -4c-10-4-16 2-18 10" stroke={skin} strokeWidth={16} strokeLinecap="round" fill="none" />
  </g>
);
const Bag = () => (
  <g transform="translate(-70 -8)">
    <path d="M-16 -24c0-24 32-24 32 0" stroke={C.goldD} strokeWidth={5} fill="none" />
    <path d="M-28 -26h56l6 74h-68z" fill={C.goldL} />
    <path d="M12 -26h16l6 74h-16z" fill={C.ink} opacity={0.1} />
  </g>
);
const Note = ({ skin }: { skin: string }) => (
  <g transform="translate(64 -34) rotate(-12)">
    <path d="M26 62c0-26-4-40-12-50" stroke={skin} strokeWidth={22} strokeLinecap="round" fill="none" />
    <rect x={-36} y={-20} width={68} height={32} rx={3} fill="#b9b7a6" />
    <circle cx={-2} cy={-4} r={9} fill="#e6e4d6" />
    <path d="M-28 -12h10M14 4h10" stroke="#8c8a78" strokeWidth={3} strokeLinecap="round" />
    <path d="M12 -6c10-2 16 2 16 8" stroke={skin} strokeWidth={10} strokeLinecap="round" fill="none" />
  </g>
);

export const Mehta = () => <Person skin={SKIN[0]} hair="bun" tone="#8d90a3" top={C.greenL} wear="sari" trim={C.green} glasses><Bag /></Person>;
export const Student = () => <Person skin={SKIN[1]} hair="curly" top={C.gold} wear="tee" trim="#fff" mood="talk"><PhoneOut skin={SKIN[1]} /></Person>;
export const Stockist = () => <Person skin={SKIN[2]} hair="cap" tone={C.red} top={C.inkM} wear="shirt" trim={C.ice} tache><Load skin={SKIN[2]} /></Person>;
export const Verma = () => <Person skin={SKIN[1]} hair="grey" tone="#c9cad4" top="#fff" wear="kurta" trim={C.ice} glasses tache mood="smile" />;
export const Sharma = () => <Person skin={SKIN[3]} hair="short" top={C.rose} wear="shirt" trim="#fff" tache mood="talk" />;
export const Noor = () => <Person skin={SKIN[0]} hair="scarf" tone={C.violet} top={C.lilac} wear="kurta" trim={C.violet}><Note skin={SKIN[0]} /></Person>;
export const Asha = () => <Person skin={SKIN[4]} hair="long" top={C.redL} wear="stole" trim={C.goldL} mood="talk" />;
export const Boy = () => (
  <g transform="scale(.78)">
    <Person skin={SKIN[2]} hair="short" top={C.green} wear="tee" trim={C.goldL} mood="smile" />
  </g>
);
