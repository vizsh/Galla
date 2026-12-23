/* "Kaun se wale?" answered in words: "doosra", "naye wale", "B-204 wale", "chhota wala", "koi aur".
   A reply counts only when nothing is left over in it, so a new sentence is never taken for one. */
import type { ShopData } from "../data/types.ts";
import type { Choice } from "./answer.ts";
import { HONORIFICS, MONEY, NO, YES } from "./lexicon.ts";
import type { Parse } from "./nlu.ts";
import type { Options } from "./reply.ts";
import { lev, phon, tokenize } from "./text.ts";

/** Which one, by its place in the list; or: ask again, none of them, somebody else. */
export type Picked = number | "again" | "none" | "else";

const W = (...xs: string[]) => new Set(xs.flatMap((x) => tokenize(x)).flatMap((x) => [x, phon(x)]));
const has = (set: Set<string>, t: string) => set.has(t) || set.has(phon(t));

const PLACE = [
  W("pehla pehle pehli pahla pahle pahli pehala pahila pahile pahili pehlo pehlu first", "पहला पहले पहली पहिला पहिले पहिली पहिल्या", "પહેલો પહેલા પહેલી પહેલું"),
  W("doosra doosre doosri dusra dusre dusri dusara dusare dusari bijo bija biji biju second", "दूसरा दूसरे दूसरी दुसरा दुसरे दुसरी दुसऱ्या", "બીજો બીજા બીજી બીજું"),
  W("teesra teesre teesri tisra tisre tisri trijo trija triji third", "तीसरा तीसरे तीसरी तिसरा तिसरे तिसरी तिसऱ्या", "ત્રીજો ત્રીજા ત્રીજી ત્રીજું"),
  W("chautha chauthe chauthi fourth", "चौथा चौथे चौथी चौथ्या", "ચોથો ચોથા ચોથી ચોથું"),
];
const LAST = W("last aakhri akhri aakhiri akhiri", "आखिरी आख़िरी आखरी शेवटचा शेवटचे शेवटची", "છેલ્લો છેલ્લા છેલ્લી છેલ્લું");
const NEW = W("naya naye nayi new nava nave navi navo navu navin", "नया नए नये नई नयी नवा नवे नवी नवीन नव्या", "નવો નવા નવી નવું");
const OLD = W("purana purane purani old existing earlier wahi wohi vahi same regular juna june juni juno", "पुराना पुराने पुरानी वही जुना जुने जुनी जुन्या तोच तेच", "જૂનો જૂના જૂની જૂનું જુનો જુના જુની એજ");
const LEAST = W("chhota chhote chhoti chota chote choti small smaller smallest mini lahan nano nana sasta saste sasti cheap cheaper cheapest", "छोटा छोटे छोटी लहान सस्ता सस्ते सस्ती स्वस्त", "નાનો નાના નાની નાનું સસ્તો સસ્તા સસ્તી સસ્તું");
const MOST = W("bada bade badi big bigger biggest large larger motha mothe mota moto mehnga mehenga mahanga mehnge mehngi costly costlier expensive", "बड़ा बड़े बड़ी मोठा मोठे मोठी मोठ्या महंगा महँगा महंगे महंगी महाग", "મોટો મોટા મોટી મોટું મોંઘો મોંઘા મોંઘી મોંઘું");
/** Said around a pick, and of no weight in it. */
const WALA = W("wala wale wali waala waale waali vala vale vali vaala vaale valo valu one ones number nambar numbar no option", "वाला वाले वाली नंबर नम्बर ऑप्शन", "વાળો વાળા વાળી વાળું નંબર");
const FILL = W(
  "the a an st nd rd th ko ka ke ki kaa ne se mein me mai pe par hai he hain tha thi ho hi to toh bhi na yeh ye yah woh wo vo that this it its is was for of from in i mean meant means matlab yaani yani customer grahak gahak khata khate likho likh likhna likhdo do de dijiye kar karo kardo lo le please bas sirf only just koi kisi any either both dono these those them they inmein inme unmein unka unke unki inka inke inki flat room makan makaan ghar building saman packet pack size",
  "को का के की ने से में पे पर है हैं था थे थी हो ही तो भी ये यह वो वह मतलब यानी ग्राहक खाते खाता लिखो लिख लिखना दो कर करो लो बस सिर्फ कोई किसी दोनों इनमें उनमें इनका उनका फ्लैट रूम मकान घर ला ना नी चा ची चे च हे हा ही ते तो ती आहे आहेत लिहा कोणी यापैकी त्यातले",
  "ને નું ના ની નો એ આ તે છે જ પણ લખો લખ દો કરો ખાતામાં ખાતું કોઈ બંને આમાંથી એમાંથી ફ્લેટ રૂમ ઘર",
);
const ELSE = /(^| )(koi|kisi|kuch|koi bhi) (aur|doosr\w+|dusr\w+|dusar\w+|alag)( |$)|(^| )aur (koi|kisi|kuch)( |$)|(some|any)(one|body|thing) else|(another|other|different) (one|person|customer)|(कोई|किसी|कुछ) (और|दूसर)|और (कोई|किसी)|दुसर\S+ कोण|कोणी दुसर|वेगळ|બીજ\S+ કોઈ|કોઈ બીજ/;
/** "Rehne do" lets the whole thing go; a plain "nahi" only turns down what was offered. */
export const DROP = /cancel|re?ah?ne d|chh?od|leave|forget|stop|रहने|छोड|रद्द|राहू|नको|રહેવા|રદ/;
/** How a letter is said and heard: "bee 204", "बी 204". */
const LETTERS: Record<string, string> = { e: "a", bi: "b", be: "b", si: "c", di: "d", i: "e", ef: "f", ji: "g", ech: "h" };

