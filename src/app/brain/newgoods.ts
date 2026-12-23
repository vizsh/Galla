/* Goods this shop doesn't list yet. "Naya item Red Bull 125", "Crocin 650 ka daam 30 rupaye", "98 ka aata hai,
   125 ka bikta hai": what a thing is called and what it sells for, out of a spoken sentence. A figure can belong
   to the name, count the pieces or be the price. Its place and the words around it decide; when they don't, Galla asks.
   Once the price is known the goods go on the list, and what was first said about them is done in the same "haan". */
import { kindOf, sameItem, toItem } from "../data/imports.ts";
import type { Draft } from "../data/ledger.ts";
import type { FullLang, Item, ShopData, UnitId } from "../data/types.ts";
import type { Answer, Choice, Pending } from "./answer.ts";
import * as F from "./format.ts";
import { t, type Key, type Params } from "./format.ts";
import { MONEY, UNIT_WORDS } from "./lexicon.ts";
import type { Context, Parse } from "./nlu.ts";
import { numbersIn, STRENGTHS, type NumberRef } from "./numbers.ts";
import { nm, type Reply } from "./reply.ts";
import { normalize } from "./text.ts";

export type Fresh = {
  name: string;
  price?: number;
  cost?: number;
  unit?: UnitId;
  /** Already known in this kind of shop, only not ticked in this one. */
  id?: string;
  /** "Crocin 650" with nothing more: 650 may be its price after all, and then the name is only "Crocin". */
  maybe?: { name: string; price: number };
};

/** Goods named beside a listed thing's words that this shop doesn't list: "20 crocin". */
export type Stray = { word: string; qty?: number; unit?: string; id?: string };

const W = (s: string) => new Set(s.split(/\s+/).map((w) => (w === "@" ? w : normalize(w))).filter(Boolean));

/* ───────── words ───────── */

