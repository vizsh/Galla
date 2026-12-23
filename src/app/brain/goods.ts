/* Finding a shop's own goods. A pack item comes with the words people use for it. A name typed by the owner
   or read from Excel is all there is: "Pilot V5 Pen", "7Up 250 ml", "Natraj 621 HB". So any part of the name
   counts, in any order, the rarest part counts most, and digits in a name are not a quantity. */
import type { Item } from "../data/types.ts";
import { MONEY, NUMBER_WORDS, UNIT_WORDS } from "./lexicon.ts";
import { phon, tokenize } from "./text.ts";

type Part = {
  /** A code is said in pieces: "V5" → v, 5. */
  bits: string[];
  key: string;
  kind: "word" | "code" | "num" | "weak";
  at: number;
  /** What follows a number in the name: "172" pages, "0.5" mm. */
  after?: string;
  /** In brackets, or a price: only when it is said that way. */
  loose?: boolean;
  money?: boolean;
};
type Own = { id: string; worth: number; parts: Part[] };
export type OwnIndex = { items: Own[]; words: Map<string, { key: string; of: [number, Part][] }>; codes: [number, Part][] };

const DIGIT = /^\d/;

/** Colours, sizes and "number", as people say them for what the packet prints in English. */
const PRINTED: Record<string, string> = {};
for (const line of [
  "red lal laal लाल લાલ", "blue neela nila neeli nili नीला नीली निळा निळी વાદળી bhuri", "green hara hari हरा हरी हिरवा हिरवी લીલો લીલી", "black kala kaala kali kaali काला काली काळा काळी કાળો કાળી", "white safed safaid सफेद सफ़ेद पांढरा पांढरी સફેદ",
  "yellow peela pila peeli pili पीला पीली पिवळा पिवळी પીળો પીળી", "pink gulabi गुलाबी ગુલાબી", "brown bhura भूरा तपकिरी", "orange narangi नारंगी केशरी",
  "l large bada badi बड़ा बड़ी मोठा मोठी મોટો મોટી", "m medium मीडियम", "s small chhota chota chhoti choti छोटा छोटी लहान નાનો નાની", "no number num nambar numbar नंबर નંબર",
]) {
  const [to, ...from] = line.split(" ");
  for (const w of from) PRINTED[w.normalize("NFC")] = to;
}
const printed = (w: string) => PRINTED[w] ?? w;

const PART_OF: Record<string, number> = { half: 0.5, aadha: 0.5, adha: 0.5, aadhi: 0.5, आधा: 0.5, अर्धा: 0.5, અડધો: 0.5, quarter: 0.25, pav: 0.25, paav: 0.25, पाव: 0.25, pauna: 0.75, पौना: 0.75 };
/** "1/2", "0.5" and "half" are one size; so are "10" and "das". */
const valueOf = (w: string): number | undefined => {
  if (/^\d+(\.\d+)?$/.test(w)) return Number(w);
  const [, a, b] = /^(\d+)\/(\d+)$/.exec(w) ?? [];
  return b ? Number(a) / Number(b) : (PART_OF[w] ?? NUMBER_WORDS[w]?.v);
};

/** An English name written in Hindi or Gujarati letters: "पायलट" for Pilot, "साड़ी" for Saree. Vowels bend; consonants hold. */
function across(tok: string, key: string, word: string, wkey: string): number {
  if (tok.charCodeAt(0) >= 0x900 === word.charCodeAt(0) >= 0x900 || key.length < 3 || wkey.length < 3) return 0;
  if (key === wkey) return 0.93;
  const [a, b] = [key, wkey].map((k) => k.replace(/r/g, "d").replace(/y/g, ""));
  if (a === b) return 0.86;
  const frame = (k: string) => k.replace(/[aeiou]+/g, "a").replace(/a$/, "");
  return a.replace(/[aeiou]/g, "").length > 2 && frame(a) === frame(b) ? 0.84 : 0;
}

