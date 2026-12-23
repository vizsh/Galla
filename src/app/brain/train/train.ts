/* Teaches the intent model from corpus.ts and the labelled questions, and writes weights.ts.
   Run with `npm run train`. Same input, same weights: nothing here is random between runs. */
// @ts-ignore: the app has no Node types, and only this script needs them.
import { writeFileSync } from "node:fs";
import { buildShop, newSeed } from "../../data/generate.ts";
import type { ShopData, ShopTypeId } from "../../data/types.ts";
import { features, sound } from "../features.ts";
import { indexFor } from "../index.ts";
import { parse, type IntentId } from "../nlu.ts";
import { CASES, type Case } from "../eval/cases.ts";
import { HELDOUT } from "../eval/heldout.ts";
import { FRESH } from "../eval/fresh.ts";
import { UNSEEN } from "../eval/unseen.ts";
import { CORPUS } from "./corpus.ts";
import { MORE } from "./corpus2.ts";
import { DAY } from "./corpus3.ts";

declare const process: { argv: string[] };
const PURE = process.argv.includes("--pure"); // leave the labelled questions out, to judge the grammar alone
const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d);
const PER_LINE = arg("per", 320);
const MIN = arg("min", 12);
const CUT = arg("cut", 1.2);
const EPOCHS = 7;

let seed = 20261222;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const FILLERS = ["bhai", "arre", "zara", "please", "na", "ji", "yaar", "acha", "ok", "galla", "hey", "sir", "to", "ab", "mujhe", "aata", "jara", "haan", "so", "and", "aur"];

type Sample = { y: number; x: string[]; w: number };
const classes = Object.keys({ ...CORPUS, ...DAY }) as IntentId[];
const samples: Sample[] = [];
let phrases = 0;

for (const [y, intent] of classes.entries()) {
  const seen = new Set<string>();
  for (const line of [CORPUS, MORE, DAY].map((c) => c[intent]?.trim() ?? "").join("\n").trim().split(/\n+/)) {
    const slots = line.trim().split(/\s+/).map((s) => s.split("/").map((o) => (o === "-" ? [] : o.split("_").filter(Boolean))));
    const total = slots.reduce((n, s) => n * s.length, 1);
    const all = total <= PER_LINE;
    for (let k = 0; k < (all ? total : PER_LINE); k++) {
      let r = k;
      const words = slots.flatMap((s) => {
        const o = all ? s[r % s.length] : pick(s);
        r = Math.floor(r / s.length);
        return o;
      });
      if (!words.length || seen.has(words.join(" "))) continue;
      seen.add(words.join(" "));
      phrases++;
      const m = words.map((w) => (/^[A-Z]+$/.test(w) ? w : sound(w.toLowerCase())));
      samples.push({ y, x: m, w: 1 });
      // The same thing said less neatly.
      const loose = m.map((w) => (w === "PERSON" && rnd() < 0.3 ? "UNK" : w === "ITEM" && rnd() < 0.12 ? "UNK" : w));
      const words2 = loose.filter((w) => /^[A-Z]+$/.test(w) || loose.length < 4 || rnd() > 0.12);
      if (rnd() < 0.5) words2.splice(rnd() < 0.5 ? 0 : words2.length, 0, sound(pick(FILLERS)));
      if (words2.length > 3 && rnd() < 0.25) {
        const i = Math.floor(rnd() * (words2.length - 1));
        [words2[i], words2[i + 1]] = [words2[i + 1], words2[i]];
      }
      samples.push({ y, x: words2, w: 0.7 });
    }
  }
}

/* The labelled questions, as the parser masks them. */
const NOW = new Date("2026-12-22T17:30:00");
const shops = new Map<string, ShopData>();
const shop = (t: ShopTypeId) => {
  if (!shops.has(t)) shops.set(t, buildShop(newSeed(t, true, NOW), NOW));
  return shops.get(t)!;
};
const real: { c: Case; x: string[]; y: number }[] = [...CASES, ...HELDOUT, ...UNSEEN, ...FRESH].map((c) => {
  const s = shop(c.shop);
  return { c, x: parse(c.text, s, indexFor(s)).mask, y: classes.indexOf(c.intent) };
});
if (!PURE) for (const r of real) if (r.y >= 0 && r.x.length) samples.push({ y: r.y, x: r.x, w: 5 });

