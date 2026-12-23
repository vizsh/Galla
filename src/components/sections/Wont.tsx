import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useBrain } from "@/lib/brain";
import type { FullLang } from "@/app/data/types.ts";
import { useReduced } from "../state";
import { Segmented } from "../Segmented";

const LINES: Record<"en" | "hinglish", string[]> = {
  en: [
    "Send a reminder to everyone who owes me",
    "What did I sell for cash today?",
    "He wants my UPI PIN to send me money",
    "Unfreeze my bank account",
    "I need a loan of 50000",
    "How much GST do I have to pay?",
  ],
  hinglish: [
    "Sabko udhaar ka reminder bhej do",
    "Aaj cash mein kya kya bika?",
    "PIN daalne ko bol raha hai paise lene ke liye",
    "Mera account unfreeze karo",
    "Mujhe 50000 ka loan chahiye",
    "GST kitna bharna hai?",
  ],
};

/** Things people will ask for that Galla must not do. Press one: the app's own answer comes back. */
export function Wont() {
  const box = useRef<HTMLElement>(null);
  const brain = useBrain(box);
  const still = useReduced();
  const [lang, setLang] = useState<"en" | "hinglish">("en");
  const [open, setOpen] = useState(0);
  const [writing, setWriting] = useState(false);
  const answers = useMemo(() => (brain ? LINES[lang].map((q) => brain.ask(q, lang as FullLang).text) : undefined), [brain, lang]);

  // A moment to read the question before the answer lands.
  useEffect(() => {
    if (!writing) return;
    const id = window.setTimeout(() => setWriting(false), 420);
    return () => window.clearTimeout(id);
  }, [writing, open]);

  return (
    <section id="wont" ref={box} className="wont" aria-labelledby="wont-title">
      <div className="wrap wont-in">
        <div className="wont-copy">
          <h2 id="wont-title" className="h2">
            Ask it for something it shouldn't do
          </h2>
          <p className="lead">Press a line. These answers are live too.</p>
          <p className="wont-rule">
            Every total, forecast and warning is worked out by code you can check. A language model may help Galla
            understand a sentence. It never supplies a number.
          </p>
          <Segmented
            label="Language"
            value={lang}
            onChange={setLang}
            options={[
              { value: "en", label: "English" },
              { value: "hinglish", label: "Hinglish" },
            ]}
          />
        </div>

        <div className="chat">
          <p className="chat-top">Shree Ganesh Kirana</p>
          <ul lang={lang === "en" ? "en" : "hi-Latn"}>
          {LINES[lang].map((q, i) => (
            <li key={i} data-open={i === open || undefined}>
              <button
                type="button"
                className="chat-you"
                aria-expanded={i === open}
                onClick={() => {
                  if (i === open) return;
                  setOpen(i);
                  setWriting(!still);
                }}
              >
                {q}
              </button>
              <AnimatePresence initial={false}>
                {i === open && (
                  <motion.div
                    className="chat-room"
                    initial={still ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={still ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="chat-galla" aria-live="polite">
                      {!answers || writing ? <span className="chat-wait">{lang === "en" ? "One moment" : "Ek pal"}</span> : answers[i]}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
