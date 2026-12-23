/* Text handling for Indian shop talk: any script in, comparable keys out.
   Brahmic scripts share one Unicode layout, so Gujarati, Bengali, Gurmukhi, Tamil,
   Telugu, Kannada and Malayalam map onto Devanagari by offset, and Devanagari maps
   to a rough Latin spelling. That lets "मैगी", "મેગી" and "maggi" meet in the middle. */

export type Script = "latin" | "deva" | "beng" | "guru" | "gujr" | "orya" | "taml" | "telu" | "knda" | "mlym" | "other";

const BLOCKS: [Script, number][] = [
  ["deva", 0x0900],
  ["beng", 0x0980],
  ["guru", 0x0a00],
  ["gujr", 0x0a80],
  ["orya", 0x0b00],
  ["taml", 0x0b80],
  ["telu", 0x0c00],
  ["knda", 0x0c80],
  ["mlym", 0x0d00],
];

export function scriptOf(cp: number): Script {
  if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)) return "latin";
  for (const [s, b] of BLOCKS) if (cp >= b && cp < b + 0x80) return s;
  return "other";
}

/** The script most letters are written in. */
export function mainScript(text: string): Script {
  const n: Partial<Record<Script, number>> = {};
  for (const ch of text) {
    const s = scriptOf(ch.codePointAt(0)!);
    if (s !== "other") n[s] = (n[s] ?? 0) + 1;
  }
  let best: Script = "latin";
  let max = 0;
  for (const [s, c] of Object.entries(n) as [Script, number][]) {
    if (c > max || (c === max && s !== "latin")) {
      best = s;
      max = c;
    }
  }
  return best;
}

/** Brahmic digits (०-९, ૦-૯ …) to ASCII. */
export function asciiDigits(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    let mapped = ch;
    for (const [, b] of BLOCKS) {
      if (cp >= b + 0x66 && cp <= b + 0x6f) {
        mapped = String(cp - b - 0x66);
        break;
      }
    }
    out += mapped;
  }
  return out;
}

/** Any Brahmic script onto Devanagari, letter by letter. */
export function toDeva(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp === 0x0a70) {
      out += "ं"; // Gurmukhi tippi
      continue;
    }
    if (cp === 0x0a71) continue; // Gurmukhi addak (doubling)
    if (cp >= 0x0d7a && cp <= 0x0d7f) {
      out += ["ण्", "न्", "र्", "ल्", "ळ्", "क्"][cp - 0x0d7a]; // Malayalam chillu
      continue;
    }
    if (cp === 0x09ce) {
      out += "त्"; // Bengali khanda ta
      continue;
    }
    let mapped = ch;
    for (const [s, b] of BLOCKS) {
      if (s !== "deva" && cp >= b && cp < b + 0x80) {
        mapped = String.fromCodePoint(0x0900 + (cp - b));
        break;
      }
    }
    out += mapped;
  }
  return out;
}

/** Devanagari back onto another Brahmic script (names shown in Gujarati, for example). */
export function fromDeva(text: string, target: Script): string {
  const block = BLOCKS.find(([s]) => s === target)?.[1];
  if (!block || target === "deva") return text;
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    out += cp >= 0x0900 && cp < 0x0980 ? String.fromCodePoint(block + (cp - 0x0900)) : ch;
  }
  return out;
}

const V_INDEP: Record<string, string> = {
  अ: "a", आ: "aa", इ: "i", ई: "ii", उ: "u", ऊ: "uu", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "o", ऍ: "e", ऎ: "e", ऒ: "o", ॲ: "e",
};
const MATRA: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ii", "ु": "u", "ू": "uu", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e", "ॆ": "e", "ॊ": "o",
};
const CONS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n", ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n", ऩ: "n", प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ऱ: "r", ल: "l",
  ळ: "l", ऴ: "l", व: "v", श: "sh", ष: "sh", स: "s", ह: "h",
};
const NUKTA: Record<string, string> = { क: "q", ख: "kh", ग: "g", ज: "z", ड: "r", ढ: "rh", फ: "f", य: "y" };

type Unit = { c: string; v: string; inherent: boolean };