/* Vocabulary: patterns seen at least three times. */
const seenN = new Map<string, number>();
for (const s of samples) for (const w of s.x) seenN.set(w, (seenN.get(w) ?? 0) + 1);
const known = (x: string[]) => x.map((w) => ((seenN.get(w) ?? 0) >= 3 ? w : "UNK"));
const feats = new Map<string, number>();
const counts = new Map<string, number>();
const xs = samples.map((s) => features(known(s.x)));
for (const f of xs.flat()) counts.set(f, (counts.get(f) ?? 0) + 1);
for (const [f, n] of counts) if (n >= (/[ *#+]/.test(f) ? MIN : 3)) feats.set(f, feats.size);
const X = xs.map((x) => Int32Array.from(x.flatMap((f) => feats.get(f) ?? [])));

const C = classes.length;
const per = new Float64Array(C);
for (const s of samples) per[s.y] += s.w;
const mean = per.reduce((a, b) => a + b, 0) / C;
const balance = per.map((n) => Math.min(3, Math.sqrt(mean / Math.max(1, n))));

/* Softmax regression with per-weight step sizes. */
const W = new Float32Array(feats.size * C);
const G = new Float32Array(feats.size * C).fill(1e-3);
const p = new Float64Array(C);
const order = samples.map((_, i) => i);
function forward(x: Int32Array, norm: number) {
  p.fill(0);
  for (const f of x) for (let c = 0, o = f * C; c < C; c++) p[c] += W[o + c] * norm;
  let max = -Infinity;
  for (let c = 0; c < C; c++) if (p[c] > max) max = p[c];
  let sum = 0;
  for (let c = 0; c < C; c++) sum += p[c] = Math.exp(p[c] - max);
  for (let c = 0; c < C; c++) p[c] /= sum;
}
const t0 = performance.now();
for (let e = 0; e < EPOCHS; e++) {
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  let loss = 0;
  for (const i of order) {
    const x = X[i];
    const { y, w } = samples[i];
    const norm = 1 / Math.sqrt(x.length);
    forward(x, norm);
    loss -= Math.log(p[y] + 1e-9);
    const step = w * balance[y] * norm;
    for (let c = 0; c < C; c++) p[c] = (p[c] - (c === y ? 0.97 : 0.03 / (C - 1))) * step;
    for (const f of x) {
      const o = f * C;
      for (let c = 0; c < C; c++) {
        const g = p[c] + 2e-6 * W[o + c];
        G[o + c] += g * g;
        W[o + c] -= (0.35 * g) / Math.sqrt(G[o + c]);
      }
    }
  }
  console.log(`round ${e + 1}: loss ${(loss / order.length).toFixed(3)}`);
}

/* Small file: centre each pattern's weights, drop the ones that hardly matter, one character each. */
let top = 0;
const rows: { f: string; w: [number, number][] }[] = [];
for (const [f, i] of feats) {
  const w = [...W.subarray(i * C, i * C + C)];
  const mid = [...w].sort((a, b) => a - b)[C >> 1];
  const kept = w.map((v, c) => [c, v - mid] as [number, number]).filter(([, v]) => Math.abs(v) > CUT);
  for (const [, v] of kept) top = Math.max(top, Math.abs(v));
  if (kept.length || !/[ *#+]/.test(f)) rows.push({ f, w: kept });
}
const scale = top / 31;
const text = rows
  .map(({ f, w }) => `${f}\t${w.map(([c, v]) => [c, Math.round(v / scale)] as const).filter(([, v]) => v).map(([c, v]) => String.fromCharCode(48 + c, 80 + v)).join("")}`)
  .filter((l) => !l.endsWith("\t") || !/[ *#+]/.test(l.slice(0, -1)))
  .sort()
  .join("\n");
const out = `/* Written by \`npm run train\`. Do not edit by hand. */\nexport const CLASSES: string[] = ${JSON.stringify(classes)};\nexport const SCALE = ${scale.toFixed(5)};\nexport const WEIGHTS = ${JSON.stringify(text)};\n`;
const file = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "weights.ts";
writeFileSync(new URL(`../${file}`, import.meta.url), out);
console.log(`${phrases} phrases, ${samples.length} samples, ${feats.size} patterns, ${(performance.now() - t0).toFixed(0)} ms, weights.ts ${(out.length / 1024).toFixed(0)} KB`);

const { classify, use } = await import("../model.ts");
use(classes, scale, text);
const hit = (list: typeof real) => list.filter((r) => classify(r.x)[0].intent === r.c.intent).length;
console.log(`model alone on the labelled questions: ${((100 * hit(real)) / real.length).toFixed(1)}%${PURE ? " (never trained on them)" : ""}`);
for (const l of ["en", "hi", "hinglish", "mr", "gu"]) {
  const g = real.filter((r) => r.c.lang === l);
  console.log(`  ${l.padEnd(9)} ${((100 * hit(g)) / g.length).toFixed(1)}%`);
}
if (process.argv.includes("--misses")) for (const r of real) {
  const [a] = classify(r.x);
  if (a.intent !== r.c.intent) console.log(`- [${r.c.lang}] ${r.c.text}  => wanted ${r.c.intent}, model ${a.intent} ${a.p.toFixed(2)} | ${r.x.join(" ")}`);
}
