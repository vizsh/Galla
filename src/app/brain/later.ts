/* Days still to come: "kal", "5 tarikh ko", "somvar", "3 din baad", "shaam 6 baje". When something is to
   be remembered, "kal" always means tomorrow. Also cuts a spoken sentence down to the note itself. */
import { addDays, dayOfMonth, monthOf, monthStart, weekday } from "../data/dates.ts";
import { NUMBER_WORDS, weekdayOf } from "./lexicon.ts";
import { normalize } from "./text.ts";

export type Later = { on?: string; at?: string; /** Which words said it: [from, to). */ spans: [number, number][] };

const W = (s: string) => new Set(s.split("|").map((x) => normalize(x)));
const TODAY = W("today|tonight|aaj|aj|aaje|आज|આજે|આજ");
const TOMORROW = W("tomorrow|kal|kaal|udya|udyala|kale|aavtikale|aavtikaale|कल|उद्या|उद्याला|उद्याच्या|उद्यासाठी|udyasathi|કાલે|કાલ|આવતીકાલે");
const DAY_AFTER = W("parso|parson|parva|parvala|parmdivse|परसों|परवा|परवाला|परवासाठी|પરમદિવસે|પરમ");
const DATE_OF = W("tarikh|tareekh|tareek|tarik|taarikh|taareekh|tarkhela|तारीख|तारखेला|तारखेच्या|तारखेपर्यंत|તારીખ|તારીખે|તારીખના");
const ORDINAL = /^(st|nd|rd|th)$/;
const DAYS = W("day|days|din|dino|dinon|divas|divsat|divsaat|दिन|दिनों|दिवस|दिवसांनी|दिवसात|દિવસ|દિવસમાં");
const WEEK = W("week|hafte|hafta|haftey|athvada|athvadya|athvadyat|athvadiye|athvadiya|हफ्ते|हफ्ता|सप्ताह|आठवडा|आठवड्यात|आठवड्याने|અઠવાડિયે|અઠવાડિયા|અઠવાડિયું|અઠવાડિયામાં");
const MONTH = W("month|mahine|mahina|mahinyat|mahinya|महीने|महीना|महिन्यात|महिना|મહિને|મહિના|મહિનો");
const NEXT = W("next|coming|agle|agla|agli|aane|aanewale|pudhchya|pudhcha|aavta|aavte|अगले|अगला|आने|पुढच्या|पुढील|येत्या|આવતા|આવતે");
const AFTER = W("baad|after|nantar|pachhi|pachi|बाद|नंतर|પછી");
const ENDS = W("end|aakhir|akhir|ant|शेवटी|आखिर|अंत|અંતે|અંતમાં");
const TAIL = W("mein|me|main|में|माझ्या|મધ્યે|માં|ko|tak|pe|par|by|se|ne|la|ka|ki|ke|wale|को|तक|पर|से|का|की|के|ला|पर्यंत|સુધી|ને|ના|ની|sudhi|paryant");
const OCLOCK = W("baje|baj|oclock|am|pm|vajta|vaajta|vagye|vage|vaagye|बजे|बज|वाजता|वाजेपर्यंत|વાગ્યે|વાગે");
const PARTS: [Set<string>, string][] = [
  [W("subah|savere|morning|sakali|savare|सुबह|सवेरे|सकाळी|સવારે"), "09:00"],
  [W("dopahar|dopeher|afternoon|dupari|bapore|दोपहर|दुपारी|બપોરે"), "14:00"],
  [W("shaam|sham|evening|sandhyakali|sanje|saanje|शाम|संध्याकाळी|સાંજે"), "18:00"],
  [W("raat|night|tonight|ratri|raate|रात|रात्री|રાત્રે"), "20:00"],
];
const MONTHS = [
  "jan|january|janvari|जनवरी|जानेवारी|જાન્યુઆરી", "feb|february|farvari|फरवरी|फेब्रुवारी|ફેબ્રુઆરી", "mar|march|मार्च|માર્ચ", "apr|april|अप्रैल|एप्रिल|એપ્રિલ",
  "may|mai|मई|मे|મે", "jun|june|जून|જૂન", "jul|july|julai|जुलाई|जुलै|જુલાઈ", "aug|august|agast|अगस्त|ऑगस्ट|ઓગસ્ટ",
  "sep|sept|september|sitambar|सितंबर|सप्टेंबर|સપ્ટેમ્બર", "oct|october|aktubar|अक्टूबर|ऑक्टोबर|ઓક્ટોબર", "nov|november|navambar|नवंबर|नोव्हेंबर|નવેમ્બર", "dec|december|disambar|दिसंबर|डिसेंबर|ડિસેમ્બર",
].map(W);
const FIRST = W("pehli|pahli|first|पहली|पहिल्या|પહેલી");