function devaWord(w: string): string {
  const u: Unit[] = [];
  for (let i = 0; i < w.length; i++) {
    const ch = w[i];
    if (CONS[ch]) {
      let c = CONS[ch];
      if (w[i + 1] === "़") {
        c = NUKTA[ch] ?? c;
        i++;
      }
      const nx = w[i + 1];
      if (nx && MATRA[nx]) {
        u.push({ c, v: MATRA[nx], inherent: false });
        i++;
      } else if (nx === "्") {
        u.push({ c, v: "", inherent: false });
        i++;
      } else u.push({ c, v: "a", inherent: true });
    } else if (V_INDEP[ch]) u.push({ c: "", v: V_INDEP[ch], inherent: false });
    else if (ch === "ं" || ch === "ँ") {
      if (u.length) u[u.length - 1].v += "n";
      else u.push({ c: "", v: "n", inherent: false });
    } else if (ch === "ः") {
      if (u.length) u[u.length - 1].v += "h";
    } else if (ch === "ॐ") u.push({ c: "", v: "om", inherent: false });
    else if (/[0-9a-z]/.test(ch)) u.push({ c: ch, v: "", inherent: false });
  }
  // Schwa deletion: the inherent "a" goes at the end of a word, and between two sounded syllables.
  const n = u.length;
  if (n > 1 && u[n - 1].inherent) u[n - 1].v = "";
  for (let k = n - 2; k >= 1; k--) {
    const cur = u[k];
    if (!cur.inherent || !cur.c) continue;
    const prev = u[k - 1];
    const next = u[k + 1];
    if (prev.v && next && next.c && next.v) cur.v = "";
  }
  return u.map((x) => x.c + x.v).join("");
}

/** A rough Latin spelling of any Indian-script text: "दूध" → "duudh". */
export function toLatin(text: string): string {
  const d = toDeva(text.normalize("NFD")).normalize("NFD");
  return d.replace(/[\u0900-\u097f]+/g, (w) => devaWord(w));
}

/** A spelling-tolerant key: "maggi", "magi", "मैगी" and "મેગી" land close together. */
export function phon(text: string): string {
  // People write the last nasal only sometimes: ઈંડાં, ઈંડા.
  let x = toLatin(text.toLowerCase().replace(/([\u0900-\u0d7f])[\u0902\u0a82](?=\s|$)/g, "$1"))
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
  x = x
    .replace(/chh/g, "ch")
    .replace(/ph/g, "f")
    .replace(/sh/g, "s")
    .replace(/ck/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c(?!h)/g, "k")
    .replace(/n(?=[pbm])/g, "m") // संपला, sampla
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/([kgjtdpb])h/g, "$1")
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/aa/g, "a")
    .replace(/[ae]he/g, "eh") // mahesh, mehesh; bahen, behen; મહેતા, मेहता
    .replace(/iye/g, "ie") // diye, दिए
    .replace(/ae/g, "e") // gaye, गए
    .replace(/ai|ei|ay/g, "e")
    .replace(/au|ou|ow/g, "o")
    .replace(/(.)\1+/g, "$1");
  if (x.length > 3 && x.endsWith("a")) x = x.slice(0, -1);
  return x;
}

/** Edit distance, giving up early once it passes `max`. */
export function lev(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Lower-case, one script per word, digits in ASCII, punctuation out. Keeps ₹ and decimals. */
export function normalize(text: string): string {
  let x = asciiDigits(text.normalize("NFD").replace(/[\u093c\u0abc\u09bc\u0a3c]/g, "").normalize("NFC"));
  x = x.toLowerCase();
  x = x.replace(/[\u200b-\u200d\ufeff]/g, "");
  x = x.replace(/ँ/g, "ं").replace(/ઁ/g, "ં");
  x = x.replace(/(\d),(?=\d)/g, "$1");
  x = x.replace(/\/-/g, " ");
  x = x.replace(/['’`]/g, "");
  x = x.replace(/₹/g, " ₹ ");
  x = x.replace(/([a-z])\.(?=\d)/g, "$1 "); // rs.340, no.10
  x = x.replace(/(\d)(?=[a-z\u0900-\u0d7f])/g, "$1 ").replace(/([a-z])(?=\d)/g, "$1 "); // 500rs → 500 rs, rs500 → rs 500
  x = x.replace(/[^\p{L}\p{M}\p{N}₹\s./]/gu, " ");
  return x.replace(/\s+/g, " ").trim();
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(/[\s]+/)
    .map((t) => t.replace(/^[./]+|[./]+$/g, ""))
    .filter(Boolean);
}

/** Title-case a Latin phrase for display. */
export const title = (s: string) => s.replace(/\b\p{L}/gu, (m) => m.toUpperCase());
