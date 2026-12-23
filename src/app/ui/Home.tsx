/* The first screen is the conversation. The day's figures and jobs open it, everything said or saved
   lands in it, and the bar at the bottom takes a voice, a typed line or a quick tap. */
import { Fragment, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { rupees } from "../brain/format.ts";
import { openers } from "../brain/openers.ts";
import { rangeOf, salesTotal } from "../brain/skills.ts";
import { isFull, type FullLang, type LangCode } from "../data/types.ts";
import { bringBack, changeLine, clearChat, confirm, discard, finishJob, onSpoken, pick, send, takeBack, useChat, waitingNow, type Reply } from "../chat.ts";
import { warmAi } from "../llm.ts";
import { closeSheet, openSheet, useRoute } from "../route.ts";
import { role, usePrefs, useRole, useShop } from "../store.ts";
import { CAN_LISTEN, CAN_SPEAK, listen, speak, stopListening, stopSpeaking, useSpeaking, type HearError } from "../voice.ts";
import { AnswerView } from "./Answer.tsx";
import { DayHead, Opening } from "./Day.tsx";
import { CloseSign, MicSign, MoreSign, TickSign } from "./icons.tsx";
import { htmlLang, useWords } from "./kit.tsx";
import { saveAndSay } from "./save.ts";
import { LANG_LIST, type Word } from "./strings.ts";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Home() {
  const { msgs, thinking } = useChat();
  const shop = useShop();
  const { sheet } = useRoute();
  const { lang, w } = useWords();
  const voice = sheet?.name === "voice";
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const last = msgs[msgs.length - 1];
  const count = useRef(msgs.length);
  const [past, setPast] = useState(false);

  useEffect(warmAi, []);

  // Coming back to a talk that is under way: its newest part is what matters.
  useEffect(() => {
    if (last) end.current?.scrollIntoView({ block: "end" });
  }, [shop.id]);

  // A line changed on the sheet can make it taller; its buttons stay in sight.
  const words = last?.from === "galla" ? last.answer : undefined;
  useEffect(() => {
    const b = box.current;
    if (words && b && b.scrollHeight - b.scrollTop - b.clientHeight < 220) end.current?.scrollIntoView({ block: "end", behavior: calm() ? "auto" : "smooth" });
  }, [words]);

  // A new message comes into view, from its first line if it is a tall one.
  useEffect(() => {
    const grew = msgs.length !== count.current;
    count.current = msgs.length;
    if (!grew && !thinking) return;
    const b = box.current;
    if (!last || !b) return b?.scrollTo({ top: 0 });
    const el = document.getElementById(`m-${last.id}`);
    const prev = el?.previousElementSibling;
    // What waits for a "yes" keeps its buttons in sight, however tall it is.
    const asks = last.from === "galla" && last.state === "waiting";
    const tall = el && !asks && el.getBoundingClientRect().height > b.clientHeight * 0.7;
    (tall ? (prev?.classList.contains("you") ? prev : el) : end.current)?.scrollIntoView({ block: tall ? "start" : "end", behavior: calm() ? "auto" : "smooth" });
  }, [last?.id, thinking]);
  useEffect(() => {
    if (voice) end.current?.scrollIntoView({ block: "end", behavior: calm() ? "auto" : "smooth" });
  }, [voice]);

  return (
    <div className="chat" data-voice={voice || undefined}>
      <TopBar past={past} />
      <div className="chat-scroll" ref={box} tabIndex={0} onScroll={(e) => setPast(e.currentTarget.scrollTop > 90)}>
        <DayHead />
        <div className="talk" role="log" aria-live="polite" aria-relevant="additions">
          <Opening />
          {!msgs.length && (
            <div className="hello">
              <h2 className="h2">{w("say_like")}</h2>
              <div className="says">
                {openers(shop, lang, role()).map((q) => (
                  <button key={q} type="button" onClick={() => void send(q, "tap")}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.length > 0 && (
            <button type="button" className="link-b link-soft talk-clear" onClick={clearChat}>
              {w("new_chat")}
            </button>
          )}
          {msgs.map((m, i) => (
            <Fragment key={m.id}>
              {m.from === "you" ? (
                <p id={`m-${m.id}`} className="you">
                  {m.text}
                </p>
              ) : (
                <Bubble m={m} last={i === msgs.length - 1} />
              )}
              {thinking === m.id && <p className="soft">{w("thinking")}</p>}
            </Fragment>
          ))}
          <div ref={end} className="talk-end" />
        </div>
      </div>
      <div className="dock">
        <Waiting box={box} />
        {voice ? (
          <VoiceBar />
        ) : (
          <>
            <Quick />
            <Composer />
          </>
        )}
      </div>
    </div>
  );
}

function TopBar({ past }: { past: boolean }) {
  const shop = useShop();
  const who = useRole();
  const { w } = useWords();
  return (
    <header className="bar">
      <div className="bar-line">
        <h1 className="bar-main">
          <button type="button" className="head-shop" onClick={() => openSheet("shops")}>
            <span>{shop.name}</span>
            <MoreSign size={13} />
          </button>
        </h1>
        {who === "helper" ? (
          <span className="bar-note">{w("helper")}</span>
        ) : (
          past && <span className="bar-n num">{rupees(salesTotal(shop, rangeOf(shop, undefined)).total)}</span>
        )}
        <button type="button" className="bar-b" onClick={() => openSheet("history")}>
          {w("history")}
        </button>
      </div>
    </header>
  );
}

function Bubble({ m, last }: { m: Reply; last: boolean }) {
  const { w } = useWords();
  const prefs = usePrefs();
  const speaking = useSpeaking();
  const a = m.answer;
  const L = a.lang as FullLang;
  const waiting = m.state === "waiting";
  return (
    <div id={`m-${m.id}`} className="galla" data-last={last || undefined} data-state={m.state}>
      <AnswerView
        answer={a}
        lang={htmlLang(L)}
        acts={{
          onAsk: (x) => void send(x, "tap"),
          onPick: pick,
          onTick: (d) => void saveAndSay(d),
          sheet: waiting
            ? { remove: (key) => changeLine(m.id, key), amount: (key, n) => changeLine(m.id, key, n), pick: (c, x) => pick(c, x.said), finish: (x) => (x.customer && !x.amount && fill ? fill(`${x.label} `) : void send(x.said, "tap", true)) }
            : undefined,
        }}
        foot={<Actions m={m} />}
        tools={
          (last && a.why && CAN_SPEAK) || m.ai ? (
            <>
              {last && a.why && CAN_SPEAK && (
                <button type="button" className="link-b link-soft" onClick={() => (speaking ? stopSpeaking() : speak(a.speak, a.lang, prefs.speed))}>
                  {speaking ? w("stop_reading") : w("read_aloud")}
                </button>
              )}
              {m.ai && <span className="small soft">{w("ai_helped")}</span>}
            </>
          ) : undefined
        }
      />
      {last && a.followups.length > 0 && !waiting && (
        <div className="says next">
          {a.followups.map((f) => (
            <button key={f} type="button" onClick={() => void send(f, "tap")}>
              {f}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Saved() {
  const { w } = useWords();
  return (
    <span className="saved">
      <TickSign size={20} />
      {w("saved")}
    </span>
  );
}

/** Yes and no for a change that is waiting; undo for one that was just saved. */
function Actions({ m }: { m: Reply }) {
  const { w } = useWords();
  const can = useRole() === "owner";
  const p = m.answer.pending;
  if (m.entries?.length)
    return (
      <div className="saved-row">
        <Saved />
        <button type="button" className="link-b" onClick={() => takeBack(m)}>
          {w("undo")}
        </button>
      </div>
    );
  if (m.state === "dropped")
    return (
      <div className="saved-row">
        <span className="soft">{w(p ? "not_saved" : "undone")}</span>
        {p && (
          <button type="button" className="link-b" onClick={() => bringBack(m.id)}>
            {w("bring_back")}
          </button>
        )}
      </div>
    );
  if (m.state === "saved") return <Saved />;
  if (!p)
    return m.job && can ? (
      <button type="button" className="b b-sm" onClick={() => finishJob(m.id)}>
        {w("job_done")}
      </button>
    ) : null;
  return (
    <div className="b-row b-row-fill">
      <button type="button" className="b b-main" onClick={() => confirm(m.id)}>
        {p.yes}
      </button>
      <button type="button" className="b" onClick={() => discard(m.id)}>
        {p.no}
      </button>
    </div>
  );
}

/* ───────── the bar at the bottom ───────── */

/** Something still waits further up, behind a question that came in between. */
function Waiting({ box }: { box: RefObject<HTMLDivElement | null> }) {
  const { msgs } = useChat();
  const { w } = useWords();
  const m = waitingNow(msgs);
  if (!m || msgs[msgs.length - 1]?.id === m.id) return null;
  const n = m.answer.pending?.lines?.filter((x) => x.drafts.length).length ?? 1;
  return (
    <div className="waiting">
      <button type="button" className="waiting-text" onClick={() => box.current?.querySelector(`#m-${m.id}`)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" })}>
        {n > 1 ? w("not_yet_n", { n }) : w("not_yet")}
      </button>
      <button type="button" className="b b-sm b-main" onClick={() => confirm(m.id)}>
        {w("save")}
      </button>
      <button type="button" className="icon-b" aria-label={m.answer.pending?.no} onClick={() => discard(m.id)}>
        <CloseSign size={18} />
      </button>
    </div>
  );
}

type Tap = { word: Word; run: () => void; owner?: boolean };
const TAPS: Record<string, Tap> = {
  udhaar: { word: "q_udhaar", run: () => openSheet("udhaar") },
  paid: { word: "q_paid", run: () => openSheet("udhaar", "", "back") },
  bill: { word: "q_bill", run: () => openSheet("bill") },
  came: { word: "q_came", run: () => openSheet("came") },
  soldout: { word: "q_soldout", run: () => openSheet("soldout") },
  note: { word: "q_note", run: () => fill?.("") },
  close: { word: "q_close", run: () => openSheet("close"), owner: true },
};
/** The likeliest first: goods arrive in the morning, the box is counted at night. A phone shows the first four; the books have the rest. */
const order = (hour: number) => (hour < 11 ? ["came", "udhaar", "bill", "soldout", "paid", "note", "close"] : hour >= 20 ? ["close", "udhaar", "paid", "soldout", "bill", "note", "came"] : ["udhaar", "bill", "paid", "soldout", "came", "note", "close"]);

function Quick() {
  const shop = useShop();
  const who = useRole();
  const { w } = useWords();
  if (who === "accountant") return null;
  return (
    <div className="taps" role="group" aria-label={w("quick")}>
      {order(shop.hour).map((id) => {
        const { word, run, owner } = TAPS[id];
        if (owner && who !== "owner") return null;
        return (
          <button key={id} type="button" className="tap" onClick={run}>
            {w(word)}
          </button>
        );
      })}
    </div>
  );
}

/** Puts the start of a line in the box, ready to be finished. An empty one starts a reminder. */
let fill: ((text: string) => void) | undefined;

function Composer() {
  const { w } = useWords();
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    fill = (given) => {
      const x = given || w("note_start");
      setText(x);
      window.setTimeout(() => {
        box.current?.focus();
        box.current?.setSelectionRange(x.length, x.length);
      });
    };
    return () => (fill = undefined);
  });
  const go = () => {
    if (!text.trim()) return;
    void send(text, "text");
    setText("");
  };
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <div className="composer-box">
        <textarea
          ref={box}
          rows={1}
          value={text}
          placeholder={w("type_here")}
          aria-label={w("type_here")}
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              go();
            }
          }}
        />
      </div>
      {text.trim() ? (
        <button type="submit" className="b b-main composer-send">
          {w("send")}
        </button>
      ) : (
        <button type="button" className="mic" aria-label={w("speak")} onClick={() => openSheet("voice")}>
          <MicSign size={28} />
        </button>
      )}
    </form>
  );
}

/* ───────── listening ───────── */

type Mode = "idle" | "listening" | "answering";

/** Listens in the same place where one types, so what is waiting stays in view above it. */
function VoiceBar() {
  const shop = useShop();
  const prefs = usePrefs();
  const { lang, w } = useWords();
  const { msgs, thinking } = useChat();
  const speaking = useSpeaking();
  const [mode, setMode] = useState<Mode>("idle");
  const [words, setWords] = useState("");
  const [err, setErr] = useState<HearError>();
  const [free, setFree] = useState(false);
  const [ear, setEar] = useState<LangCode>(prefs.reply === "auto" ? prefs.ui : prefs.reply);
  const stop = useRef<() => void>(undefined);
  const alive = useRef(true);
  const main = useRef<HTMLButtonElement>(null);
  const misses = useRef(0);
  const latest = msgs[msgs.length - 1];

  const hear = useCallback(() => {
    if (!alive.current) return;
    setErr(undefined);
    setWords("");
    setMode("listening");
    stop.current = listen(ear, {
      words: (x) => alive.current && setWords(x),
      end: (x, e) => {
        if (!alive.current) return;
        if (x) {
          misses.current = 0;
          setMode("answering");
          void send(x, "voice");
        } else {
          misses.current++;
          setMode("idle");
          setErr(e);
        }
      },
    });
  }, [ear]);

  // Once Galla has spoken: listen again if something is open, or if it was asked to stay; else make room.
  const again = useRef<() => void>(() => {});
  again.current = () => {
    if (!alive.current) return;
    const a = latest?.from === "galla" ? latest : undefined;
    // "Kaun se Sharma ji?" waits for an answer as much as "likh doon?" does.
    const open = a?.state === "waiting" || !!a?.answer.await || !!a?.answer.cards.some((c) => c.kind === "choose" || (c.kind === "sheet" && c.lines.some((x) => !x.drafts.length))) || free;
    if (open && misses.current < 2 && CAN_LISTEN) window.setTimeout(hear, 180);
    else if (!open && !err) closeSheet();
    else setMode("idle");
  };

  useEffect(() => {
    alive.current = true;
    warmAi();
    onSpoken(() => window.setTimeout(() => again.current(), 60));
    main.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && closeSheet();
    window.addEventListener("keydown", key);
    return () => {
      alive.current = false;
      onSpoken(undefined);
      stopSpeaking();
      window.removeEventListener("keydown", key);
    };
  }, []);

  // Listening starts by itself, and a change of language takes effect at once.
  useEffect(() => {
    hear();
    return stopListening;
  }, [ear]);

  const tap = () => {
    if (mode === "listening") return stop.current?.();
    stopSpeaking();
    misses.current = 0;
    hear();
  };

  const listening = mode === "listening";
  const problem = err === "blocked" ? w(window.isSecureContext ? "mic_blocked" : "mic_https") : err === "none" ? w("mic_none") : err === "network" ? w("mic_net") : err === "silent" ? w("heard_nothing") : undefined;
  const state = listening ? w("listening") : speaking ? w("tap_interrupt") : thinking ? w("thinking") : w("tap_speak");
  const tips = !msgs.length || (problem && !listening) ? openers(shop, isFull(ear) ? ear : lang, role()).slice(0, 2) : [];

  return (
    <section className="voice" data-mode={speaking ? "speaking" : mode} aria-label={w("speak")}>
      <div className="voice-top">
        <p className="voice-state">{state}</p>
        <button type="button" className="icon-b" onClick={closeSheet} aria-label={w("close")}>
          <CloseSign size={21} />
        </button>
      </div>
      <div className="voice-mid" aria-live="polite">
        {listening && words ? (
          <p className="voice-heard" lang={htmlLang(ear as FullLang)}>
            {words}
          </p>
        ) : problem && !listening ? (
          <p className="voice-problem">{problem}</p>
        ) : tips.length > 0 ? (
          <div className="voice-try">
            <p>{w("say_like")}</p>
            {tips.map((q) => (
              <button key={q} type="button" onClick={() => (stopListening(), setMode("answering"), void send(q, "voice"))}>
                {q}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="voice-foot">
        <select className="voice-lang" value={isFull(ear) ? ear : "en"} aria-label={w("language")} onChange={(e) => setEar(e.target.value as FullLang)}>
          {LANG_LIST.map((l) => (
            <option key={l.id} value={l.id}>
              {l.own}
            </option>
          ))}
        </select>
        <button type="button" className="voice-free" role="checkbox" aria-checked={free} onClick={() => setFree(!free)}>
          <span className="tick" aria-hidden="true">
            {free && <TickSign size={17} />}
          </span>
          {w("hands_free")}
        </button>
        <button ref={main} type="button" className="voice-main" onClick={tap} disabled={!CAN_LISTEN}>
          {!listening && <MicSign size={24} />}
          {listening ? w("done") : w("speak")}
        </button>
      </div>
    </section>
  );
}