const valueAt = (t: string | undefined): number | undefined => (t === undefined ? undefined : /^\d+$/.test(t) ? Number(t) : /^\d+(\.\d+)?$/.test(t) ? undefined : NUMBER_WORDS[t]?.v);
const two = (n: number) => String(n).padStart(2, "0");

/** The 5th: this month's if it is still ahead, else next month's. */
function onThe(dom: number, today: string, month?: number): string {
  let first = monthStart(today);
  if (month === undefined) {
    if (dom < dayOfMonth(today)) first = monthStart(addDays(first, 32));
  } else while (monthOf(first) !== month || (first === monthStart(today) && dom < dayOfMonth(today))) first = monthStart(addDays(first, 32));
  const day = addDays(first, dom - 1);
  // The 31st of a short month is its last day.
  return monthOf(day) === monthOf(first) ? day : addDays(monthStart(addDays(first, 32)), -1);
}

const BEFORE = W("pehle|pahle|pehele|ago|before|adhi|purvi|pahela|pehla|पहले|पूर्वी|आधी|दिवसांपूर्वी|પહેલાં|પહેલા");
const TO_COME = new Set(
  ("dena dene deni denge dega degi dengi bharna bharne bharni chukana chukane chukayenge chukaunga tak pay due payable until till dyayche dyaycha dyaychi denar aapvana aapvanu aapish sudhi " +
    "देना देने देनी देंगे देगा देगी दूंगा दूँगा भरना भरने भरनी चुकाना चुकाने चुकाएंगे तक द्यायचे द्यायचं द्यायची द्यायचा देणार देईन भरायचे भरायचं भरायची पर्यंत " +
    "આપવાના આપવાનું આપવાની આપીશ આપશે ભરવાના ભરવાનું ભરવાની ચૂકવવાના ચૂકવવાનું સુધી").split(" ").map(normalize),
);
/** Any word that helps to name a day: "5", "tarikh", "ko", "agle", "hafte", "somvar". */
export const dayWord = (t: string) => ORDINAL.test(t) || weekdayOf(t) >= 0 || [TODAY, TOMORROW, DAY_AFTER, DATE_OF, DAYS, WEEK, MONTH, NEXT, AFTER, ENDS, TAIL, FIRST, ...MONTHS].some((w) => w.has(t));

const THE_REST = W("baaki|baki|baqi|rest|balance|remaining|बाकी|बाक़ी|उरलेले|राहिलेले|બાકી|બાકીના");
/** "…, 5 tarikh ko dena hai", "baaki 5 tarikh ko", "baaki kal": the day is still ahead, whatever has happened already. */
export const toCome = (toks: string[]) =>
  toks.some((t, i) => {
    if (TO_COME.has(t)) return true;
    const [a = "", b = ""] = toks.slice(i + 1);
    if (!THE_REST.has(t)) return false;
    return TOMORROW.has(a) || DAY_AFTER.has(a) || NEXT.has(a) || weekdayOf(a) >= 0 || (valueAt(a) !== undefined && (DATE_OF.has(b) || ORDINAL.test(b) || MONTHS.some((w) => w.has(b))));
  });

