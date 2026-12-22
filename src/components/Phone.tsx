import { forwardRef, type CSSProperties, type ReactNode } from "react";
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
} from "lucide-react";
import type { Msg } from "@/content/copy";
import { cn } from "@/lib/sources";

type PhoneProps = { time: string; children: ReactNode; className?: string; style?: CSSProperties };

/** The one object lying on the page: an Android phone showing Galla's WhatsApp chat. */
export const Phone = forwardRef<HTMLDivElement, PhoneProps>(function Phone({ time, children, className, style }, ref) {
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
        <div className="chatbody" ref={ref}>
          {children}
        </div>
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
      </div>
    </div>
  );
});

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
        {msg.text && <span className="bubble-text">{msg.text}</span>}
        {msg.lines && (
          <span className="bubble-lines">
            {msg.lines.map(([k, v]) => (
              <span key={k}>
                <span>{k}</span>
                <span>{v}</span>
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
function BillPhoto() {
  const lines: [string, string, string][] = [
    ["LFBY TOT 125", "12", "540.00"],
    ["SURF EXL 1KG", "6", "810.00"],
    ["MAGGI 70G", "96", "1,296.00"],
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