const same = (t: string, x: string) => {
  if (t === x) return true;
  const [a, b] = [phon(t), phon(x)];
  if (/\d/.test(t + x)) return false;
  return !!a && (a === b || (b.length === 1 && LETTERS[a] === b) || (Math.min(a.length, b.length) >= 5 && lev(a, b, 1) <= 1));
};

type How = {
  /** A price or a count is being waited for, so a bare figure is that. */
  figure?: boolean;
  /** Nothing goes on until one is picked. */
  must?: boolean;
  /** What each one sells for: "chhota wala", "sasta wala". */
  price?: (c: Choice) => number | undefined;
};

export function whichOf(said: string, options: Choice[], how: How = {}): Picked | undefined {
  const all = tokenize(said);
  if (!all.length || all.length > 9 || !options.length || /\?\s*$/.test(said)) return undefined;
  const joined = all.join(" ");
  if (all.length <= 6 && ELSE.test(joined)) return "else";
  if (NO.has(joined)) return "none";
  // "Nahi, purane wale": what comes after the "no" counts. A closing "na" only asks for a nod.
  let cut = -1;
  all.forEach((t, i) => {
    if ((NO.has(t) || /^(neither|none|not)$/.test(t)) && !(/^(na|ना|ના)$/.test(t) && i) && !(t === "no" && /^\d/.test(all[i + 1] ?? ""))) cut = i;
  });
  const after = all.slice(cut + 1);
  const got = one(after, options, how);
  if (cut < 0 || typeof got === "number") return got;
  if (!after.every(light)) return undefined;
  // "B-204 wale nahi": of two, the other one.
  const before = all.slice(0, cut).filter((t) => !NO.has(t));
  const not = one(before, options, how);
  if (typeof not === "number") return options.length === 2 ? 1 - not : how.must ? "again" : undefined;
  return before.every(light) ? "none" : undefined;
}

const light = (t: string) => has(FILL, t) || has(WALA, t) || HONORIFICS.has(t) || YES.has(t) || MONEY.has(t);

function one(toks: string[], options: Choice[], how: How): number | "again" | undefined {
  const names = options.map((c) => tokenize(c.is?.name ?? c.label));
  const others = options.map((c) => tokenize(c.also ?? ""));
  const marked = toks.some((t) => has(WALA, t));
  let left = options.map((_, k) => k);
  let named = false;
  let place: number | undefined;
  let kind: "new" | "old" | "least" | "most" | undefined;
  let yes = false;
  for (const t of toks) {
    const at = has(FILL, t) || has(WALA, t) ? [] : names.flatMap((l, k) => (l.some((x) => same(t, x)) || others[k].some((x) => same(t, x)) ? [k] : []));
    if (at.length) {
      // "Ji" and "bhai" tell people apart only when some of them don't have it.
      if (!HONORIFICS.has(t) || at.length < options.length) named = true;
      left = left.filter((k) => at.includes(k));
    } else if (/^\d$/.test(t) && (marked || !how.figure)) place = Number(t) - 1;
    else if (PLACE.some((p) => has(p, t))) place = PLACE.findIndex((p) => has(p, t));
    else if (has(LAST, t)) place = -1;
    else if (has(NEW, t)) kind = "new";
    else if (has(OLD, t)) kind = "old";
    else if (has(LEAST, t)) kind = "least";
    else if (has(MOST, t)) kind = "most";
    else if (YES.has(t)) yes = true;
    else if (!light(t)) return undefined;
  }
  if (kind === "new" || kind === "old") left = left.filter((k) => (!!options[k].plus || !!options[k].is?.name) === (kind === "new"));
  if (kind === "least" || kind === "most") {
    const costs = left.flatMap((k) => how.price?.(options[k]) ?? []);
    if (costs.length < 2) return undefined;
    const best = kind === "least" ? Math.min(...costs) : Math.max(...costs);
    left = left.filter((k) => how.price!(options[k]) === best);
  }
  // "Doosre Sharma ji": the second of those that fit.
  if (place !== undefined) return left[place < 0 ? left.length - 1 : place] ?? (how.must ? "again" : undefined);
  if (!named && !kind) {
    if (!yes) return undefined;
    // "Is it this one?" "Yes."
    const known = options.flatMap((c, k) => (c.learn ? [k] : []));
    return known.length === 1 ? known[0] : how.must ? "again" : undefined;
  }
  if (left.length === 1) return left[0];
  // "Sharma ji" is the whole of one name, and only part of the other.
  const whole = left.filter((k) => names[k].every((x) => HONORIFICS.has(x) || has(FILL, x) || toks.some((t) => same(t, x))));
  return named && whole.length === 1 ? whole[0] : how.must ? "again" : undefined;
}

