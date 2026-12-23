/* Numbers as people say them: "250", "dhai sau", "saade teen sau", "do Maggi", "aadha kilo". */
import { MONEY, NUMBER_MODS, NUMBER_WORDS, UNIT_WORDS } from "./lexicon.ts";

export type NumberRef = { v: number; start: number; end: number; money: boolean; unit?: string; factor?: number };

/** Number words that are more often something else: "do" gives, "so" is "therefore". */
export const AMBIGUOUS_NUM: Record<string, number> = { do: 2, be: 2, so: 100, sat: 7, दो: 2 };

/** Numbers in digits or words. `itemAt` says where an item name starts, so "do Maggi" reads as two. */
export function numbersIn(toks: string[], used: Set<number>, itemAt: Set<number>): NumberRef[] {
  const out: NumberRef[] = [];
  let i = 0;
  while (i < toks.length) {
    if (used.has(i)) {
      i++;
      continue;
    }
    const start = i;
    let total = 0;
    let cur = 0;
    let any = false;
    let mod = 0;
    while (i < toks.length && !used.has(i)) {
      const t = toks[i];
      if (NUMBER_MODS[t] !== undefined && !any) {
        mod = NUMBER_MODS[t];
        i++;
        continue;
      }
      let v: number | undefined;
      let mult = false;
      if (/^\d+(\.\d+)?$/.test(t)) v = Number(t);
      else if (/^\d+\/\d+$/.test(t)) {
        const [a, b] = t.split("/").map(Number);
        v = b ? a / b : undefined;
      } else if (t === "k" && any) {
        v = 1000;
        mult = true;
      } else if (NUMBER_WORDS[t] && AMBIGUOUS_NUM[t] === undefined) {
        v = NUMBER_WORDS[t].v;
        mult = !!NUMBER_WORDS[t].mult;
      } else if (AMBIGUOUS_NUM[t] !== undefined) {
        const nx = toks[i + 1] ?? "";
        if (UNIT_WORDS[nx] || NUMBER_WORDS[nx]?.mult || itemAt.has(i + 1)) v = AMBIGUOUS_NUM[t];
      } else if (/^साडे/.test(t) && NUMBER_WORDS[t.slice(4)]) {
        v = NUMBER_WORDS[t.slice(4)].v + 0.5;
      }
      if (v === undefined) break;
      if (!any && mod) {
        // "saade teen sau" = 350, "sava sau" = 125, "paune do" = 1.75
        cur = mult ? (1 + mod) * v : v + mod;
        any = true;
        mod = 0;
        i++;
        continue;
      }
      any = true;
      if (mult) {
        cur = (cur || 1) * v;
        if (v >= 1000) {
          total += cur;
          cur = 0;
        }
      } else if (cur && cur < 1 && v >= 1) cur = v + cur;
      else if (cur >= 1 && cur < 100 && v < 1) cur += v; // "6200, aadha diya" is not 6200.5
      else if (cur && v >= 1 && v < 100 && cur >= 100 && cur % 100 === 0) cur += v;
      else if (cur) {
        // Two plain numbers in a row are two numbers: stop here.
        break;
      } else cur = v;
      i++;
    }
    if (!any) {
      i = start + 1;
      continue;
    }
    const prev = toks[start - 1] ?? "";
    const next = toks[i] ?? "";
    const money = MONEY.has(prev) || MONEY.has(next);
    // "20 patta gobhi", "5 bottle gourd": there the unit word starts the name.
    const u = money || itemAt.has(i) ? undefined : UNIT_WORDS[next];
    out.push({ v: Math.round((total + cur) * 1000) / 1000, start, end: u ? i + 1 : i, money, unit: u?.unit, factor: u?.factor });
    if (u) i++;
  }
  return out;
}

/** Strengths printed on a strip of tablets. */
export const STRENGTHS = new Set([100, 120, 125, 150, 200, 250, 300, 400, 500, 600, 625, 650, 750, 1000]);
