/* The intent model: one weight per word pattern and intent, added up. Small enough to run
   in a fraction of a millisecond on any phone. The weights come from `npm run train` and load on their own,
   after the screen is up: until then the rules answer alone. */
import type { IntentId } from "./nlu.ts";
import { features } from "./features.ts";

const table = new Map<string, Int16Array>(); // [class, weight, class, weight …]
let vocab: Set<string> | undefined;
let names: string[] = [];
let unit = 1;

/** Read a set of weights; the trainer calls this to check what it is about to save. */
export function use(classes: string[], scale: number, weights: string) {
  names = classes;
  unit = scale;
  table.clear();
  vocab = new Set();
  for (const line of weights.split("\n")) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const name = line.slice(0, tab);
    const w = new Int16Array(line.length - tab - 1);
    for (let i = 0; i < w.length; i += 2) {
      w[i] = line.charCodeAt(tab + 1 + i) - 48;
      w[i + 1] = line.charCodeAt(tab + 2 + i) - 80;
    }
    table.set(name, w);
    if (!/[ *#+]/.test(name)) vocab.add(name);
  }
}
let coming: Promise<boolean> | undefined;
/** Fetch the weights once. False if they can't be had now; the next call tries again. */
export function learn(): Promise<boolean> {
  return (coming ??= import("./weights.ts").then(
    (m) => {
      if (!vocab) use(m.CLASSES, m.SCALE, m.WEIGHTS);
      return true;
    },
    () => {
      coming = undefined;
      return false;
    },
  ));
}

export type Guess = { intent: IntentId; p: number };

/** Every intent with its probability, best first. */
export function classify(mask: string[]): Guess[] {
  if (!vocab) return [];
  const words = vocab;
  const known = mask.map((w) => (words.has(w) ? w : "UNK"));
  const score = new Float64Array(names.length);
  const fs = features(known);
  const norm = 1 / Math.sqrt(fs.length);
  for (const f of fs) {
    const w = table.get(f);
    if (w) for (let i = 0; i < w.length; i += 2) score[w[i]] += w[i + 1] * unit * norm;
  }
  const max = Math.max(...score);
  let sum = 0;
  for (let i = 0; i < score.length; i++) sum += score[i] = Math.exp(score[i] - max);
  return names.map((intent, i) => ({ intent: intent as IntentId, p: score[i] / sum })).sort((a, b) => b.p - a.p);
}

/** How many of the words the model has met before, 0 to 1. */
export function familiar(mask: string[]): number {
  if (!vocab || !mask.length) return 0;
  const words = vocab;
  return mask.filter((w) => words.has(w)).length / mask.length;
}
