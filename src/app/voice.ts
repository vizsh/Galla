/* Listening and speaking, with the browser's own speech services.
   Hinglish is spoken from Hindi text by a Hindi voice, so it sounds like a person and not like English. */
import { useSyncExternalStore } from "react";
import { readableByHindi } from "./brain/format.ts";
import type { FullLang, LangCode } from "./data/types.ts";

/* ───────── types the DOM library doesn't have ───────── */

type RecResult = { readonly length: number; readonly isFinal: boolean; [i: number]: { transcript: string; confidence: number } };
type RecEvent = { resultIndex: number; results: { readonly length: number; [i: number]: RecResult } };
type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
};
type RecCtor = new () => Rec;

const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
export const CAN_LISTEN = !!Recognition;
export const CAN_SPEAK = "speechSynthesis" in window;

const LOCALE: Record<LangCode, string> = {
  en: "en-IN", hi: "hi-IN", hinglish: "hi-IN", mr: "mr-IN", gu: "gu-IN", ta: "ta-IN", te: "te-IN", bn: "bn-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN",
};

/* ───────── listening ───────── */

export type HearError = "blocked" | "none" | "network" | "silent";
export type Hear = { words: (text: string, final: boolean) => void; end: (text: string, err?: HearError) => void; started?: () => void };

/** The one session that may be listening. Dropping it means nothing it still says is delivered. */
let session: { drop: () => void } | undefined;
export const stopListening = () => {
  const x = session;
  session = undefined;
  x?.drop();
};

/* A whole day told in one go has pauses in it, so Galla decides when the owner has finished, not the browser.
   Chrome on Android repeats itself when it listens on, so there each sentence is heard on its own. */
const LISTENS_ON = !/android/i.test(navigator.userAgent);
/** A yes is answered at once; the longer the telling, the more time to think of the next thing. */
const patience = (text: string, final: boolean) => {
  const n = text.trim().split(/\s+/).length;
  return n <= 2 && final ? 650 : n <= 6 ? 1500 : 2600;
};

/** Listen until the owner has finished. Returns a way to stop early and keep what was heard. */
export function listen(lang: LangCode, cb: Hear): () => void {
  if (!Recognition) {
    cb.end("", "none");
    return () => {};
  }
  stopSpeaking();
  stopListening();
  const r = new Recognition();
  r.lang = LOCALE[lang];
  r.interimResults = true;
  r.continuous = LISTENS_ON;
  r.maxAlternatives = 1;
  let text = "";
  let err: HearError | undefined;
  let over = false;
  let quiet = 0;
  const mine = {
    drop: () => {
      over = true;
      window.clearTimeout(limit);
      window.clearTimeout(quiet);
      r.abort();
    },
  };
  session = mine;
  const finish = () => {
    if (over) return;
    over = true;
    window.clearTimeout(limit);
    window.clearTimeout(quiet);
    if (session === mine) session = undefined;
    cb.end(text.trim(), text.trim() ? undefined : (err ?? "silent"));
  };
  // Some phones never say that they stopped listening.
  const limit = window.setTimeout(() => {
    r.abort();
    finish();
  }, LISTENS_ON ? 60_000 : 25_000);
  const stopSoon = (ms: number) => {
    if (!LISTENS_ON) return;
    window.clearTimeout(quiet);
    quiet = window.setTimeout(() => {
      try {
        r.stop();
      } catch {
        finish();
      }
    }, ms);
  };
  // Nothing at all for a while: give the microphone back.
  stopSoon(8000);
  r.onspeechstart = () => !over && cb.started?.();
  r.onresult = (e) => {
    if (over) return;
    let said = "";
    let final = true;
    for (let i = 0; i < e.results.length; i++) {
      said += e.results[i][0].transcript;
      final &&= e.results[i].isFinal;
    }
    text = said;
    cb.words(said, final);
    stopSoon(patience(said, final));
  };
  r.onerror = (e) => {
    err = e.error === "not-allowed" || e.error === "service-not-allowed" ? "blocked" : e.error === "network" ? "network" : e.error === "audio-capture" ? "none" : "silent";
  };
  r.onend = finish;
  try {
    r.start();
  } catch {
    err = "silent";
    finish();
  }
  return () => {
    // Keep what was heard so far; the end event delivers it.
    try {
      r.stop();
    } catch {
      finish();
    }
  };
}