function nameParts(name: string, weak: (w: string) => boolean): Part[] {
  const out: Part[] = [];
  const add = (p: Omit<Part, "at" | "key">) => out.push({ ...p, key: p.kind === "word" ? phon(p.bits[0]) : "", at: out.length });
  let inside = 0;
  for (const [chunk] of name.toLowerCase().matchAll(/[()]|[\p{L}\p{M}\p{N}₹]+(?:[-./][\p{L}\p{M}\p{N}]+)*/gu)) {
    if (chunk === "(" || chunk === ")") {
      inside = Math.max(0, inside + (chunk === "(" ? 1 : -1));
      continue;
    }
    const t = tokenize(chunk);
    const digits = t.some((x) => DIGIT.test(x));
    const letters = t.some((x) => /^\p{L}/u.test(x));
    const money = t.some((x) => MONEY.has(x));
    // "3M Scotch Brite" opens with a code; "Cable 3m" ends with a length.
    // "50-50 Maska Chaska": a name made of digits.
    const twin = digits && !letters && t.length > 1 && !inside && /-/.test(chunk);
    const size = digits && letters && t.length === 2 && DIGIT.test(t[0]) && (money || (!!UNIT_WORDS[t[1]] && out.length > 0));
    if ((digits && letters && !size) || twin) add({ bits: t, kind: "code" });
    else if (digits) for (const x of t) add({ bits: [x], kind: DIGIT.test(x) ? "num" : "weak", loose: inside > 0, money: money || undefined });
    else if (t.length > 1 && t.some((x) => x.length === 1)) add({ bits: t, kind: "code" });
    else for (const x of t) add({ bits: [x], kind: weak(x) ? "weak" : "word" });
  }
  for (const p of out) if (p.kind === "num") p.after = out[p.at + 1]?.bits[0];
  // "Good Day", "Box": nothing but everyday words, so they have to do.
  if (!out.some((p) => p.kind === "word" || p.kind === "code")) for (const p of out) if (p.kind === "weak" && p.bits[0].length > 1) p.kind = out.length > 1 ? "weak" : "word";
  return out;
}

export function ownIndex(items: Item[], weak: (w: string) => boolean): OwnIndex {
  const own: OwnIndex = { items: items.map((i) => ({ id: i.id, worth: i.rate * i.price, parts: nameParts(i.name, weak) })), words: new Map(), codes: [] };
  own.items.forEach((o, k) => {
    for (const p of o.parts) {
      if (p.kind === "code") own.codes.push([k, p]);
      if (p.kind !== "word") continue;
      const w = own.words.get(p.bits[0]) ?? { key: p.key, of: [] };
      w.of.push([k, p]);
      own.words.set(p.bits[0], w);
    }
  });
  return own;
}

const LINK = new Set(["ka", "ki", "ke", "wala", "wali", "wale", "का", "की", "के", "वाला", "वाली", "वाले", "चा", "ची", "चे", "નું", "ની", "ના", "વાળું", "વાળી"]);
/** After these, a number beside a name is how many. */
const DOING = /^(aaya|aaye|aayi|aa|bacha|bache|bachi|bika|bike|biki|becha|beche|sold|came|received|left|khatam|laya|laaye|mangao|bhejo|daal|आया|आए|आई|बचा|बचे|बची|बिका|बिके|आले|आली|शिल्लक|विकले|આવ્યા|બચ્યા|વેચાયા)$/;

export type OwnHit = { id: string; worth: number; start: number; end: number; score: number };

