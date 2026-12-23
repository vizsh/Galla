/* The shape of every reply: a headline, one or two cards, where the numbers came from, and what to ask next. */
import type { Draft } from "../data/ledger.ts";
import type { LangCode, PayMode } from "../data/types.ts";
import type { Await, IntentId, ItemRef } from "./nlu.ts";

export type Tone = "good" | "warn" | "bad" | "muted";

export type Row = {
  label: string;
  value?: string;
  sub?: string;
  tone?: Tone;
  /** What tapping the row asks. */
  ask?: string;
  /** What ticking the row off saves, at once and with an undo. */
  tick?: Draft[];
};

/** `ends`: the first and the last day, where there are too many bars to name each one. */
export type Bars = { label: string; items: { label: string; value: number; text: string; now?: boolean }[]; ends?: [string, string] };

export type Card =
  | { kind: "stat"; label: string; value: string; delta?: { up: boolean; text: string }; split?: { key: PayMode; label: string; value: string; share: number }[]; bars?: Bars }
  | { kind: "rows"; title?: string; rows: Row[]; more?: string }
  | { kind: "stock"; name: string; qty: string; days: number | null; horizon: number; lasts: string; visit: string; tone: Tone }
  | { kind: "reorder"; title: string; when: string; lines: { itemId: string; name: string; qty: string; units: number; cost: string; tone?: Tone }[]; total: string; more?: string; approved: boolean }
  | { kind: "payment"; id: string; amount: string; payer: string; when: string; level: "normal" | "check" | "stop"; levelText: string; reasons: { text: string; hit: boolean }[]; checked: boolean }
  | { kind: "draft"; to: string; body: string }
  | { kind: "packing"; lines: { name: string; qty: string; amount: string; tone?: Tone; note?: string }[]; total: string }
  | { kind: "decisions"; items: DecisionView[] }
  | { kind: "confirm"; rows: Row[] }
  | { kind: "choose"; word?: string; options: Choice[]; none?: string }
  | { kind: "examples"; items: string[] }
  /** A sum the way it is done on paper: the parts, a line, the result, and the notes to hand back. */
  | { kind: "slip"; rows: Row[]; total: { label: string; value: string; tone?: Tone }; notes?: [note: number, count: number][] }
  /** Several entries from one breath, each on its own line. */
  | { kind: "sheet"; lines: SheetLine[]; ways?: { given: string; paid: string } };

/** One line of a sheet: an entry ready to save, or a part that still needs a word. */
export type SheetLine = {
  key: string;
  intent: IntentId;
  /** The owner's own words for this part. */
  said: string;
  label: string;
  sub?: string;
  value?: string;
  /** Empty while something is missing. */
  drafts: Draft[];
  /** What is missing, and what it may be. */
  need?: string;
  options?: Choice[];
  /** The line, or what it still needs, for a voice that reads another script than the screen. */
  aloud?: string;
  customer?: string;
  newName?: string;
  items?: ItemRef[];
  amount?: number;
};

export type DecisionView = { id: string; kind: "stock" | "regular" | "udhaar" | "payment" | "season" | "match" | "note" | "owe" | "expiry"; title: string; detail: string; ask: string; askText: string; /** What marking it done saves, when that is more than "done". */ tick?: Draft[] };

export type Choice = {
  label: string;
  /** Text to send when picked. */
  say?: string;
  /** Or: teach the shop this word, then answer the original question. */
  learn?: { word: string; itemId?: string; customerId?: string; then: string };
  /** Or: this is who was meant, somebody on the list or somebody new. `then` is what was said, `wait` the question it answered. */
  is?: { id?: string; name?: string; then: string; wait?: Await };
  /** Or: this is what the last sentence meant; remember it for next time, then send `say`. */
  teach?: { mask: string; intent: string };
  /** It puts something new on the list. */
  plus?: boolean;
  /** Other words for the same: "bikri" for a sale. */
  also?: string;
  /** Or: whose delivery it was, and whether it is paid. `then` is what was said; only this was missing from it. */
  bill?: { then: string; supplier: string; way?: "given" | "paid" };
  /** Money still to be paid, or paid already: "udhaar par", "paise de diye". */
  way?: "given" | "paid";
  /** The goods it stands for, so "chhota wala" can be told from "bada wala". */
  item?: string;
};

export type Source = { label: string; rows: Row[]; more?: string };
export type Why = { /** Phrase key, so the voice can say it in its own language. */ key: string; text: string; rows: Row[]; sources: Source[] };

/** A change waiting for "haan". Nothing reaches the ledger before that. */
export type Pending = {
  intent: IntentId;
  drafts: Draft[];
  yes: string;
  no: string;
  customer?: string;
  newName?: string;
  items?: ItemRef[];
  mode?: PayMode;
  /** Nothing to agree to (a reminder, a date): save it straight away, with an undo. */
  auto?: boolean;
  /** The lines it is made of, when it came from more than one thing said. */
  lines?: SheetLine[];
  /** For the message after saving. */
  note?: Record<string, string>;
  /** Asked before these goods were on the list, and answered once they are. */
  then?: string;
};

export type Effect =
  | { type: "commit" }
  | { type: "discard" }
  | { type: "lang"; lang: LangCode }
  | { type: "speed"; dir: "slower" | "faster" }
  | { type: "voice"; on: boolean };

export type Answer = {
  lang: LangCode;
  intent: IntentId;
  confidence: number;
  text: string;
  speak: string;
  cards: Card[];
  why?: Why;
  followups: string[];
  pending?: Pending;
  await?: Await;
  effect?: Effect;
  /** A word or a way of asking that this reply has taught the shop: saved without asking. */
  learns?: Draft[];
  /** The raw numbers behind the text, for the tests. */
  facts: Record<string, number>;
};
