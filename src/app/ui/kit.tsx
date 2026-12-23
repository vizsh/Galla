/* Small shared pieces: words, sheets, switches, the amount keypad, and messages that come and go. */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { FullLang } from "../data/types.ts";
import { useRoute } from "../route.ts";
import { usePrefs } from "../store.ts";
import { BackSign, CloseSign, EraseSign } from "./icons.tsx";
import { ui, type Word } from "./strings.ts";

export function useWords() {
  const { ui: lang } = usePrefs();
  return { lang, w: (k: Word, p?: Record<string, string | number>) => ui(lang, k, p) };
}

/** How long stock lasts, in the words a shopkeeper would use. */
export const daysLeft = (w: (k: Word, p?: Record<string, string | number>) => string, cover: number) => {
  const n = Math.floor(cover);
  return n < 1 ? w("ends_today") : n === 1 ? w("day_left") : w("days_left", { n: n > 90 ? "90+" : n });
};

export const htmlLang = (l: FullLang) => (l === "hinglish" ? "hi-Latn" : l);

/* ───────── the red bar on top of every screen ───────── */

export function Bar({ title, sub, onBack, end, children }: { title: ReactNode; sub?: ReactNode; onBack?: () => void; end?: ReactNode; children?: ReactNode }) {
  const { w } = useWords();
  return (
    <header className="bar" data-tabs={children ? true : undefined}>
      <div className="bar-line">
        {onBack && (
          <button type="button" className="icon-b" onClick={onBack} aria-label={w("back")}>
            <BackSign />
          </button>
        )}
        <div className="bar-main">
          <h1 className="h1">{title}</h1>
          {sub && <p className="bar-sub">{sub}</p>}
        </div>
        {end}
      </div>
      {children}
    </header>
  );
}

/** The books, side by side under the bar. */
export function Tabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; text: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="bar-tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

/* ───────── a panel from the bottom (a dialog on big screens) ───────── */

export function Sheet({ open, onClose, title, foot, children, className = "" }: { open: boolean; onClose: () => void; title: string; foot?: ReactNode; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [held, setHeld] = useState(open);
  const { w } = useWords();
  const kept = useRef<{ title: string; foot?: ReactNode; children: ReactNode }>({ title, foot, children });
  if (open) kept.current = { title, foot, children };

  useEffect(() => {
    const d = ref.current!;
    if (open) {
      setHeld(true);
      if (!d.open) d.showModal();
      return;
    }
    if (d.open) d.close();
    const t = window.setTimeout(() => setHeld(false), 340);
    return () => window.clearTimeout(t);
  }, [open]);

  const c = kept.current;
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={c.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {(open || held) && (
        <>
          <div className="sheet-top">
            <h2 className="h2">{c.title}</h2>
            <button type="button" className="icon-b" onClick={onClose} aria-label={w("close")}>
              <CloseSign size={21} />
            </button>
          </div>
          <div className="sheet-body">{c.children}</div>
          {c.foot && <div className="sheet-foot">{c.foot}</div>}
        </>
      )}
    </dialog>
  );
}

/* ───────── controls ───────── */

export function Seg<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; text: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.id)} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ title, sub, on, onChange }: { title: string; sub?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="row-main">
        <span className="row-title" style={{ display: "block" }}>
          {title}
        </span>
        {sub && (
          <span className="row-sub" style={{ display: "block" }}>
            {sub}
          </span>
        )}
      </span>
      <span className="switch" aria-hidden="true" />
    </button>
  );
}

/** One line of a book: what it is on the left, how much on the right. */
export function Row({ title, sub, end, endSub, onClick, tone }: { title: ReactNode; sub?: ReactNode; end?: ReactNode; endSub?: ReactNode; onClick?: () => void; tone?: string }) {
  const inner = (
    <>
      <span className="row-main">
        <span className="row-title">{title}</span>
        {sub && <span className={`row-sub ${tone ? `t-${tone}` : ""}`}>{sub}</span>}
      </span>
      {(end || endSub) && (
        <span className="row-end">
          {end}
          {endSub && <small>{endSub}</small>}
        </span>
      )}
    </>
  );
  return onClick ? (
    <button type="button" className="row" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="row">{inner}</div>
  );
}