/* ───────── voices ───────── */

let voices: SpeechSynthesisVoice[] = CAN_SPEAK ? speechSynthesis.getVoices() : [];
const watchers = new Set<() => void>();
if (CAN_SPEAK) {
  speechSynthesis.addEventListener?.("voiceschanged", () => {
    voices = speechSynthesis.getVoices();
    watchers.forEach((f) => f());
  });
}
export const useVoices = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => void watchers.delete(f);
    },
    () => voices,
  );

/** Natural voices first, then the ones made for India, then anything. */
function score(v: SpeechSynthesisVoice): number {
  const n = v.name.toLowerCase();
  let s = 0;
  if (/natural|neural|wavenet|premium|enhanced/.test(n)) s += 6;
  if (/google/.test(n)) s += 4;
  if (/swara|madhur|neerja|prabhat|aarohi|manohar|dhwani|niranjan|lekha|rishi|veena/.test(n)) s += 3;
  if (/compact|espeak/.test(n)) s -= 4;
  if (v.localService) s += 1;
  return s;
}
const tag = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
const best = (want: string) => voices.filter((v) => tag(v) === want.toLowerCase() || tag(v).startsWith(want.slice(0, 2).toLowerCase() + "-") && want.slice(0, 2) !== "en").sort((a, b) => score(b) - score(a))[0];

export type Speaker = { voice?: SpeechSynthesisVoice; /** Stands in for a missing voice. */ stand?: "hi" };

/** The voice for a language. With none for Marathi or Gujarati, the Hindi voice reads the same words. */
export function speakerFor(lang: LangCode): Speaker {
  const own = best(LOCALE[lang]);
  if (own) return { voice: own };
  if (lang === "mr" || lang === "gu") {
    const hi = best("hi-IN");
    if (hi) return { voice: hi, stand: "hi" };
  }
  if (lang === "en") return { voice: voices.filter((v) => tag(v).startsWith("en-")).sort((a, b) => score(b) - score(a))[0] };
  return {};
}

/* ───────── speaking ───────── */

let speaking = false;
let turn = 0;
const speakWatchers = new Set<() => void>();
const setSpeaking = (on: boolean) => {
  if (speaking === on) return;
  speaking = on;
  speakWatchers.forEach((f) => f());
};
export const useSpeaking = () =>
  useSyncExternalStore(
    (f) => {
      speakWatchers.add(f);
      return () => void speakWatchers.delete(f);
    },
    () => speaking,
  );

export function stopSpeaking() {
  turn++;
  if (CAN_SPEAK) speechSynthesis.cancel();
  setSpeaking(false);
}

/** Say it. Long answers go sentence by sentence: Chrome cuts a long one off, and stopping is instant. */
export function speak(text: string, lang: LangCode, speed = 1, done?: () => void): boolean {
  const { voice, stand } = speakerFor(lang);
  if (!CAN_SPEAK || !voice || !text.trim()) {
    done?.();
    return false;
  }
  stopSpeaking();
  const mine = ++turn;
  const say = stand ? readableByHindi(text) : text;
  const parts = say.match(/(?:[^.!?।]|\.(?=\d))+[.!?।]*\s*/g)?.map((x) => x.trim()).filter(Boolean) ?? [say];
  setSpeaking(true);
  const next = (i: number) => {
    if (mine !== turn) return;
    if (i >= parts.length) {
      setSpeaking(false);
      done?.();
      return;
    }
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = Math.min(1.5, Math.max(0.6, speed * (lang === "en" ? 0.98 : 0.96)));
    u.pitch = 1;
    u.onend = () => next(i + 1);
    u.onerror = () => next(i + 1);
    speechSynthesis.speak(u);
  };
  next(0);
  return true;
}

export const SAMPLE_LINE: Record<FullLang, string> = {
  en: "Namaste! Today's sales are 8 thousand 4 hundred rupees.",
  hi: "नमस्ते! आज की बिक्री 8 हज़ार 400 रुपये है।",
  hinglish: "नमस्ते! आज की बिक्री 8 हज़ार 400 रुपये है।",
  mr: "नमस्कार! आजची विक्री 8 हजार 400 रुपये आहे.",
  gu: "નમસ્તે! આજનું વેચાણ 8 હજાર 400 રૂપિયા છે.",
};
