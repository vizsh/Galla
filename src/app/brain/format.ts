/* Turning values into words: templates, rupees, units, dates and names, for the screen and for the voice. */
import { piecesIn, type FullLang, type Item, type LangCode, type ShopData, type Supplier } from "../data/types.ts";
import { dayNum, diffDays, weekday } from "../data/dates.ts";
import { DESK, type DeskKey } from "./phrases/desk.ts";
import { EN, type Key as BookKey } from "./phrases/en.ts";
import { GU } from "./phrases/gu.ts";
import { HI } from "./phrases/hi.ts";
import { HINGLISH } from "./phrases/hinglish.ts";
import { MR } from "./phrases/mr.ts";
import { fromDeva, mainScript, toDeva } from "./text.ts";
import type { Range } from "./skills.ts";

export type Key = BookKey | DeskKey;
export type Params = Record<string, string | number | undefined>;

const BOOKS: Record<FullLang, Record<BookKey, string>> = { en: EN, hi: HI, hinglish: HINGLISH, mr: MR, gu: GU };
const PLACE: Record<FullLang, number> = { en: 0, hinglish: 1, hi: 2, mr: 3, gu: 4 };
const phrase = (lang: FullLang, key: Key): string => BOOKS[lang][key as BookKey] ?? DESK[key as DeskKey][PLACE[lang]];

const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const loose = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** 124500 → "1,24,500"; 2.5 → "2.5" */
export const num = (n: number) => (Number.isInteger(n) ? grouped : loose).format(n);
export const rupees = (n: number) => {
  const paise = Math.round(Math.abs(n) * 100) % 100 !== 0 && Math.abs(n) < 100;
  const r = paise ? Math.abs(n).toFixed(2) : num(Math.round(Math.abs(n)));
  return (n < 0 && r !== "0" ? "−₹" : "₹") + r;
};
export const percent = (p: number) => `${Math.round(Math.abs(p) * 100)}%`;

const latin = (l: FullLang) => l === "en" || l === "hinglish";

const JOIN = "\u2060";
const ENDING = /(?<=[\u0900-\u097f]\u2060) (ची|चा|चे|च्या|चं|ला|साठी)(?=[\s",.?!\u2060]|$)|(?<=[\u0a80-\u0aff]\u2060) (નો|ની|નું|ના|ને|એ|માં|થી)(?=[\s",.?!\u2060]|$)/gu;

/** Two things are "both", not "all 2". */
const BOTH: Record<FullLang, [RegExp, string][]> = {
  en: [[/\ball 2(?=[.?]|$)/g, "both"]],
  hinglish: [[/\bsab 2(?= likh)/gi, "dono"], [/\bbaaki 2(?= likh)/gi, "baaki dono"]],
  hi: [[/सब 2(?= )/g, "दोनों"], [/बाकी 2(?= )/g, "बाकी दोनों"]],
  mr: [[/सगळ्या 2(?= )/g, "दोन्ही"], [/बाकीच्या 2(?= )/g, "बाकीच्या दोन्ही"]],
  gu: [[/બધી 2(?= )/g, "બંને"], [/બાકીની 2(?= )/g, "બાકીની બંને"]],
};