export function Find({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { w } = useWords();
  return (
    <label className="find">
      <span className="sr">{w("search")}</span>
      <input className="inp" type="search" value={value} placeholder={w("search")} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
    </label>
  );
}

/** `value` may be undefined: nothing entered yet, shown as a dash, and the first press starts from `from`. */
export function Stepper({ value, from = 0, onChange, step = 1, label }: { value?: number; from?: number; onChange: (v: number) => void; step?: number; label: string }) {
  const set = (v: number) => onChange(Math.max(0, Math.round(v * 10) / 10));
  const at = value ?? from;
  return (
    <span className="stepper">
      <button type="button" onClick={() => set(at - step)} aria-label={`${label} −${step}`}>
        −
      </button>
      <input inputMode="decimal" value={value || ""} placeholder={value === undefined ? "–" : "0"} aria-label={label} onChange={(e) => set(Number(e.target.value.replace(/[^\d.]/g, "")) || 0)} onFocus={(e) => e.target.select()} />
      <button type="button" onClick={() => set(at + step)} aria-label={`${label} +${step}`}>
        +
      </button>
    </span>
  );
}

const grouped = new Intl.NumberFormat("en-IN");
export function Keypad({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const press = (k: string) => {
    if (k === "del") return onChange(value.slice(0, -1));
    const next = (value + k).replace(/^0+(?=\d)/, "");
    if (next.length <= 7) onChange(next === "0" || next === "00" ? "" : next);
  };
  return (
    <div>
      <label className="amount" data-empty={!value || undefined}>
        <span aria-hidden="true">₹{value ? grouped.format(Number(value)) : "0"}</span>
        {/* A keyboard or a screen reader can use this instead of the keys. */}
        <input
          className="sr"
          inputMode="none"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 7))}
        />
      </label>
      <div className="keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0"].map((k) => (
          <button key={k} type="button" onClick={() => press(k)}>
            {k}
          </button>
        ))}
        <button type="button" onClick={() => press("del")} aria-label="⌫">
          <EraseSign size={26} />
        </button>
      </div>
    </div>
  );
}

/* ───────── toasts and alerts ───────── */

type Toast = { id: number; text: string; act?: { label: string; run: () => void } };
type Alert = { id: number; title: string; sub: string; risky?: boolean; run: () => void };
let toasts: Toast[] = [];
let alert: Alert | undefined;
let n = 0;
const watchers = new Set<() => void>();
const changed = () => watchers.forEach((f) => f());
const watch = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};

export function toast(text: string, act?: Toast["act"], ms = act ? 6500 : 2800) {
  const id = ++n;
  toasts = [...toasts.slice(-1), { id, text, act }];
  changed();
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    changed();
  }, ms);
}
export function showAlert(a: Omit<Alert, "id">, ms = 7000) {
  const id = ++n;
  alert = { ...a, id };
  changed();
  window.setTimeout(() => {
    if (alert?.id === id) {
      alert = undefined;
      changed();
    }
  }, ms);
}

export function Toasts() {
  const list = useSyncExternalStore(watch, () => toasts);
  const a = useSyncExternalStore(watch, () => alert);
  const { sheet } = useRoute();
  // While a panel is open only what's inside it can be tapped, so messages go there.
  const panel = sheet && document.querySelector("dialog.sheet[open]");
  return createPortal(
    <>
      <div className="toasts" role="status">
        {list.map((t) => (
          <div key={t.id} className="toast">
            <p>{t.text}</p>
            {t.act && (
              <button
                type="button"
                onClick={() => {
                  toasts = toasts.filter((x) => x.id !== t.id);
                  changed();
                  t.act!.run();
                }}
              >
                {t.act.label}
              </button>
            )}
          </div>
        ))}
      </div>
      {a && (
        <button
          key={a.id}
          type="button"
          className="alert"
          data-risky={a.risky || undefined}
          onClick={() => {
            alert = undefined;
            changed();
            a.run();
          }}
        >
          <span className="row-title">{a.title}</span>
          <span className="row-sub">{a.sub}</span>
        </button>
      )}
    </>,
    panel ?? document.body,
  );
}

/* ───────── odds and ends ───────── */

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    (document.querySelector("dialog[open]") ?? document.body).append(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

/** Hands the words to another app. The owner picks who gets them. */
export async function shareText(text: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}