/** A day already gone, for something written down afterwards: "15 tarikh ko", "5 din pehle", "12 December ko". */
export function earlier(toks: string[], today: string): { on: string; span: [number, number] } | undefined {
  const month = (t: string | undefined) => MONTHS.findIndex((w) => t !== undefined && w.has(t)) + 1;
  for (let i = 0; i < toks.length; i++) {
    const n = valueAt(toks[i]);
    if (n === undefined || n < 1 || !Number.isInteger(n)) continue;
    const next = toks[i + 1] ?? "";
    if (n <= 60 && ((DAYS.has(next) && BEFORE.has(toks[i + 2] ?? "")) || /^दिवसांपूर्वी$/.test(next))) return { on: addDays(today, -n), span: [i, DAYS.has(next) ? i + 3 : i + 2] };
    const at = ORDINAL.test(next) ? i + 2 : i + 1;
    const m = month(toks[at]);
    if (n > 31 || !(m || DATE_OF.has(toks[at] ?? "")) || toCome(toks)) continue;
    // The last one gone by: this month's, or the one before.
    let first = monthStart(today);
    const ahead = () => first === monthStart(today) && n > dayOfMonth(today);
    if (!m) first = ahead() ? monthStart(addDays(first, -1)) : first;
    else while (monthOf(first) !== m || ahead()) first = monthStart(addDays(first, -1));
    const on = addDays(first, n - 1);
    if (monthOf(on) === monthOf(first)) return { on, span: [i, at + 1] };
  }
  return undefined;
}

