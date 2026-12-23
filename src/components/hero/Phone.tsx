import { useCallback, useEffect, useImperativeHandle, useRef, useState, type MouseEvent, type Ref } from "react";
import { appUrl } from "@/lib/cta";

export type Now = { waiting: number; saved: number };
export type PhoneApi = {
  /** Say something to the app. Before it has loaded, it waits its turn. */
  say: (text: string) => void;
  /** Start again with a clean conversation. */
  reset: () => void;
  box: () => DOMRect | undefined;
};

const WIDE = 390;
const GAP_MS = 420;

/** The working app in a drawn phone. It loads once the page itself is done, or as soon as it is needed. */
export function Phone({ ref, onNow, over, held }: { ref: Ref<PhoneApi>; onNow: (n: Now) => void; over?: boolean; held?: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const queue = useRef<string[]>([]);
  const talking = useRef(false);
  const ready = useRef(false);
  const [on, setOn] = useState(false);
  const [round, setRound] = useState(0);
  const [awake, setAwake] = useState(false);
  const [mine, setMine] = useState(false);
  const [k, setK] = useState(0.78);

  const next = useCallback(() => {
    const text = queue.current.shift();
    if (text === undefined || !ready.current) {
      if (text !== undefined) queue.current.unshift(text);
      talking.current = false;
      return;
    }
    talking.current = true;
    frame.current?.contentWindow?.postMessage({ type: "galla:ask", text }, location.origin);
    window.setTimeout(next, GAP_MS);
  }, []);

  useImperativeHandle(ref, () => ({
    say: (text) => {
      queue.current.push(text);
      setOn(true);
      if (!talking.current) next();
    },
    reset: () => {
      queue.current = [];
      ready.current = false;
      setAwake(false);
      setMine(false);
      setRound((r) => r + 1);
    },
    box: () => glass.current?.getBoundingClientRect(),
  }));

  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "galla:ready") {
        ready.current = true;
        setAwake(true);
        if (!talking.current) next();
      }
      if (e.data?.type === "galla:now") onNow({ waiting: Number(e.data.waiting) || 0, saved: Number(e.data.saved) || 0 });
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [next, onNow]);

  /* The page comes first; the app is fetched when the browser has nothing better to do and the phone is near. */
  useEffect(() => {
    const el = glass.current!;
    const size = new ResizeObserver(() => setK(el.clientWidth / WIDE));
    size.observe(el);
    let idle = 0;
    const near = new IntersectionObserver(
      (es) => {
        if (!es.some((x) => x.isIntersecting)) return;
        near.disconnect();
        const go = () => (idle = window.setTimeout(() => setOn(true), 350));
        if (document.readyState === "complete") go();
        else window.addEventListener("load", go, { once: true });
      },
      { rootMargin: "120px 0px" },
    );
    near.observe(el);
    return () => {
      size.disconnect();
      near.disconnect();
      window.clearTimeout(idle);
    };
  }, []);

  /** Until it is touched, scrolling the page over the phone keeps scrolling the page. The first tap still lands. */
  const firstTap = (e: MouseEvent<HTMLDivElement>) => {
    const r = glass.current!.getBoundingClientRect();
    const doc = frame.current?.contentDocument;
    setMine(true);
    const hit = doc?.elementFromPoint((e.clientX - r.left) / k, (e.clientY - r.top) / k)?.closest<HTMLElement>("button, a, input, textarea, [role=button]");
    if (!hit) return;
    if (hit.matches("input, textarea")) hit.focus();
    else hit.click();
  };

  return (
    <div className="phone" data-over={over || undefined}>
      <div className="phone-glass" ref={glass}>
        {!awake && (
          <div className="phone-wait" aria-hidden="true">
            <b lang="hi">गल्ला</b>
          </div>
        )}
        {on && (
          <iframe
            key={round}
            ref={frame}
            src={appUrl({ embed: true })}
            title="Galla, the working app with a sample kirana inside"
            allow="microphone; autoplay"
            data-awake={awake || undefined}
            style={{ width: WIDE, height: `${100 / k}%`, transform: `scale(${k})`, pointerEvents: held ? "none" : undefined }}
          />
        )}
        {!mine && <div className="phone-cover" onClick={firstTap} />}
      </div>
    </div>
  );
}