const NEW = W("naya naye nayi nayaa nai new nava navi nave navin naveen navu नया नयी नई नये नए नवीन नवा नवी नवे नवं નવો નવી નવું નવા નવાં");
const THING = W(
  "item items itam aitam aitem product products saaman saman samaan saamaan cheez cheezein chiz chij vastu maal article articles " +
    "आइटम आयटम आयटेम आईटम सामान चीज चीज़ चीजें चीज़ें वस्तू वस्तु माल प्रोडक्ट प्रॉडक्ट આઇટમ આઈટમ વસ્તુ વસ્તુઓ માલ સામાન ચીજ પ્રોડક્ટ",
);
const ADD = W("add jodo jod jodna jodni jodiye jodu jodun joden put dalo daalo daal dalna daalna daalu enter include जोड़ो जोड़ जोड़ना जोड़नी जोड़िए जोडो जोड ऐड एड अॅड ॲड डालो डाल डालना जोडा टाका टाक टाकू टाकायची टाकायचं घाला ઉમેરો ઉમેર ઉમેરી ઉમેરજો ઉમેરું ઉમેરવી ઉમેરવું ઉમેરવાની નાખો જોડો એડ umero umerva taka takaa");
const LIST = W("list suchi yadi yaadi yadit yaadit yadima yaadima लिस्ट सूची यादी यादीत लिस्टमध्ये लिस्टमें લિસ્ટ યાદી યાદીમાં લિસ્ટમાં");
const INTO = W("mein me main to in into on my our the shop dukaan dukan madhye ma maa में मध्ये दुकान દુકાન દુકાનની માં");
/** Words around a request that are never part of a name. */
const ROUND = W(
  "hum ham we i it its humne hamne maine hamare apne now have started shuru kiya kar हम हमने मैंने हमारे शुरू किया आम्ही मी અમે હું shuruat karo kar kardo karna karni karu karun kijiye kijiyega karein kara kari karva do de dena dedo dijiye lo hai h he hain please pls bhi ek a an one ka ki ke of is are ab abse aur and plus also naam name called wala wali wale likho likh rakho rakhna rakh save " +
    "करो कर करना करनी करूं करूँ कीजिए दो दे देना दीजिए लो है हैं भी एक का की के अब और नाम वाला वाली वाले लिखो रखो रखना करा करायचं करायची आहे आहेत ला चा ची चे आणि पण नाव ठेवा " +
    "કરો કર કરવી કરવું કરવાની દો છે પણ એક નો ની નું ના હવે અને નામ વાળી વાળું રાખો",
);
const PRICE = W("rate price prices daam dam bhav bhaav kimat keemat kimmat mrp costs at @ for रेट दाम भाव कीमत क़ीमत किंमत दर एमआरपी ભાવ કિંમત રેટ દામ એમઆરપી");
const COST = W("milta milti milte मिलता मिलती मिलते मिळतो मिळते मिळतं मिळतात મળે મળતો મળતી મળતું cost pay paying kharid kharidi khareed kharida kharide kharidte aata aati aate padta padti padte padega buying buy bought purchase landing खरीद खरीदी खरीदा खरीदते आता आती आते पड़ता पड़ती पड़ते पडतो पडते पडतं पडतात येतो येते येतं ખરીદ ખરીદી પડે આવે");
const SELL = W("bikta bikti bikte bechta bechti bechte bechna bechni bechenge bechunga bechungi bechu bechun bikri becho bikega sell sells selling sale बिकता बिकती बिकते बेचता बेचती बेचते बेचना बेचनी बेचेंगे बिक्री विकतो विकते विकतात विकता विकायचं विकायचा विकायची विक्री વેચીએ વેચું વેચાય વેચાણ વેચવું વેચવાનું વેચવાના વેચવાની વેચાશે");
/** "12 ka aata hai", "98 padta hai": what it usually costs the shop. A purchase is something that has happened. */
const USUALLY = W("milta milti milte मिलता मिलती मिलते मिळतो मिळते मिळतं मिळतात મળે મળતો મળતી મળતું aata aati aate padta padti padte padega kharidte kharidti khareedte आता आती आते पड़ता पड़ती पड़ते पडता पडती खरीदते पडतो पडते पडतं पडतात येतो येते येतं येतात પડે આવે ખરીદીએ padto");
const BUYING = / (?:(?:kharid|khareed|kharidi|purchase|buying|cost|landing|खरीद|खरीदी|खरेदी|ખરીદ|ખરીદી)(?: (?:ka|ki|ke|का|की|के))?(?: (?:price|rate|bhav|bhaav|daam|dam|kimat|keemat|भाव|रेट|दाम|कीमत|किंमत|ભાવ|કિંમત|રેટ))|(?:kharid|khareed|खरीद|खरेदी|ખરીદ) (?=\d|₹|rs )|costs? (?:me|us) |(?:i|we) (?:buy|get|pay) )/;
/** "Hum Paper Boat bhi rakhte hain, 30 ka": kept in the shop. With a price beside it, that is what it sells for. */
const KEEPS = W("rakhte rakhta rakhti rakhna rakhi rakha rakhe stock stocking keep keeping bech रखते रखता रखती रखना रखी रखा रखे बेच ठेवतो ठेवतात ठेवलं ठेवला ठेवली રાખીએ રાખું રાખ્યું રાખી રાખ્યા");
const PER = W("per ka ki ke har each prati ek / प्रति का की के हर एक चा ची चे દર નો ની નું એક");
/** Something happened, or is wanted: not a request to put a name on the list. */
const ELSE = W("udhaar udhar udhari khata khate jama khatam khattam finished diya diye gave becha bechi biki bika sold liya liye took उधार उधारी जमा ख़त्म खत्म दिया दिए बेचा बिका लिया लिए दिले विकले घेतले संपले ઉધાર જમા ખલાસ આપ્યા વેચ્યા લીધા aaya aaye aayi aagaya aayega aayegi aaenge mangana mangwana mangao mangau mangwa order kab kahan yaad remind note arrived received came when आया आए आयी आई आयेगा मंगाना मंगवाना मंगाओ कब याद आला आली आले मागवा मागवायचं कधी આવ્યો આવ્યા આવી આવ્યું મંગાવવાનું ક્યારે");
/** Names that begin with a figure. */
const STARTS_WITH = /^(7 up|5 star|five star|50 50|3 roses|2 minute|2 in 1|3 in 1|555|502|501)\b/;
/** Sizes goods are packed in, when a weight is all that was said. */
const PACKS = new Set([0.25, 0.5, 1, 2, 3, 5, 10, 25]);

/* ───────── reading one ───────── */