const TO_PAY = W("udhaar udhar udhari udhaari credit baaki baki bakaya later baad dena pending due", "उधार उधारी उधारीवर बाकी बाद देना नंतर द्यायचे द्यायचं", "ઉધાર ઉધારી બાકી પછી આપવાના આપવાનું");
const HANDED = W("diya diye de di paid chuka chukaya chukaye bhara bhar gave given settled cleared", "दिया दिए दिये दी चुका चुकाया चुकाए भर भरा दिले दिला भरले फेडले", "આપ્યા આપી દીધા ચૂકવ્યા ચૂકવી");
const BY_CASH = W("cash nakad naqad nagad rokda upi gpay phonepe paytm online bank cheque", "नकद कैश रोख यूपीआई चेक", "રોકડા રોકડ કેશ યુપીઆઈ ચેક");
/** "Udhaar par, ya paise de diye?" The word beside a "nahi" is turned round: "nahi diye", but not "nahi, cash diya". */
export function paidOrNot(said: string): Choice["way"] {
  const toks = tokenize(said);
  if (!toks.length || toks.length > 7 || /\?\s*$/.test(said)) return undefined;
  if (toks.some((t) => has(BY_CASH, t))) return "paid";
  if (toks.some((t) => has(TO_PAY, t))) return "given";
  const at = toks.findIndex((t) => has(HANDED, t));
  if (at < 0) return undefined;
  const no = (t?: string) => !!t && (NO.has(t) || /^(not|नाहीत|નથી)$/.test(t));
  let end = at;
  while (has(HANDED, toks[end + 1] ?? "")) end++;
  return no(toks[at - 1]) || no(toks[end + 1]) ? "given" : "paid";
}

/** "Udhaar par, ya paise de diye?" has been answered: the delivery that raised it now says so. */
export const billed = (p: Parse, bill: Choice["bill"]): Parse => (bill && p.intent === "stock.purchase" && p.ent.money ? { ...p, ent: { ...p.ent, supplier: bill.supplier, bill: bill.way ? { way: bill.way } : p.ent.bill } } : p);

/** "Which Sharma ji?" has been answered: the sentence that raised it now names that one, and the rest of it stands. */
export function settle(p: Parse, who: Options["person"]): Parse {
  const e = p.ent;
  if (!who || !(e.maybeNew || (e.customerOptions?.length ?? 0) > 1)) return p;
  const customer = who.id ? { word: "", start: -1, end: -1, ...e.customer, id: who.id, score: 1 } : undefined;
  return { ...p, ent: { ...e, customer, newName: who.id ? undefined : who.name, maybeNew: undefined, customerOptions: undefined } };
}

/** The shop once it knows this word, before that is written down. */
export function withWord(s: ShopData, x: { word: string; itemId?: string; customerId?: string }): ShopData {
  const more = <T extends { id: string; aliases?: string[] }>(it: T, id?: string): T => (it.id === id ? { ...it, aliases: [...(it.aliases ?? []), x.word] } : it);
  return {
    ...s,
    items: s.items.map((it) => more(it, x.itemId)),
    byId: x.itemId && s.byId[x.itemId] ? { ...s.byId, [x.itemId]: more(s.byId[x.itemId], x.itemId) } : s.byId,
    customers: s.customers.map((c) => more(c, x.customerId)),
    dictKey: `${s.dictKey}~${x.word}:${x.itemId ?? x.customerId}`,
  };
}