/** `loose` also takes "5 ko denge" as the 5th, where the sentence is plainly about a day. */
export function later(toks: string[], today: string, loose = false): Later | undefined {
  const spans: [number, number][] = [];
  let on: string | undefined;
  let at: string | undefined;
  let part: string | undefined;
  const taken = new Set<number>();
  const take = (a: number, b: number) => {
    let end = b;
    while (end < toks.length && TAIL.has(toks[end]) && end - b < 1) end++;
    spans.push([a, end]);
    for (let k = a; k < end; k++) taken.add(k);
  };
  const day = (iso: string, a: number, b: number) => {
    if (on !== undefined) return;
    on = iso;
    take(a, b);
  };

  /* A clock time first, so its number is not taken for a date. */
  for (let i = 0; i < toks.length && at === undefined; i++) {
    if (!OCLOCK.has(toks[i])) continue;
    const m = valueAt(toks[i - 1]);
    const h = valueAt(toks[i - 2]);
    const split = h !== undefined && m !== undefined && /^\d{2}$/.test(toks[i - 1]) && h <= 24 && m < 60 && !NUMBER_WORDS[toks[i - 2]]?.mult;
    const hour = split ? h : m;
    if (hour === undefined || hour > 24) continue;
    const near = toks.slice(Math.max(0, i - 4), i + 2);
    const said = PARTS.find(([w]) => near.some((t) => w.has(t)))?.[1];
    const pm = toks[i] === "pm" || (toks[i] !== "am" && (said ? said >= "14:00" : hour < 8));
    at = `${two(pm && hour < 12 ? hour + 12 : hour)}:${split ? two(m!) : "00"}`;
    take(split ? i - 2 : i - 1, i + 1);
  }
  // "At 5", "at 10:30".
  const spot0 = at === undefined ? toks.findIndex((t, i) => t === "at" && valueAt(toks[i + 1]) !== undefined && valueAt(toks[i + 1])! <= 12) : -1;
  if (spot0 >= 0) {
    const h = valueAt(toks[spot0 + 1])!;
    const mins = /^[0-5]\d$/.test(toks[spot0 + 2] ?? "");
    at = `${two(h < 8 ? h + 12 : h)}:${mins ? toks[spot0 + 2] : "00"}`;
    take(spot0, spot0 + (mins ? 3 : 2));
  }
  toks.forEach((t, i) => {
    if (taken.has(i)) return;
    const p = PARTS.find(([w]) => w.has(t));
    if (p) {
      part ??= p[1];
      take(i, i + 1);
      if (t === "tonight") on ??= today;
    }
  });

  for (let i = 0; i < toks.length && on === undefined; i++) {
    const t = toks[i];
    if (taken.has(i)) continue;
    const n = valueAt(t);
    const next = toks[i + 1] ?? "";
    const dom = n !== undefined && n >= 1 && n <= 31 && Number.isInteger(n) ? n : undefined;
    const monthAt = (k: number) => {
      const t = toks[k] ?? "";
      let m = MONTHS.findIndex((w) => w.has(t));
      // "मार्चला", "માર્ચે": the ending is part of the word.
      if (m < 0 && t.length > 3 && t.charCodeAt(0) >= 0x900) m = MONTHS.findIndex((w) => [...w].some((x) => x.length > 2 && x.charCodeAt(0) >= 0x900 && t.startsWith(x) && t.length - x.length <= 4));
      return m < 0 ? undefined : m + 1;
    };
    if (t === "day" && next === "after" && toks[i + 2] === "tomorrow") day(addDays(today, 2), i, i + 3);
    else if (dom !== undefined && ORDINAL.test(next)) {
      const k = toks[i + 2] === "of" ? i + 3 : i + 2;
      const m = monthAt(k);
      let lead = i;
      while (["the", "on", "by"].includes(toks[lead - 1] ?? "")) lead--;
      day(onThe(dom, today, m), lead, m ? k + 1 : i + 2);
    } else if (dom !== undefined && monthAt(i + 1)) day(onThe(dom, today, monthAt(i + 1)), i, i + 2);
    else if (monthAt(i) && valueAt(next) !== undefined && valueAt(next)! <= 31) day(onThe(valueAt(next)!, today, monthAt(i)), i, i + 2 + (ORDINAL.test(toks[i + 2] ?? "") ? 1 : 0));
    else if (dom !== undefined && DATE_OF.has(next)) day(onThe(dom, today), i, i + 2);
    else if (FIRST.has(t) && DATE_OF.has(next)) day(onThe(1, today), i, i + 2);
    else if (n !== undefined && DAYS.has(next) && (AFTER.has(toks[i + 2] ?? "") || AFTER.has(toks[i - 1] ?? "") || /^(in|mein|me|में|નાં|માં|ne)$/.test(toks[i + 2] ?? "") || toks[i - 1] === "in" || /सांनी$|सात$|માં$/.test(next))) {
      const lead = toks[i - 1] === "in" || AFTER.has(toks[i - 1] ?? "") ? i - 1 : i;
      day(addDays(today, Math.round(n)), lead, i + 2 + (AFTER.has(toks[i + 2] ?? "") || /^(in|mein|me|में|ne)$/.test(toks[i + 2] ?? "") ? 1 : 0));
    } else if (NEXT.has(t) && WEEK.has(next)) day(addDays(today, 7), i, i + 2);
    else if (WEEK.has(t) && AFTER.has(next)) day(addDays(today, 7 * (valueAt(toks[i - 1]) ?? 1)), valueAt(toks[i - 1]) !== undefined ? i - 1 : i, i + 2);
    else if (NEXT.has(t) && MONTH.has(next)) day(monthStart(addDays(monthStart(today), 32)), i, i + 2);
    else if (MONTH.has(t) && (ENDS.has(next) || ENDS.has(toks[i + 2] ?? ""))) day(addDays(monthStart(addDays(monthStart(today), 32)), -1), i, ENDS.has(next) ? i + 2 : i + 3);
    else if (loose && dom !== undefined && /^(ko|को|ला|ne|ને|tak|तक|sudhi|સુધી|paryant|पर्यंत)$/.test(next)) day(onThe(dom, today), i, i + 1);
  }
  if (on === undefined) {
    const spot = (w: Set<string>) => toks.findIndex((t, i) => !taken.has(i) && w.has(t));
    const wd = toks.findIndex((t) => weekdayOf(t) >= 0);
    const after = spot(DAY_AFTER);
    const tom = spot(TOMORROW);
    const now = spot(TODAY);
    if (after >= 0) day(addDays(today, 2), after, after + (/^(divse|दिवशी|દિવસે)$/.test(toks[after + 1] ?? "") ? 2 : 1));
    else if (wd >= 0) {
      const want = weekdayOf(toks[wd]);
      const gap = (want - weekday(today) + 7) % 7 || 7;
      const lead = NEXT.has(toks[wd - 1] ?? "") || toks[wd - 1] === "on" ? wd - 1 : wd;
      day(addDays(today, gap), lead, wd + 1);
    } else if (tom >= 0) day(addDays(today, 1), tom, tom + 1);
    else if (now >= 0) day(today, now, now + 1);
  }
  at ??= part;
  return on === undefined && at === undefined ? undefined : { on, at, spans };
}

/* ───────── the note itself ───────── */

