import { createContext, forwardRef, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  BatteryFull,
  Camera,
  CheckCheck,
  EllipsisVertical,
  Mic,
  Paperclip,
  Phone as PhoneIcon,
  Play,
  Reply,
  Signal,
  Smile,
  Video,
  Wifi,
  X,
} from "lucide-react";
import { PROVENANCE, type Msg } from "@/content/copy";
import { cn } from "@/lib/sources";

type PhoneProps = { time: string; children: ReactNode; className?: string; style?: CSSProperties };

/** Opens the "where this number came from" sheet of the phone it sits in. */
const ProvCtx = createContext<((id: string) => void) | null>(null);

/** The one object lying on the page: an Android phone showing Galla's WhatsApp chat. */
export const Phone = forwardRef<HTMLDivElement, PhoneProps>(function Phone({ time, children, className, style }, ref) {
  const [prov, setProv] = useState<string | null>(null);
  return (
    <div className={cn("phone", className)} style={style}>
      <div className="screen">
        <div className="statusbar" aria-hidden="true">
          <span>{time}</span>
          <span className="statusbar-icons">
            <Signal size={13} strokeWidth={2.4} />
            <Wifi size={13} strokeWidth={2.4} />
            <BatteryFull size={15} strokeWidth={2} />
          </span>
        </div>
        <ChatHeader />
        <ProvCtx.Provider value={setProv}>
          <div className="chatbody" ref={ref}>
            {children}
          </div>
        </ProvCtx.Provider>
        <div className="composer" aria-hidden="true">
          <span className="composer-pill">
            <Smile size={20} strokeWidth={1.8} />
            <span>Message</span>
            <Paperclip size={19} strokeWidth={1.8} />
            <Camera size={19} strokeWidth={1.8} />
          </span>
          <span className="composer-mic">
            <Mic size={19} strokeWidth={2} />
          </span>
        </div>
        <AnimatePresence>{prov && <ProvSheet key={prov} id={prov} onClose={() => setProv(null)} />}</AnimatePresence>
      </div>
    </div>
  );
});

function ProvSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const p = PROVENANCE[id];
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      back?.focus?.({ preventScroll: true });
    };
  }, [onClose]);
  if (!p) return null;
  return (
    <motion.div
      className="prov-sheet"
      role="dialog"
      aria-label={`Where ${p.title} came from`}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 420, damping: 38 }}
    >
      <div className="prov-top">
        <b className="prov-title">Where “{p.title}” came from</b>
        <button ref={closeRef} type="button" className="prov-close" onClick={onClose} aria-label="Close">
          <X size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
      <dl className="prov-rows">
        {p.rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="prov-rule">{p.rule}</p>
    </motion.div>
  );
}

/** Message text with [[label|id]] marks: each mark is a number that can show its record. */
function RichText({ text }: { text: string }) {
  const open = useContext(ProvCtx);
  const parts: ReactNode[] = [];
  const re = /\[\[(.+?)\|(.+?)\]\]/g;
  let at = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > at) parts.push(text.slice(at, m.index));
    const [, label, id] = m;
    parts.push(
      open ? (
        <button key={m.index} type="button" className="prov" aria-haspopup="dialog" onClick={() => open(id)}>
          {label}
        </button>
      ) : (
        label
      ),
    );
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return <>{parts}</>;
}

function ProvValue({ value, id }: { value: string; id?: string }) {
  const open = useContext(ProvCtx);
  if (!id || !open) return <span>{value}</span>;
  return (
    <button type="button" className="prov" aria-haspopup="dialog" onClick={() => open(id)}>
      {value}
    </button>
  );
}

export function ChatHeader() {
  return (
    <div className="chathead" aria-hidden="true">
      <ArrowLeft size={20} strokeWidth={2} />
      <span className="avatar" lang="hi">
        ग
      </span>
      <span className="chathead-who">
        <b>Galla</b>
        <small>Dukaan ki yaaddasht</small>
      </span>
      <Video size={20} strokeWidth={1.8} />
      <PhoneIcon size={18} strokeWidth={1.8} />
      <EllipsisVertical size={19} strokeWidth={2} />
    </div>
  );
}

const WAVE = [6, 10, 16, 9, 20, 13, 7, 18, 22, 12, 8, 15, 19, 10, 6, 12, 17, 21, 11, 7, 14, 9, 16, 6, 10, 13, 8];

/** One chat item. Buttons render as WhatsApp reply buttons (at most 3, at most 20 characters). */
export function ChatItem({ msg }: { msg: Msg }) {
  if (msg.kind === "day") return <div className="daychip">{msg.label}</div>;

  const side = msg.from === "galla" ? "in" : "out";
  const meta = (
    <span className="meta">
      {msg.time}
      {side === "out" && <CheckCheck size={15} strokeWidth={2.2} className="meta-read" aria-label="read" />}
    </span>
  );

  if (msg.kind === "voice") {
    return (
      <div className={cn("bubble", side, "voice")}>
        <Play size={22} fill="currentColor" strokeWidth={0} className="voice-play" aria-hidden="true" />
        <span className="wave" aria-hidden="true">
          {WAVE.map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </span>
        <span className="voice-len">
          <span className="sr-only">Voice note, </span>
          {msg.length}
        </span>
        {meta}
      </div>
    );
  }

  if (msg.kind === "bill") {
    return (
      <div className={cn("bubble", side, "photo")}>
        <BillPhoto />
        <span className="photo-caption">
          {msg.caption}
          {meta}
        </span>
      </div>
    );
  }

  return (
    <div className="chat-group" data-side={side}>
      <div className={cn("bubble", side)}>
        {msg.quote && <span className="quote">{msg.quote}</span>}
        {msg.head && <b className="bubble-head">{msg.head}</b>}
        {msg.text && (
          <span className="bubble-text">
            <RichText text={msg.text} />
          </span>
        )}
        {msg.lines && (
          <span className="bubble-lines">
            {msg.lines.map(([k, v, id]) => (
              <span key={k}>
                <span>{k}</span>
                <ProvValue value={v} id={id} />
              </span>
            ))}
            {msg.total && (
              <span className="bubble-total">
                <span>{msg.total[0]}</span>
                <span>{msg.total[1]}</span>
              </span>
            )}
          </span>
        )}
        {msg.note && <span className="bubble-note">{msg.note}</span>}
        {meta}
      </div>
      {msg.buttons && (
        <div className="replies">
          {msg.buttons.slice(0, 3).map((b) => (
            <span key={b}>
              <Reply size={15} strokeWidth={2} aria-hidden="true" />
              {b.slice(0, 20)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** The photographed bill inside a chat bubble, drawn rather than pictured. */
export function BillPhoto() {
  const lines: [string, string, string][] = [
    ["LFBY TOT 125", "12", "540.00"],
    ["SURF EXL 1KG", "6", "810.00"],
    ["RED LABEL 250", "12", "1,296.00"],
    ["RIN BAR 250", "20", "380.00"],
    ["+ 10 more lines", "", "1,794.00"],
  ];
  return (
    <span className="bill" role="img" aria-label="Photo of a sample HUL bill, 14 lines, total 4,820 rupees">
      <span className="bill-paper" aria-hidden="true">
        <span className="bill-head">SAMPLE BILL · HUL STOCKIST</span>
        {lines.map(([item, qty, amt]) => (
          <span className="bill-line" key={item}>
            <span>{item}</span>
            <span>{qty}</span>
            <span>{amt}</span>
          </span>
        ))}
        <span className="bill-line bill-sum">
          <span>TOTAL</span>
          <span />
          <span>4,820.00</span>
        </span>
      </span>
    </span>
  );
}
