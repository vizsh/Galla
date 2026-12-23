import { useRef, type ReactNode, type RefObject } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import type { PhoneApi } from "./Phone";

/* The scraps a shop's memory lives on today. `say` is what reaches the app, in the words an owner would use. */

export type Scrap = { id: string; say: string; tilt: number; label: string; Paper: () => ReactNode };

const monthDay = () => {
  const d = new Date();
  return { month: d.toLocaleString("en", { month: "short" }), day: d.getDate() };
};

const Carton = () => (
  <span className="scrap-carton">
    <svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M6 9l14 3 11-5 16 4 14-6 13 5 17-3 12 5 15-6 14 4 16-4 13 6 15-3 18 5 8-3 2 107-9 4-20-2-24 4-28-3-26 3-30-3-29 4-27-3-22 2-7-6z" fill="#cda06a" />
      <path d="M6 9l14 3 11-5 16 4 14-6 13 5 17-3 12 5 15-6 14 4 16-4 13 6 15-3 18 5 8-3v9l-9 2-17-4-15 3-13-5-16 4-14-4-15 6-12-5-17 3-13-5-14 6-16-4-11 5-13-3z" fill="#e3bf90" />
    </svg>
    <span className="hand">Sharma ji 240 udhaar</span>
  </span>
);
const Leaf = () => {
  const { month, day } = monthDay();
  return (
    <span className="scrap-leaf">
      <span className="leaf-top">
        <i />
        {month}
        <i />
      </span>
      <b>{day}</b>
      <span className="hand">Maggi khatam!</span>
    </span>
  );
};
const Bill = () => (
  <span className="scrap-bill">
    <span className="bill-row">
      <b>HUL distributor</b>
    </span>
    <span className="bill-row">
      Bill total <b>₹8,400</b>
    </span>
    <span className="bill-row">
      Pay by <b>the 5th</b>
    </span>
    <svg viewBox="0 0 160 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0h160v3l-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7z" fill="#fff" />
    </svg>
  </span>
);
const Sticky = () => (
  <span className="scrap-sticky">
    <span className="hand">Raju ko 500 advance</span>
  </span>
);
const Bubble = () => (
  <span className="scrap-bubble">
    <b>Verma ji</b>
    Bhaiya, kal ke liye 2 kilo paneer rakhna
  </span>
);
const Upi = () => (
  <span className="scrap-upi">
    <b>₹500 received</b>
    Gupta ji, on UPI
  </span>
);

export const SCRAPS: Scrap[] = [
  { id: "carton", say: "Sharma ji 240 udhaar", tilt: -7, label: "Written on a carton: Sharma ji, 240 udhaar", Paper: Carton },
  { id: "upi", say: "Gupta ji ne 500 diye", tilt: 4, label: "A UPI alert: ₹500 received from Gupta ji", Paper: Upi },
  { id: "leaf", say: "Maggi khatam", tilt: 6, label: "On the calendar: Maggi khatam", Paper: Leaf },
  { id: "bill", say: "HUL ka 8400 ka bill, 5 tarikh tak dena hai", tilt: -4, label: "A supplier's bill: HUL distributor, ₹8,400, pay by the 5th", Paper: Bill },
  { id: "bubble", say: "Verma ji ke liye kal 2 kilo paneer rakhna", tilt: 3, label: "A WhatsApp message from Verma ji: keep 2 kilo paneer for tomorrow", Paper: Bubble },
  { id: "sticky", say: "Raju ko 500 advance", tilt: -5, label: "A sticky note: Raju ko 500 advance", Paper: Sticky },
];

const HIT = 26;

/** One scrap of paper. Drag it onto the phone, tap it, or press Enter on it: it flies in and is really sent. */
export function Note({ scrap, i, phone, drag, still, onHold, onOver, onLand }: { scrap: Scrap; i: number; phone: RefObject<PhoneApi | null>; drag: boolean; still: boolean; onHold: (on: boolean) => void; onOver: (on: boolean) => void; onLand: (s: Scrap) => void }) {
  const el = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(1);
  const rotate = useMotionValue(scrap.tilt);
  const moved = useRef(false);
  const gone = useRef(false);

  const fly = () => {
    const to = phone.current?.box();
    const me = el.current?.getBoundingClientRect();
    if (!to || !me || gone.current) return;
    gone.current = true;
    onOver(false);
    if (still) return onLand(scrap);
    const ease = [0.5, 0, 0.2, 1] as const;
    const across = { duration: 0.52, ease };
    // Towards the message box, on a slight arc.
    void animate(x, x.get() + (to.left + to.width / 2) - (me.left + me.width / 2), across);
    void animate(y, [y.get(), y.get() - 26, y.get() + (to.top + to.height * 0.86) - (me.top + me.height / 2)], { duration: 0.52, times: [0, 0.3, 1], ease: ["easeOut", "easeIn"] });
    void animate(rotate, 0, across);
    void animate(scale, [1, 1.06, 0.22], { duration: 0.52, times: [0, 0.28, 1] });
    void animate(opacity, [1, 1, 0], { duration: 0.52, times: [0, 0.8, 1] }).then(() => onLand(scrap));
  };
  const above = (p: { x: number; y: number }) => {
    const r = phone.current?.box();
    return !!r && p.x > r.left - HIT && p.x < r.right + HIT && p.y > r.top - HIT + window.scrollY && p.y < r.bottom + HIT + window.scrollY;
  };
  const { Paper } = scrap;
  return (
    <motion.button
      ref={el}
      type="button"
      className={`scrap scrap-at-${scrap.id}`}
      aria-label={`${scrap.label}. Send it to the phone.`}
      style={{ x, y, scale, opacity, rotate }}
      initial={still ? false : { y: -34, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.25 + i * 0.07 }}
      drag={drag}
      dragMomentum={false}
      whileDrag={{ zIndex: 9 }}
      onPointerDown={() => (moved.current = false)}
      onDragStart={() => {
        moved.current = true;
        onHold(true);
        void animate(scale, 1.07, { duration: 0.18 });
      }}
      onDrag={(_, info) => onOver(above(info.point))}
      onDragEnd={(_, info) => {
        onHold(false);
        onOver(false);
        if (above(info.point)) return fly();
        const home = { type: "spring", stiffness: 320, damping: 26 } as const;
        void animate(x, 0, home);
        void animate(y, 0, home);
        void animate(scale, 1, home);
      }}
      onClick={() => {
        if (moved.current) moved.current = false;
        else fly();
      }}
    >
      <Paper />
    </motion.button>
  );
}