/** "Yaad dilana ki…", "remind me to…": asking to remember, which is not part of what is remembered. */
const ASKING = [
  /(?:(?:mujhe|mujhko|mereko|humein|please|zara|jara|galla|bhai) )*(?:yaad|yad) (?:dila\S*|dilwa\S*|karwa\S*|kara\S*|rakh\S*|karav\S*|karaav\S*|apav\S*|devdav\S*|karje)(?: (?:dena|do|dijiye|dijiyega|lena|lo|deje|dejo|aapje|de|na|karo))*(?: (?:ki|ke|kii))?/,
  /(?:please |galla |hey )*(?:remind me|remember|dont let me forget|make a note|note down|keep a note|note this|set a reminder|put a reminder|reminder)(?: (?:to|that|about|of|for))*/,
  /(?:reminder|note) (?:laga\S*|set|kar\S*|likh\S*|bana\S*)(?: (?:do|dena|lo|lena|karo|kar|ki))*/,
  /(?:bhool\S*|bhul\S*) (?:mat|nahi|na)(?: \S+)?|(?:mat|na) (?:bhool\S*|bhul\S*)(?: (?:jana|jaun|jau))?/,
  /(?:(?:मुझे|मुझको|हमें|प्लीज|ज़रा|जरा|गल्ला) )*याद (?:दिला\S*|करा\S*|करवा\S*|रख\S*)(?: (?:देना|दो|दीजिए|दीजिएगा|लेना|लो))*(?: कि)?/,
  /(?:रिमाइंडर|नोट) (?:लगा\S*|कर\S*|सेट|लिख\S*)(?: (?:दो|देना|लो|लेना|करो|कि))*/,
  /(?:भूल\S*) (?:मत|नहीं|न)(?: \S+)?|(?:मत) भूल\S*/,
  /(?:(?:मला|जरा|प्लीज) )*(?:आठवण|लक्षात) (?:कर\S*|ठेव\S*|आण\S*|दे\S*|द्या)(?: (?:दे|द्या|देशील|दया|की))*/,
  /विसर\S* (?:नको\S*|नाही|नकोस)/,
  /(?:(?:મને|જરા|પ્લીઝ) )*યાદ (?:કરાવ\S*|અપાવ\S*|રાખ\S*|દેવડાવ\S*|કર\S*)(?: (?:દેજે|દેજો|આપજે|દો|કે))*/,
  /ભૂલ\S* (?:નહીં|નહિ|નહી)/,
].map((r) => new RegExp(` (?:${r.source})(?= )`, "u"));

const LEAD = W("ki|ke|kii|that|to|about|aur|and|ab|bhai|ok|haan|galla|कि|और|की|કે|અને");
const LAST = W("hai|he|h|hain|please|ok|ko|ka|ke|ki|ye|yeh|na|है|हैं|को|का|की|के|यह|आहे|आहेत|છે|ને|bhi|भी");

/** Cut a sentence down to what is to be remembered, and when. */
export function noteFrom(text: string, today: string, loose = false): { text: string; asked: boolean; when?: Later } {
  const words = text.trim().replace(/[।|]+/g, " ").split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalize(w).replace(/ /g, "\u0001") || "\u0002");
  /** Which words a pattern covers, by the letters it covers. */
  const drop = new Set<number>();
  const line = ` ${norm.join(" ")} `;
  const starts: number[] = [];
  let pos = 1;
  for (const w of norm) {
    starts.push(pos);
    pos += w.length + 1;
  }
  let asked = false;
  for (const r of ASKING) {
    const m = r.exec(line);
    if (!m) continue;
    asked = true;
    starts.forEach((s, i) => s > m.index && s < m.index + m[0].length && drop.add(i));
  }
  // Dates are found in the plain words: "5th" and "10:30" are two words each there.
  const flat: string[] = [];
  const owner: number[] = [];
  norm.forEach((w, i) => {
    if (drop.has(i)) return;
    for (const t of w.split("\u0001")) if (t !== "\u0002") flat.push(t), owner.push(i);
  });
  const when = later(flat, today, loose);
  for (const [a, b] of when?.spans ?? []) for (let k = a; k < b; k++) drop.add(owner[k]);

  const left = words.map((w, i) => [w, norm[i], drop.has(i)] as const).filter(([, , d]) => !d);
  while (left.length && LEAD.has(left[0][1])) left.shift();
  while (left.length && LAST.has(left[left.length - 1][1])) left.pop();
  const out = left.map(([w]) => w).join(" ").replace(/^[\s,.;:-]+|[\s,.;:!?-]+$/g, "");
  return { text: out.charAt(0).toUpperCase() + out.slice(1), asked, when };
}