type Word = { raw: string; n: string };
/** Spoken words as they stand, with "₹125", "125/-" and "@40" taken apart. "250ml" and "7Up" stay whole. */
const wordsOf = (text: string): Word[] =>
  text
    .replace(/(\d),(?=\d{2,3}\b)/g, "$1")
    .replace(/₹\s*/g, " ₹ ")
    .replace(/@\s*/g, " @ ")
    .replace(/(\d)\s*\/-/g, "$1 ₹ ")
    .replace(/([\d०-९૦-૯])(rs|rupees?|rupaye|रुपये|रुपए|रु|રૂપિયા|રૂ)(?=$|[\s.,])/giu, "$1 $2")
    .replace(/(^|\s)(rs)\.?\s*(?=\d)/gi, "$1rs ")
    .replace(/[:=]/g, " ")
    .split(/\s+/)
    .map((x) => x.replace(/^["'“”‘’([]+|["'“”‘’)\].?!।]+$/g, ""))
    .filter(Boolean)
    .map((raw) => ({ raw, n: raw === "@" ? "@" : normalize(raw) }));

const hasLetters = (w: string) => /\p{L}[\p{L}\p{M}]/u.test(w);
/** Marathi and Gujarati write "of" onto the word: "क्रोसिनची किंमत", "ક્રોસિનનો ભાવ". */
const OF_END = /^(?!मिरची$|मिर्ची$)(.{2,}?)(?:ची|चा|चे|चं|च्या|નો|ની|નું|ના)$/u;

const tidy = (ws: Word[]) =>
  ws
    .map(({ raw, n }, i) => (/^[a-z]/.test(raw) && raw === raw.toLowerCase() && !(UNIT_WORDS[n] && /^\d/.test(ws[i - 1]?.raw ?? "")) ? raw[0].toUpperCase() + raw.slice(1) : raw))
    .join(" ");

/** One thing and what it sells for. `strengths`: in this shop a bare figure after a name is as likely part of it ("Crocin 650"). */
function readOne(all: Word[], strengths: boolean): Fresh | undefined {
  const edge = (w?: Word) => !w || ROUND.has(w.n) || INTO.has(w.n) || ADD.has(w.n);
  let a = 0;
  let z = all.length;
  while (a < z && edge(all[a])) a++;
  while (z > a && edge(all[z - 1])) z--;
  const ws = all.slice(a, z);
  const n = ws.map((w) => w.n);
  if (!ws.length || ws.length > 16) return undefined;
  let nums = numbersIn(n, new Set(), new Set());
  // "7 Up", "5 Star": the figure is how the name begins.
  if (nums[0]?.start === 0 && nums.length > 1 && !nums[0].money && (STARTS_WITH.test(n.join(" ")) || !/^\d/.test(n[0]))) nums = nums.slice(1);
  const last = nums[nums.length - 1];
  const size = (x: NumberRef) => x.unit === "g" || x.unit === "ml" || (!!x.unit && x !== last) || ((x.unit === "kg" || x.unit === "l") && PACKS.has(x.v));
  const free = nums.filter((x) => !size(x));

  /* "98 ka aata hai, 125 ka bikta hai" says it after the figure; "kharid 98, bikri 125" before. */
  const bought = BUYING.test(` ${all.map((w) => w.n).join(" ")} `);
  const cue = (from: number, to: number) => {
    for (let i = from; i < to; i++) if (COST.has(n[i]) || SELL.has(n[i]) || PRICE.has(n[i])) return COST.has(n[i]) || /^(me|us)$/.test(n[i + 1] ?? "") ? ("cost" as const) : ("price" as const);
    return undefined;
  };
  const after = free.length > 0 && !!cue(free[free.length - 1].end, n.length);
  let price: NumberRef | undefined;
  let cost: NumberRef | undefined;
  free.forEach((x, i) => {
    const c = after ? cue(x.end, free[i + 1]?.start ?? n.length) : cue(i ? free[i - 1].end : 0, x.start);
    // "Red Bull cost 125" is what it sells for, when no other figure is given.
    if (c === "cost" && (free.length > 1 || bought || !n.includes("cost"))) cost = x;
    else if (c) price = x;
  });
  // "We pay 12 for Maggi", "Maggi ka kharid bhav 12": one figure, and it is what the shop pays.
  if (bought && free.length === 1) [cost, price] = [free[0], undefined];
  const rest = free.filter((x) => x !== cost);
  price ??= rest.filter((x) => x.money).pop();
  const plainly = !!price;
  price ??= rest.filter((x) => n.slice(0, x.start).some(hasLetters)).pop();

  const taken = new Set<number>();
  const take = (x?: NumberRef) => {
    if (!x) return;
    for (let i = x.start; i < x.end; i++) taken.add(i);
    for (const i of [x.start - 1, x.end]) if (MONEY.has(n[i] ?? "")) taken.add(i);
  };
  take(price);
  take(cost);
  n.forEach((w, i) => (COST.has(w) || SELL.has(w) || KEEPS.has(w) || PRICE.has(w) || MONEY.has(w)) && taken.add(i));
  /* "60 rupaye kilo", "30 ka patta". */
  let unit = price && !size(price) ? UNIT_WORDS[n[price.end - 1]]?.unit : undefined;
  for (let i = (price?.end ?? n.length) as number, k = 0; !unit && price && i < n.length && k < 3; i++, k++) {
    if (UNIT_WORDS[n[i]]) {
      unit = UNIT_WORDS[n[i]].unit;
      taken.add(i);
    } else if (!MONEY.has(n[i]) && !PER.has(n[i])) break;
  }

  // "90 rupaye kilo aata hai, 120 mein bechte hain": said once, meant for both.
  if (!unit && cost) unit = UNIT_WORDS[n[cost.end - 1]]?.unit ?? UNIT_WORDS[n[cost.end]]?.unit ?? (MONEY.has(n[cost.end] ?? "") ? UNIT_WORDS[n[cost.end + 1]]?.unit : undefined);

  /* The name: the first run of words that nothing else has claimed. */
  let name: Word[] = [];
  for (let i = 0; i < ws.length && !name.length; i++) {
    if (taken.has(i)) continue;
    let e = i;
    while (e < ws.length && !taken.has(e)) e++;
    let [f, l] = [i, e];
    while (f < l && edge(ws[f])) f++;
    while (l > f && edge(ws[l - 1])) l--;
    // "Shelcal 500 ka patta 120 ka hai": what it is sold in, not its name.
    if (l - f > 2 && UNIT_WORDS[n[l - 1]] && OF_PRICE.test(n[l - 2])) {
      unit ??= UNIT_WORDS[n[l - 1]].unit;
      for (l -= 1; l > f && edge(ws[l - 1]); ) l--;
    }
    const run = ws.slice(f, l);
    if (run.some((w) => hasLetters(w.n))) {
      const end = PRICE.has(n[l] ?? "") ? OF_END.exec(run[run.length - 1].raw)?.[1] : undefined;
      name = end ? [...run.slice(0, -1), { raw: end, n: normalize(end) }] : run;
    }
    i = e;
  }
  if (!name.length || name.length > 7) return undefined;
  const made: Fresh = { name: tidy(name), price: price?.v, cost: cost?.v, unit: unit === "g" || unit === "ml" ? undefined : unit === "case" ? "box" : unit };
  // "Naya item Crocin 650": the tablet's strength, or what it costs? Asking takes one tap; guessing wrong spoils the list.
  if (strengths && price && !plainly && !price.unit && nums.length === 1 && price.end === n.length && STRENGTHS.has(price.v)) {
    const figure = ws[price.start].raw;
    return { ...made, name: `${made.name} ${figure}`, price: undefined, maybe: { name: made.name, price: price.v } };
  }
  return made;
}

/** "Red Bull 125, Sting 20 aur Limca 40". "Head and Shoulders 5" is one thing: "and" parts goods only when each has a figure. */
function readAll(said: string, strengths: boolean): Fresh[] {
  // "New item Sting 20, comes at 16", "…, I get it for 16".
  const text = said.replace(/\b(?:it )?comes (?:in )?(?:at|for)\b|\b(?:i|we) (?:get|buy) (?:it|them|one|these) (?:at|for)\b/gi, "kharid");
  const out: Fresh[] = [];
  /* "Doraemon Box, Rs 80", "26 ला पडते, 30 ला विकतो": a piece without a name goes on about the one before. */
  const nameless = (x: string) => wordsOf(x).every(({ n }) => !hasLetters(n) || PRICE.has(n) || COST.has(n) || SELL.has(n) || MONEY.has(n) || ROUND.has(n) || INTO.has(n) || PER.has(n) || !!UNIT_WORDS[n]);
  const parts: string[] = [];
  for (const x of text.split(/,(?!\d{2,3}(?!\d))|[;\n।+]/)) {
    if (!x.trim()) continue;
    if (parts.length && nameless(x)) parts[parts.length - 1] += ` ${x}`;
    else parts.push(x);
  }
  for (const part of parts) {
    const both = part.split(/\s(?:and|&|n)\s/i);
    const pieces = (both.length > 1 && both.every((x) => /[\d०-९૦-૯]/.test(x)) ? both : [part]).flatMap((x) => x.split(/\s(?:aur|ane|ani|और|आणि|અને)\s/i));
    // Two figures and one name: "98 ka aata hai aur 125 ka bikta hai".
    const each = pieces.map((x) => readOne(wordsOf(x), strengths && pieces.length === 1));
    if (each.filter(Boolean).length > 1) out.push(...each.filter((x): x is Fresh => !!x));
    else {
      const one = readOne(wordsOf(part), strengths);
      if (one) out.push(one);
    }
  }
  return out;
}

/* ───────── asking for it ───────── */

/** Where the sentence asks for something to go on the list, by word: "naya item …", "… list mein jodo". */
function requestIn(n: string[]): Set<number> | undefined {
  const hit = new Set<number>();
  n.forEach((w, i) => {
    if (NEW.has(w)) {
      const k = THING.has(n[i + 1] ?? "") ? i + 1 : ROUND.has(n[i + 1] ?? "") && THING.has(n[i + 2] ?? "") ? i + 2 : -1;
      for (let j = i; j <= k; j++) hit.add(j);
    }
    if (!ADD.has(w)) return;
    const thing = [i + 1, i + 2, i - 1].find((k) => /^(items?|itam|aitam|aitem|products?|आइटम|आयटम|आयटेम|आईटम|वस्तू|प्रोडक्ट|प्रॉडक्ट|આઇટમ|આઈટમ|વસ્તુ|પ્રોડક્ટ)$/.test(n[k] ?? "") && (k !== i + 2 || ROUND.has(n[i + 1])));
    if (thing !== undefined) [i, thing].forEach((j) => hit.add(j));
  });
  // "List mein Kinder Joy daal do", "add Kinder Joy to my list": the name may stand between the two.
  const list = n.findIndex((w) => LIST.has(w));
  const verb = n.findIndex((w) => ADD.has(w) || KEEPS.has(w) || /^(likho|likh|rakho|rakh|लिखो|लिख|रखो|रख|लिहा|ठेवा|લખો|રાખો)$/.test(w));
  if (list >= 0 && verb >= 0) {
    [list, verb].forEach((j) => hit.add(j));
    for (const step of [1, -1]) for (let j = list + step; j >= 0 && j < n.length && INTO.has(n[j]); j += step) hit.add(j);
  }
  // "Type C cable 65W, 399 ka add karo": the price is said, so it is no delivery.
  const end = n.findIndex((w, i) => ADD.has(w) && i > 1 && n.slice(i + 1).every((x) => ROUND.has(x)));
  if (end > 0 && (OF_PRICE.test(n[end - 1]) || MONEY.has(n[end - 1])) && /\d/.test(n.slice(Math.max(0, end - 3), end).join(" "))) hit.add(end);
  return hit.size ? hit : undefined;
}

const OF_PRICE = /^(ka|ki|ke|का|की|के|चा|ची|चे|ला|નો|ની|નું|ના|wala|wali|wale|वाला|वाली)$/;

type Look = {
  /** A word with no meaning in any of the languages: likely a name. */
  strange: (w: string) => boolean;
  /** Bare figures after a name are often part of it here. */
  strengths: boolean;
  question: boolean;
};

/** "Naya item Red Bull 125", "add item Sting 20, Limca 40", "Red Bull list mein jodo". An empty list: asked for, but nothing named. */
export function askedToAdd(text: string, look: Look): Fresh[] | undefined {
  const ws = wordsOf(text.replace(/[,;\n]/g, " , "));
  const n = ws.map((w) => w.n);
  const hit = requestIn(n);
  if (!hit) return undefined;
  const others = n.filter((_, i) => !hit.has(i));
  if (others.some((w) => ELSE.has(w))) return undefined;
  const list = readAll(ws.filter((_, i) => !hit.has(i)).map((w) => (w.raw === "," ? "," : w.raw)).join(" ").replace(/ ,/g, ","), look.strengths);
  // "Naya item kaise jodu?" is answered the same way: say its name and price.
  const named = list.filter((f) => f.price !== undefined || f.maybe || f.name.split(" ").some((w) => look.strange(normalize(w))));
  if (named.length) return look.question && !named.some((f) => f.price) ? undefined : named;
  return n.some((w) => ADD.has(w)) || (!look.question && others.every((w) => ROUND.has(w) || INTO.has(w) || w === ",")) ? [] : undefined;
}

/** "Crocin 650 ka daam 30 rupaye", "Red Bull 98 ka aata hai 125 ka bikta hai": a price for something the shop doesn't list. */
export function pricedGoods(text: string, look: Look): Fresh[] | undefined {
  if (look.question) return undefined;
  const n = wordsOf(text).map((w) => w.n);
  const at = numbersIn(n, new Set(), new Set());
  const x = ` ${n.join(" ")} `;
  // "30 ka", "45 rupaye", and in English "we stock it at 110", "it is 45 rupees each".
  const kept = n.some((w) => KEEPS.has(w)) && (at.some((y) => y.money || OF_PRICE.test(n[y.end] ?? "")) || / (we|i) (?:(?:now|also) )*(?:stock|keep) .* (?:at|for|@) /.test(x));
  const each = / (?:is|are) (?:now )?(?:₹ |rs )?\d+(?: (?:₹|rs|rupees|rupee))?(?: (?:each|only|per \S+))? $/.test(x) && (/ each /.test(x) || at.some((y) => y.money));
  const says = kept || each || n.some((w) => (PRICE.has(w) && !["at", "for", "@"].includes(w)) || SELL.has(w) || USUALLY.has(w)) || at.some((x) => /^(ka|ki|ke|का|की|के)$/.test(n[x.end] ?? "") && /^(hai|h|है)$/.test(n[x.end + 1] ?? ""));
  // "Crocin 650 ka rate", "price of LED tube 20 W" ask for a price. "… ka daam 30", "30 ka hai", "30 rupaye" and "30 mein bechte hain" give one.
  const priced = n.findIndex((w) => PRICE.has(w));
  const firm = n.some((w) => SELL.has(w) || USUALLY.has(w)) || at.some((y) => y.money || (OF_PRICE.test(n[y.end] ?? "") && !PRICE.has(n[y.end + 1] ?? "")) || /^(is|are)$/.test(n[y.start - 1] ?? "") || (priced >= 0 && priced < y.start && n[priced + 1] !== "of"));
  if (!says || !firm || !at.length || n.some((w) => ELSE.has(w))) return undefined;
  const list = readAll(text, false).filter((f) => (f.price ?? f.cost) !== undefined && f.name.split(" ").some((w) => look.strange(normalize(w))));
  return list.length ? list : undefined;
}

/** What a listed thing is bought at, and perhaps sold at: "Maggi 12 ka aata hai, 14 ka bikta hai", "Maggi ka carton 576 mein padta hai". */
export function ratesOf(text: string): { cost: number; price?: number; per?: { n: number; unit: string } } | undefined {
  const ws = wordsOf(text.replace(/[,;]/g, " "));
  const n = ws.map((w) => w.n);
  if (n.some((w) => ELSE.has(w)) || !(n.some((w) => USUALLY.has(w)) || BUYING.test(` ${n.join(" ")} `))) return undefined;
  const got = readOne(ws, false);
  if (!got?.cost) return undefined;
  const pack = numbersIn(n, new Set(), new Set()).find((x) => x.unit && !x.money && x.v !== got.cost);
  const bare = pack ? undefined : n.map((w) => UNIT_WORDS[w]?.unit).find((u) => u === "case" || u === "dozen");
  return { cost: got.cost, price: got.price, per: pack ? { n: pack.v, unit: pack.unit! } : bare ? { n: 1, unit: bare } : undefined };
}

/** Said for a carton or a dozen, kept for one. Undefined when nobody can know how many are in it. */
export function forOne(it: Item, cost: number, per?: { n: number; unit: string }): { cost: number; pieces: number } | undefined {
  if (!per) return { cost, pieces: 1 };
  const each = per.unit === "case" ? (it.caseSize > 1 ? it.caseSize : 0) : per.unit === "dozen" && it.unit !== "dozen" ? 12 : per.unit === it.unit || ["pc", "pack", "bottle", "strip"].includes(per.unit) ? 1 : per.unit === "g" && it.unit === "kg" ? 0.001 : 0;
  return each ? { cost: Math.round((cost / (per.n * each)) * 100) / 100, pieces: per.n * each } : undefined;
}

/** "Add Red Bull 125": a name and a figure, with nothing to say it is anything else. In a medical shop "Crocin 650 30" is a tablet and its price. */
export function addedPlainly(text: string, look: Look): Fresh[] | undefined {
  const ws = wordsOf(text);
  const n = ws.map((w) => w.n);
  const adds = ADD.has(n[0] ?? "") && !/^\d/.test(n[1] ?? "");
  const tablet = look.strengths && /^(?:\p{L}[\p{L}\p{M}]* ){1,3}\d+ (?:(?:₹|rs) )?\d+(?: (?:₹|rs|rupaye|rupees|रुपये|रुपए|રૂપિયા))?$/u.test(n.join(" ")) && STRENGTHS.has(Number(n.find((w) => /^\d/.test(w))));
  if (!(adds || tablet) || look.question) return undefined;
  const list = readAll(adds ? text.trim().replace(/^\S+\s*/, "") : text, look.strengths);
  return list.length && list.every((f) => (f.price !== undefined || f.maybe) && f.name.split(" ").some((w) => look.strange(normalize(w)))) ? list : undefined;
}

/** The answer to "what does it sell for?": "30", "98 ka aata hai, 125 mein bechte hain", "60 rupaye kilo". */
export function priceFor(f: Fresh, said: string): Fresh | undefined {
  const x = readOne([{ raw: "thing", n: "thing" }, ...wordsOf(said.replace(/[,;]/g, " "))], false);
  if (!x || x.name !== "Thing" || x.price === undefined) return undefined;
  return { ...f, price: x.price, cost: x.cost ?? f.cost, unit: x.unit ?? f.unit, maybe: undefined };
}
/** The answer to "what is it called, and its price?": "Red Bull 125, Sting 20". */
export const namedNow = (text: string, look: Look): Fresh[] => readAll(text, look.strengths).filter((f) => f.price !== undefined || f.name.split(" ").some((w) => look.strange(normalize(w))));

/* ───────── on the list ───────── */

const usualOf = (s: ShopData, f: Fresh) => s.pack.items.find((i) => i.id === f.id) ?? sameItem(f.name, s.pack.items);

/** The goods as this shop will keep them. What kind of thing it is, its unit and its supplier come from the trade when they are known. */
export function newItem(s: ShopData, f: Fresh): Item {
  const usual = usualOf(s, f);
  const price = f.price!;
  if (usual) return { ...usual, price, cost: f.cost ?? Math.round(price * (usual.price > 0 ? usual.cost / usual.price : 0.85) * 100) / 100, costKnown: f.cost !== undefined || undefined, unit: f.unit ?? usual.unit };
  const kind = kindOf(f.name, s.pack);
  const like = kind.group ? s.pack.items.find((i) => i.group === kind.group && !i.service) : undefined;
  return toItem({ name: f.name, price, cost: f.cost ?? 0, unit: f.unit ?? like?.unit ?? "pc" }, [], s.pack);
}

/** The shop as it will be once these goods are on its list, so the rest of a sentence can already speak of them. */
export function withItems(s: ShopData, items: Item[]): ShopData {
  const add = items.filter((x) => !s.byId[x.id]);
  if (!add.length) return s;
  const each = <T>(v: (x: Item) => T) => Object.fromEntries(add.map((x) => [x.id, v(x)]));
  return {
    ...s,
    items: [...s.items, ...add],
    byId: { ...s.byId, ...each((x) => x) },
    stock: { ...s.stock, ...each(() => 0) },
    stockInfo: { ...s.stockInfo, ...each(() => ({ known: false, estimated: false })) },
    empty: false,
    dictKey: `${s.dictKey}+${add.map((x) => x.id + x.name).join("+")}`,
  };
}

/** The new goods among a set of entries. */
export const goodsIn = (drafts: Draft[] = []): Item[] => drafts.flatMap((d) => (d.kind === "item" ? [d.data] : []));

/** Goods that aren't on the list, by the name this kind of shop has for them. */
export const strayName = (L: FullLang, s: ShopData, x: Stray): string => {
  const usual = x.id ? s.pack.items.find((i) => i.id === x.id) : undefined;
  return usual ? F.itemName(L, usual) : x.word;
};
/** "2 Crocin", "5 kg Kaju". */
export const strayText = (L: FullLang, s: ShopData, x: Stray): string => {
  const unit = !x.unit || x.unit === "pc" ? undefined : ["g", "ml", "kg", "l"].includes(x.unit) ? x.unit : t(L, `unit_${x.unit === "case" ? "box" : x.unit}` as Key).toLowerCase();
  return [x.qty !== undefined && (x.qty !== 1 || unit) ? String(x.qty) : undefined, unit, strayName(L, s, x)].filter(Boolean).join(" ");
};

const sameName = (a: string, b?: string) => !!b && normalize(a) === normalize(b);

type Deps = {
  p: Parse;
  s: ShopData;
  ctx: Context;
  L: FullLang;
  R: Reply;
  tr: (k: Key, v?: Params) => string;
  pend: (x: Omit<Pending, "intent" | "yes" | "no"> & Partial<Pick<Pending, "yes" | "no">>) => void;
  /** It is listed already, at another price. */
  change: (it: Item, price?: number, cost?: number) => Answer;
};

/** Put goods on the list: ask for what is missing, then for one "haan". */
export function addGoods({ p, s, ctx, L, R, tr, pend, change }: Deps): Answer {
  let list = (p.ent.fresh ?? []).map((f) => ({ ...f }));
  if (!list.length) {
    R.wait = { intent: "item.add", need: "item" };
    return R.say("item_new_need").build();
  }
  const open = ctx.await?.intent === "item.add" ? ctx.await : undefined;
  const mine = list.length === 1 && !!open?.word && (sameName(list[0].name, open.word) || sameName(list[0].maybe?.name ?? "", open.word));
  // What the sentence was about before the price was missing.
  const then = mine ? open.then : undefined;
  if (mine && !list[0].id) list[0].id = open.ent?.fresh?.[0]?.id;
  const money = p.ent.money;
  if (money !== undefined && money > 0) {
    const gap = list.find((f) => !f.price);
    if (gap) gap.price = money;
    else if (list.length === 1) list[0].price = money;
  }

  /* Things the shop has already. */
  const known = list.flatMap((f) => {
    const it = f.id ? s.byId[f.id] : sameItem(f.name, s.items);
    return it ? [{ f, it }] : [];
  });
  if (known.length === list.length) {
    const other = known.find(({ f, it }) => f.cost || (f.price && f.price !== it.price));
    if (other) return change(other.it, other.f.price, other.f.cost);
    const { it } = known[0];
    R.facts.price = it.price;
    return R.say("item_have", (l, sp) => ({ item: nm(l, sp, it), price: F.rupees(it.price) })).ask(tr("f_stock_item", { item: F.itemName(L, it) }), tr("f_new_goods")).build();
  }
  list = list.filter((f) => !known.some((k) => k.f === f));
  // "Dr Fixit 340 aur Araldite 95", with Araldite listed at 90: one new thing and one new price.
  const dearer = known.filter(({ f, it }) => f.price && f.price !== it.price);

  const gap = list.find((f) => !f.price);
  if (gap) {
    const usual = usualOf(s, gap);
    const name = usual ? F.itemName(L, usual) : gap.name;
    if (then) R.say("item_new_ask", { word: name });
    else R.say("item_price_ask", { item: name });
    const options: Choice[] = [];
    if (gap.maybe) options.push({ label: tr("f_new_item_at", { item: gap.maybe.name, price: F.rupees(gap.maybe.price) }), say: tr("f_new_item_at", { item: gap.maybe.name, price: F.rupees(gap.maybe.price) }), plus: true });
    if (usual && usual.price > 0) options.push({ label: tr("l_usual_price", { price: F.rupees(usual.price) }), say: F.rupees(usual.price), plus: true });
    R.card(options.length > 0 && { kind: "choose", options });
    R.wait = { intent: "item.add", need: "amount", word: gap.name, then, ent: { fresh: list } };
    return R.build();
  }

  const items = list.map((f) => newItem(s, f));
  Object.assign(R.facts, { count: items.length, price: items[0].price });
  for (const { it } of known.filter((k) => !dearer.includes(k))) R.say("item_have", (l, sp) => ({ item: nm(l, sp, it), price: F.rupees(it.price) }));
  if (items.length === 1) R.say("item_add_confirm", (l, sp) => ({ item: nm(l, sp, items[0]), price: F.rupees(items[0].price) }));
  else {
    R.say("item_add_confirm_n", { count: items.length });
    R.aloudText((l) => F.join(l, items.map((x) => `${F.itemSpoken(l, x)} ${F.rupees(x.price)}`)) + (l === "hi" ? "।" : "."));
  }
  R.card({
    kind: "confirm",
    rows: [
      ...items.map((x, i) => ({ label: F.itemName(L, x), sub: list[i].cost ? `${tr("l_buy")}: ${F.rupees(list[i].cost!)}` : tr("l_new_item"), value: F.rupees(x.price), tone: list[i].cost && list[i].cost! >= x.price ? ("warn" as const) : undefined })),
      ...dearer.map(({ f, it }) => ({ label: F.itemName(L, it), sub: tr("l_new_price"), value: `${F.rupees(it.price)} → ${F.rupees(f.price!)}` })),
    ],
  });
  pend({ drafts: [...items.map((x): Draft => ({ kind: "item", data: x })), ...dearer.map(({ f, it }): Draft => ({ kind: "price", data: { itemId: it.id, price: f.price!, from: it.price } }))], items: [], then });
  // "Add Ramlal 250" may have been about a person after all.
  if (p.ent.either && items.length === 1) R.ask(tr("f_add_udhaar", { name: list[0].name, amount: F.rupees(items[0].price) }), tr("f_spent_on", { amount: F.rupees(items[0].price), what: list[0].name }));
  return R.build();
}

/** What to say once they are on the list. */
export function goodsAdded(drafts: Draft[], L: FullLang, R: Reply): Answer {
  const items = goodsIn(drafts);
  R.facts.count = items.length;
  if (items.length === 1) R.say("item_added", (l, sp) => ({ item: nm(l, sp, items[0]), price: F.rupees(items[0].price) }));
  else R.say("item_added_n", { count: items.length });
  return R.ask(t(L, "f_example_count", { item: F.itemName(L, items[0]) }), t(L, "f_new_goods")).build();
}