export function ownHits(
  toks: string[],
  keys: string[],
  own: OwnIndex,
  tools: { score: (tok: string, key: string, word: string, wkey: string) => number; one: (w: string) => string; skip: (i: number) => boolean; cue: (w: string) => boolean; asks: boolean; price: boolean },
): OwnHit[] {
  type Mark = { p: Part; w: number; m: number };
  const found = new Map<number, Map<number, Mark>>();
  const mark = (item: number, at: number, x: Mark) => {
    const m = found.get(item) ?? new Map<number, Mark>();
    if ((m.get(at)?.w ?? 0) < x.w) m.set(at, x);
    found.set(item, m);
  };
  const rare = (n: number) => Math.max(0.3, Math.log((own.items.length + 1) / (n + 0.5)));
  toks.forEach((t, i) => {
    if (DIGIT.test(t) || tools.skip(i)) return;
    for (const [word, { key, of }] of own.words) {
      const m = word === printed(t) ? 0.95 : Math.max(tools.score(t, keys[i], word, key), across(t, keys[i], word, key));
      if (m >= 0.8) for (const [k, p] of of) mark(k, i, { p, w: rare(of.length) * m, m });
    }
  });
  for (const [k, p] of own.codes) {
    for (let i = 0; i < toks.length; i++) {
      // All of "fx 991 ex", or a telling piece of it: "fx 991", "991".
      let n = 0;
      let from = 0;
      for (let b = 0; b < p.bits.length; b++) {
        let run = 0;
        while (b + run < p.bits.length && toks[i + run] === p.bits[b + run]) run++;
        if (run > n) [n, from] = [run, b];
      }
      if (!n || (n === 1 && !/^(\d{3,}|0\d+|\p{L}{3,})$/u.test(p.bits[from]))) continue;
      if (n === 1 && tools.skip(i)) continue;
      const w = (rare(1) * n) / p.bits.length;
      for (let r = 0; r < n; r++) mark(k, i + r, { p, w: w / n, m: 1 });
    }
  }

  const all: { k: number; start: number; end: number; w: number; m: number }[] = [];
  const same = (a: string, b: string) => a === b || printed(a) === printed(b) || tools.one(a) === tools.one(b) || (!!UNIT_WORDS[a] && UNIT_WORDS[a].unit === UNIT_WORDS[b]?.unit);
  for (const [k, marks] of found) {
    const { parts } = own.items[k];
    const done = new Set<number>();
    for (const seed of [...marks.keys()].sort((a, b) => a - b)) {
      if (done.has(seed)) continue;
      let [a, z] = [seed, seed + 1];
      let [lo, hi] = [marks.get(seed)!.p.at, marks.get(seed)!.p.at];
      let w = marks.get(seed)!.w;
      const ms = [marks.get(seed)!.m];
      const take = (i: number) => {
        const x = marks.get(i)!;
        w += x.w;
        ms.push(x.m);
        [lo, hi] = [Math.min(lo, x.p.at), Math.max(hi, x.p.at)];
      };
      const number = (i: number, side: "left" | "right") => {
        const v = toks[i] === undefined ? undefined : valueOf(toks[i]);
        const p = v === undefined ? undefined : parts.find((x) => x.kind === "num" && valueOf(x.bits[0]) === v);
        if (!p) return undefined;
        const nx = toks[i + 1] ?? "";
        if (p.money) return toks[i - 1] === "₹" || MONEY.has(nx) || /^(wal|वाल|વાળ)/.test(nx) ? p : undefined;
        if (p.after && nx && same(nx, p.after)) return p;
        if (p.loose || !DIGIT.test(toks[i])) return undefined;
        if (side === "left") return p.at < lo ? p : undefined;
        if (p.at < lo) return undefined;
        const other = toks.some((x, j) => DIGIT.test(x) && (j < a || j > i));
        return /^0\d|\./.test(toks[i]) || tools.asks || other || (toks[i].length > 2 && !toks.slice(i + 1).some((x) => DOING.test(x))) ? p : undefined;
      };
      for (let grew = true; grew; ) {
        grew = false;
        const right = toks[z] === undefined ? undefined : number(z, "right");
        const left = a > 0 ? number(a - 1, "left") : undefined;
        if (marks.has(z)) take(z++), (grew = true);
        else if (right) {
          w += 1;
          [lo, hi, grew] = [Math.min(lo, right.at), Math.max(hi, right.at), true];
          z++;
          if (right.after && toks[z] && same(toks[z], right.after) && !marks.has(z)) z++, (hi = Math.max(hi, right.at + 1));
        } else if (toks[z] !== undefined && parts[hi + 1]?.kind === "weak" && same(toks[z], parts[hi + 1].bits[0])) (w += 0.1), hi++, z++, (grew = true);
        else if (LINK.has(toks[z] ?? "") && marks.has(z + 1) && marks.get(z + 1)!.p !== marks.get(z - 1)?.p) take(z + 1), (z += 2), (grew = true);
        else if (a > 0 && marks.has(a - 1)) take(--a), (grew = true);
        else if (left) (w += 1), (lo = Math.min(lo, left.at)), a--, (grew = true);
        else if (a > 0 && parts[lo - 1]?.kind === "weak" && same(toks[a - 1], parts[lo - 1].bits[0])) (w += 0.1), lo--, a--, (grew = true);
        // "100 g fevicol": the size said first.
        else if (a > 1 && same(toks[a - 1], number(a - 2, "left")?.after ?? "")) (w += 1), (a -= 2), (grew = true);
      }
      for (let i = a; i < z; i++) done.add(i);
      all.push({ k, start: a, end: z, w, m: ms.reduce((x, y) => x + y, 0) / ms.length });
    }
  }
  // "Good Day", "Cash Box": two everyday words in the name's own order will do, unless both mean something else to Galla.
  own.items.forEach((o, k) => {
    if (found.has(k)) return;
    for (let i = 0; i + 1 < toks.length; i++)
      for (let p = 0; p + 1 < o.parts.length; p++)
        if (o.parts[p].kind !== "num" && toks[i] === o.parts[p].bits[0] && toks[i + 1] === o.parts[p + 1].bits[0] && (tools.price || !(tools.cue(toks[i]) && tools.cue(toks[i + 1])))) all.push({ k, start: i, end: i + 2, w: 1, m: 1 });
  });

  all.sort((x, y) => y.w - x.w || y.end - y.start - (x.end - x.start));
  const taken = new Set<number>();
  const out: OwnHit[] = [];
  for (const h of all) {
    let free = true;
    for (let i = h.start; i < h.end; i++) if (taken.has(i)) free = false;
    if (!free) continue;
    for (const x of all) if (x.start === h.start && x.end === h.end && Math.abs(x.w - h.w) < 0.02) out.push({ id: own.items[x.k].id, worth: own.items[x.k].worth, start: x.start, end: x.end, score: h.m });
    for (let i = h.start; i < h.end; i++) taken.add(i);
  }
  return out;
}
