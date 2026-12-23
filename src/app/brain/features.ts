/* What the intent model sees: the sentence as sounds, with the shop's own words swapped for
   ITEM, PERSON, SUP, NUM and MONEY. The same sentence in three scripts gives almost the same list. */
import { phon } from "./text.ts";

export const SLOTS = ["ITEM", "PERSON", "SUP", "NUM", "MONEY", "LANG", "FEST", "TO", "BY"];
const SLOT = new Set([...SLOTS, "UNK", "DAY"]);

/** Hindi words often typed with a final nasal: "mein", "hain", "nahin". */
const NASAL = new Set(["mein", "main", "hain", "hein", "nahin", "nahi", "hoon", "hun", "dein", "lein", "karein", "batayein", "rakhein", "mujhe", "yahan", "kahan"]);

/** English words as Indian scripts spell them, on their own sound: "ऑर्डर" is "order". */
const LOANS: Record<string, string> = { ordar: "order", mesej: "mesage", teks: "taks", kes: "kas", ret: "rate", let: "ligt", sel: "sale", riport: "report", repot: "report", kastamar: "kustomer", stek: "stok", bijnes: "busines", balans: "balanse", kredit: "kredit" };

/** A word as the model knows it. The last nasal is dropped, since people write it only sometimes. */
export function sound(tok: string): string {
  if (SLOT.has(tok)) return tok;
  const indic = tok.charCodeAt(0) >= 0x900;
  // Marathi "भरलं" and "भरले" are the same word, said and written.
  const bare = indic ? tok.replace(/ल(ं|ाय|ीय|ेत|ंय)$/, "ले").replace(/([\u0915-\u0939])\u0902$/, "$1\u0947").replace(/[\u0902\u0a82\u0982\u0a02]$/, "") : NASAL.has(tok) ? tok.replace(/n$/, "") : tok;
  const key = phon(bare) || tok;
  return indic ? (LOANS[key] ?? key) : key;
}

/** Feature names for a sentence already turned into sounds and slots. */
export function features(mask: string[]): string[] {
  const out = new Set<string>();
  const count: Record<string, number> = {};
  const words: string[] = [];
  mask.forEach((w, i) => {
    if (SLOT.has(w)) count[w] = (count[w] ?? 0) + 1;
    else words.push(w);
    out.add(w);
    if (!SLOT.has(w) && w.length > 3) out.add(`${w.slice(0, 3)}*`);
    if (!SLOT.has(w) && w.length > 5) out.add(`${w.slice(0, 5)}*`);
    out.add(`${mask[i - 1] ?? "^"} ${w}`);
    if (i > 1) out.add(`${mask[i - 2]} . ${w}`);
  });
  out.add(`${mask.at(-1) ?? "^"} $`);
  for (const s of SLOTS) {
    const n = Math.min(3, count[s] ?? 0);
    out.add(`#${s}${n}`);
    if (n) for (const w of words) out.add(`${s}+${w}`);
  }
  out.add(`#len${Math.min(8, mask.length)}`);
  return [...out];
}