/** Fill a template: {x} is a value, {n|one|many} picks a word by the number n. */
export function t(lang: FullLang, key: Key, p: Params = {}): string {
  const raw = phrase(lang, key);
  const filled = raw.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, name: string, one?: string, many?: string) => {
    const v = p[name];
    if (one !== undefined) return Number(v) === 1 ? one : many!;
    if (v === undefined) return "";
    return (typeof v === "number" ? num(v) : v) + JOIN;
  });
  // Marathi and Gujarati endings join a word in their own script: "साखर ची" is "साखरची", but "₹340 चं" stays.
  // In Gujarati "by" is written into a last consonant: રમેશે, 9 ડિસેમ્બરે, but ગુપ્તાજીએ.
  let out = (lang === "gu" ? filled.replace(/(?<=[\u0a95-\u0ab9]\u2060) એ(?=[\s",.?!\u2060]|$)/g, "ે") : filled).replace(ENDING, "$1$2").replaceAll(JOIN, "");
  if (p.count === 2 || p.n === 2) for (const [from, to] of BOTH[lang]) out = out.replace(from, to);
  return latin(lang) ? out.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : out;
}

/* ───────── units ───────── */

export const qty = (lang: FullLang, it: Item, n: number): string => {
  // Six eggs out of a tray of thirty are six eggs, not a fifth of a tray.
  const per = piecesIn(it);
  if (per && Math.abs(n - Math.round(n)) > 1e-6 && Math.abs(n * per - Math.round(n * per)) < 1e-3) {
    const all = Math.round(n * per);
    const whole = Math.trunc(all / per);
    const loose = t(lang, "u_pc", { n: all - whole * per });
    return whole ? `${t(lang, "u_tray", { n: whole })} + ${loose}` : loose;
  }
  return t(lang, `u_${it.unit}` as Key, { n: tidy(it, n) });
};
const tidy = (it: Item, n: number) => (it.unit === "kg" || it.unit === "l" || it.unit === "m" ? Math.round(n * 10) / 10 : Math.round(n));
/** Order quantities, in the supplier's cases where that is how it is sold: "2 cases (96 packets)". */
export function orderQty(lang: FullLang, it: Item, units: number): string {
  if (it.caseSize > 1 && units % it.caseSize === 0 && !["kg", "l", "m"].includes(it.unit)) {
    return `${t(lang, "u_case", { n: units / it.caseSize })} (${qty(lang, it, units)})`;
  }
  return qty(lang, it, units);
}
export const unitName = (lang: FullLang, it: Item) => t(lang, `unit_${it.unit}` as Key);
/** The same word inside a sentence: "₹15 per packet". */
export const unitWord = (lang: FullLang, it: Item) => unitName(lang, it).toLowerCase();

/* ───────── dates ───────── */

const LOCALE: Record<FullLang, string> = { en: "en-IN", hinglish: "en-IN", hi: "hi-IN", mr: "mr-IN", gu: "gu-IN" };
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function dtf(lang: FullLang, opts: Intl.DateTimeFormatOptions) {
  const k = lang + JSON.stringify(opts);
  let f = fmtCache.get(k);
  if (!f) fmtCache.set(k, (f = new Intl.DateTimeFormat(`${LOCALE[lang]}-u-nu-latn`, { ...opts, timeZone: "UTC" })));
  return f;
}
const at = (iso: string) => new Date(dayNum(iso) * 86_400_000);
export const dayName = (lang: FullLang, iso: string) => dtf(lang, { weekday: "long" }).format(at(iso));
export const dayShort = (lang: FullLang, iso: string) => dtf(lang, { weekday: "short" }).format(at(iso));
/** "12 Dec" or "12 दिसंबर" */
export const dateText = (lang: FullLang, iso: string) => dtf(lang, { day: "numeric", month: latin(lang) ? "short" : "long" }).format(at(iso));
export const weekdayName = (lang: FullLang, wd: number) => dayName(lang, `2026-02-0${1 + wd}`); // 1 Feb 2026 is a Sunday

/** "tomorrow", "on Wednesday", "in 9 days" */
export function when(lang: FullLang, s: ShopData, iso: string): string {
  const n = diffDays(iso, s.today);
  if (n === 0) return t(lang, "when_today").toLowerCase();
  if (n === 1) return t(lang, "when_tomorrow").toLowerCase();
  if (n > 1 && n < 7) return lower(lang, t(lang, "when_on", { day: dayName(lang, iso) }));
  return lower(lang, t(lang, "when_days", { n }));
}
/** "today at 7:40 PM", "yesterday at 8:40 PM" */
export function moment(lang: FullLang, s: ShopData, ts: string): string {
  const n = diffDays(s.today, ts.slice(0, 10));
  const d = n === 0 ? t(lang, "when_today") : n === 1 ? t(lang, "ago_yesterday") : dateText(lang, ts.slice(0, 10));
  return `${lower(lang, d)} ${clock(ts)}`;
}
/** A moment kept in UTC, on this phone's own clock. */
export const localClock = (at: string) => {
  const d = new Date(at);
  return clock(`x`.repeat(11) + `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
};
export function clock(ts: string): string {
  const h = Number(ts.slice(11, 13));
  return `${h % 12 || 12}:${ts.slice(14, 16)} ${h < 12 ? "AM" : "PM"}`;
}
export function ago(lang: FullLang, n: number): string {
  if (n <= 0) return lower(lang, t(lang, "ago_today"));
  if (n === 1) return lower(lang, t(lang, "ago_yesterday"));
  return lower(lang, t(lang, "ago_days", { n }));
}
/** Undo the sentence capital for words used mid-sentence, but keep weekday names. */
function lower(lang: FullLang, x: string) {
  return latin(lang) && !/^(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x;
}

export function rangeText(lang: FullLang, r: Range): string {
  if (r.key === "this_year" && !r.from.endsWith("-01-01")) return lower(lang, t(lang, "r_since", { day: dateText(lang, r.from) }));
  const day = r.key === "weekday" ? dayName(lang, r.from) : undefined;
  return lower(lang, t(lang, `r_${r.key}` as Key, { day }));
}

/** Only the day, with no "so far": for a day the owner tells the whole of. */
export const dayOnly = (lang: FullLang, r: Range): string =>
  r.key === "weekday" ? dayName(lang, r.from) : lower(lang, t(lang, r.key === "yesterday" ? "d_yesterday" : r.key === "daybefore" ? "d_before" : "d_today"));

/* ───────── names ───────── */

const deva = (l: FullLang) => l === "hi" || l === "mr";
const strip = (name: string) => name.replace(/\s*\((loose|sesame|jaggery|tray of \d+)\)/i, "");

/** "Maggi 70 g" is simply Maggi in speech, unless the shop keeps another one that starts the same. */
export function sayName(lang: FullLang, it: Item, all: Item[]): string {
  const full = it.local?.[lang as "hi"] ?? it.name;
  const short = full.replace(/\s+(?:₹\s?\d+|\d+(?:\.\d+)?\s?(?:kg|g|gm|ml|l|ltr|pc|pcs|m|mm|cm))$/i, "");
  return short !== full && !all.some((x) => x !== it && (x.local?.[lang as "hi"] ?? x.name).toLowerCase().startsWith(short.toLowerCase())) ? short : full;
}

export function itemName(lang: FullLang, it: Item): string {
  const l = it.local;
  if (l) {
    if (lang === "hi" && l.hi) return l.hi;
    if (lang === "mr" && (l.mr ?? l.hi)) return (l.mr ?? l.hi)!;
    if (lang === "gu" && l.gu) return l.gu;
  }
  return strip(it.name);
}

/** The name in the script the voice reads best: "मैगी" rather than "Maggi 70 g". */
export function itemSpoken(lang: FullLang, it: Item): string {
  const own = itemName(lang, it);
  if (latin(lang) || mainScript(own) !== "latin") return own;
  const want = deva(lang) ? "deva" : "gujr";
  const alias = it.aliases.find((a) => mainScript(a) === want);
  return alias ?? own;
}

export function personName(lang: FullLang, c: { name: string; deva?: string }): string {
  if (latin(lang) || !c.deva) return c.name;
  return deva(lang) ? c.deva : fromDeva(c.deva, "gujr");
}

export function supplierName(lang: FullLang, sp: Supplier): string {
  if (latin(lang) || !sp.deva) return sp.name;
  return deva(lang) ? sp.deva : fromDeva(sp.deva, "gujr");
}

/** "A, B and C" */
const AND: Record<FullLang, string> = { en: "and", hi: "और", hinglish: "aur", mr: "आणि", gu: "અને" };
const OR: Record<FullLang, string> = { en: "or", hi: "या", hinglish: "ya", mr: "किंवा", gu: "કે" };
export function join(lang: FullLang, xs: string[], word: "and" | "or" = "and"): string {
  const w = (word === "and" ? AND : OR)[lang];
  if (xs.length < 2) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} ${w} ${xs[xs.length - 1]}`;
}

const LANG_LABEL: Record<LangCode, string> = {
  en: "English", hi: "हिंदी", hinglish: "Hinglish", mr: "मराठी", gu: "ગુજરાતી", ta: "தமிழ்", te: "తెలుగు", bn: "বাংলা", kn: "ಕನ್ನಡ", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ",
};
export const langLabel = (l: LangCode) => LANG_LABEL[l];

/* ───────── for the voice ───────── */

/** Hinglish is spoken from the Hindi text, so a Hindi voice pronounces it properly. */
export const spokenLang = (l: FullLang): FullLang => (l === "hinglish" ? "hi" : l);

type Say = { rupee: [string, string]; paise: string; lakh: string; crore: string; thousand: string; percent: string; kg: string; g: string; l: string; ml: string; minus: string };
const SAY: Record<"en" | "hi" | "mr" | "gu", Say> = {
  en: { rupee: ["rupee", "rupees"], paise: "paise", crore: "crore", lakh: "lakh", thousand: "thousand", percent: "percent", kg: "kilo", g: "grams", l: "litre", ml: "m l", minus: "minus" },
  hi: { rupee: ["रुपया", "रुपये"], paise: "पैसे", crore: "करोड़", lakh: "लाख", thousand: "हज़ार", percent: "प्रतिशत", kg: "किलो", g: "ग्राम", l: "लीटर", ml: "एम एल", minus: "माइनस" },
  mr: { rupee: ["रुपया", "रुपये"], paise: "पैसे", crore: "कोटी", lakh: "लाख", thousand: "हजार", percent: "टक्के", kg: "किलो", g: "ग्रॅम", l: "लिटर", ml: "एम एल", minus: "उणे" },
  gu: { rupee: ["રૂપિયો", "રૂપિયા"], paise: "પૈસા", crore: "કરોડ", lakh: "લાખ", thousand: "હજાર", percent: "ટકા", kg: "કિલો", g: "ગ્રામ", l: "લિટર", ml: "એમ એલ", minus: "માઇનસ" },
};

/** 124500 → "1 lakh 24 thousand 500", which every voice reads the Indian way. */
export function spokenNumber(n: number, w: Say): string {
  let x = Math.round(n);
  const parts: string[] = [];
  for (const [size, word] of [[10_000_000, w.crore], [100_000, w.lakh], [1000, w.thousand]] as [number, string][]) {
    if (x >= size) {
      parts.push(`${Math.floor(x / size)} ${word}`);
      x %= size;
    }
  }
  if (x > 0 || !parts.length) parts.push(String(x));
  return parts.join(" ");
}

/** Rewrite screen text so any voice for the language says it naturally. */
export function toSpeech(lang: FullLang, text: string): string {
  const w = SAY[spokenLang(lang) as "en" | "hi" | "mr" | "gu"];
  return text
    .replace(/(−|-)?₹\s?([\d,]+)(?:\.(\d{1,2}))?/g, (_, sign, whole: string, dec?: string) => {
      const n = Number(whole.replace(/,/g, ""));
      const p = dec ? Number(dec.padEnd(2, "0")) : 0;
      return `${sign ? w.minus + " " : ""}${spokenNumber(n, w)} ${n === 1 ? w.rupee[0] : w.rupee[1]}${p ? ` ${p} ${w.paise}` : ""}`;
    })
    .replace(/(\d{1,2}):(\d{2})\s?(AM|PM)/g, (_, h: string, m: string, ap: string) => spokenClock(lang, Number(h), Number(m), ap === "PM"))
    .replace(/\b(\d{1,3}(?:,\d{2,3})+)\b/g, (_, x: string) => spokenNumber(Number(x.replace(/,/g, "")), w))
    .replace(/(\d+(?:\.\d+)?)\s?%/g, `$1 ${w.percent}`)
    .replace(/(\d)\s?kg\b/gi, `$1 ${w.kg}`)
    .replace(/(\d)\s?ml\b/gi, `$1 ${w.ml}`)
    .replace(/(\d)\s?g\b/g, `$1 ${w.g}`)
    .replace(/(\d)\s?L\b/g, `$1 ${w.l}`)
    .replace(/[“”"•]/g, "")
    .replace(/\s*\(([^)]*)\)/g, ", $1")
    .replace(/\s+/g, " ")
    .trim();
}
const PART: Record<"hi" | "mr" | "gu", [string, string, string, string, string]> = {
  hi: ["सुबह", "दोपहर", "शाम", "रात", "बजे"],
  mr: ["सकाळी", "दुपारी", "संध्याकाळी", "रात्री", "वाजता"],
  gu: ["સવારે", "બપોરે", "સાંજે", "રાત્રે", "વાગ્યે"],
};
/** 8:40 PM → "रात 8:40 बजे" */
function spokenClock(lang: FullLang, h: number, m: number, pm: boolean): string {
  const mm = m ? `:${String(m).padStart(2, "0")}` : "";
  if (lang === "en") return `${h}${m ? ` ${m}` : ""} ${pm ? "P M" : "A M"}`;
  const p = PART[spokenLang(lang) as "hi" | "mr" | "gu"];
  const h24 = (h % 12) + (pm ? 12 : 0);
  const part = h24 < 4 || h24 >= 20 ? p[3] : h24 < 12 ? p[0] : h24 < 16 ? p[1] : p[2];
  return `${part} ${h}${mm} ${p[4]}`;
}

/** For phones with no Gujarati or Marathi voice: the same words in a script the Hindi voice reads. */
export const readableByHindi = (text: string) => toDeva(text);

export { weekday };
