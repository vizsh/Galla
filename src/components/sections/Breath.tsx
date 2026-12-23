import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useBrain, type Answer, type SheetLine } from "@/lib/brain";
import { appUrl } from "@/lib/cta";
import type { FullLang } from "@/app/data/types.ts";
import { useReduced } from "../state";

const LANGS: { id: FullLang; name: string; code: string; text: string }[] = [
  { id: "hinglish", name: "Hinglish", code: "hi-Latn", text: "Aaj galle mein 8400 hai, Sharma ji 250 udhaar, Maggi khatam, light bill 900 diya, Raju ko 500 advance" },
  { id: "hi", name: "हिंदी", code: "hi", text: "आज गल्ले में 8400 हैं, शर्मा जी 250 उधार, मैगी ख़त्म, बिजली का बिल 900 दिया, राजू को 500 एडवांस" },
  { id: "mr", name: "मराठी", code: "mr", text: "आज गल्ल्यात 8400 आहेत, शर्माजी 250 उधारी, मॅगी संपली, लाईट बिल 900 भरलं, राजूला 500 आगाऊ दिले" },
  { id: "gu", name: "ગુજરાતી", code: "gu", text: "આજે ગલ્લામાં 8400 છે, શર્માજી 250 ઉધાર, મેગી ખલાસ, લાઇટ બિલ 900 આપ્યું, રાજુને 500 એડવાન્સ" },
  { id: "en", name: "English", code: "en", text: "8400 in the cash box today, Sharma ji took 250 on credit, Maggi is finished, paid 900 for the light bill, gave Raju 500 advance" },
];

type Line = Pick<SheetLine, "key" | "said" | "label" | "sub" | "value" | "need"> & { ready: boolean };

/** Whatever was said, as lines of the khata. */
function linesIn(a: Answer | undefined, text: string): Line[] {
  if (!a?.pending) return [];
  const sheet = a.cards.find((c) => c.kind === "sheet");
  if (sheet?.kind === "sheet") return sheet.lines.map((l) => ({ ...l, ready: l.drafts.length > 0 }));
  const one = a.cards.find((c) => c.kind === "confirm");
  const row = one?.kind === "confirm" ? one.rows[0] : undefined;
  return [{ key: a.intent, said: text, label: row?.label ?? a.text, sub: row?.sub, value: row?.value, ready: true }];
}

/** The sentence again, underneath the one being typed, with each part that became a line underlined. */
function painted(text: string, lines: Line[]): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const l of lines) {
    const said = l.said.replace(/[,;.\s]+$/, "");
    const i = said ? text.indexOf(said, at) : -1;
    if (i < 0) continue;
    if (i > at) out.push(text.slice(at, i));
    out.push(
      <mark key={l.key} data-need={!l.ready || undefined}>
        {said}
      </mark>,
    );
    at = i + said.length;
  }
  out.push(text.slice(at));
  return out;
}

/** The end of the day, in one sentence. Edit it: the real reader works on every change. */
export function Breath() {
  const box = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const brain = useBrain(box);
  const still = useReduced();
  const [lang, setLang] = useState(LANGS[0]);
  const [text, setText] = useState(LANGS[0].text);
  const [heard, setHeard] = useState(text);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setHeard(text), 140);
    return () => window.clearTimeout(id);
  }, [text]);

  const answer = useMemo(() => (brain && heard.trim() ? brain.ask(heard.slice(0, 400), lang.id) : undefined), [brain, heard, lang]);
  const lines = useMemo(() => linesIn(answer, heard), [answer, heard]);
  const ready = lines.filter((l) => l.ready).length;

  const speak = (l: (typeof LANGS)[number]) => {
    setLang(l);
    setText(l.text);
    setHeard(l.text);
    setDone(false);
  };

  return (
    <section id="breath" ref={box} className="breath" aria-labelledby="breath-title">
      <div className="wrap breath-in">
        <div className="breath-say">
          <h2 id="breath-title" className="h2">
            Say the whole day in one breath
          </h2>
          <p className="lead">Change any word. The khata page is written by the same reader that runs in the app.</p>

          <div className="breath-langs" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button key={l.id} type="button" lang={l.code} aria-pressed={l.id === lang.id} onClick={() => speak(l)}>
                {l.name}
              </button>
            ))}
          </div>

          <div className="breath-box" lang={lang.code} onClick={() => field.current?.focus()}>
            <div className="breath-ink" aria-hidden="true">
              {painted(text, text === heard ? lines : [])}
              {/* A last empty line still takes up its height. */}
              {"\u200b"}
            </div>
            <textarea
              ref={field}
              value={text}
              maxLength={400}
              rows={1}
              spellCheck={false}
              aria-label="What happened today, in your own words"
              onChange={(e) => {
                setText(e.target.value);
                setDone(false);
              }}
            />
          </div>

          <div className="breath-more">
            <a className="btn btn-quiet" href={`${appUrl()}#/chat/~voice`}>
              Say it aloud in the app
            </a>
            {text !== lang.text && (
              <button type="button" className="breath-reset" onClick={() => speak(lang)}>
                Back to the sample
              </button>
            )}
          </div>
        </div>

        <div className="page">
          <p className="page-head" lang={lang.code}>
            {!brain ? "…" : answer ? answer.text : "Type what happened today."}
          </p>
          <ul className="page-rows" lang={lang.code}>
            <AnimatePresence initial={false} mode="popLayout">
              {lines.map((l) => (
                <motion.li
                  key={l.key}
                  layout={still ? false : "position"}
                  initial={still ? false : { opacity: 0, x: -26 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={still ? undefined : { opacity: 0, x: 18, transition: { duration: 0.16 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  data-need={!l.ready || undefined}
                >
                  <span className="page-what">
                    <b>{l.label}</b>
                    <small>{l.ready ? l.sub : l.need}</small>
                  </span>
                  {l.value && <span className="page-num">{l.value}</span>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="page-foot">
            {ready > 0 && (
              <button type="button" className="btn btn-ink" disabled={done} onClick={() => setDone(true)}>
                {done ? "Written" : "Haan"}
              </button>
            )}
            <span className="page-note">{done ? `${ready} ${ready === 1 ? "entry" : "entries"}, one tap.` : ready > 0 ? "Nothing is written until you say so." : ""}</span>
          </div>
          <AnimatePresence>
            {done && (
              <motion.span className="likha" lang="hi" aria-hidden="true" initial={still ? false : { scale: 2.1, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: -13 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ type: "spring", stiffness: 520, damping: 26 }}>
                लिख दिया
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
