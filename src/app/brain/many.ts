/* The whole day in one breath. "Sharma ji 250 udhaar, Maggi khatam, doodh wale ko 1200 diye" is three entries.
   The sentence is cut wherever a new thing could begin, then the pieces are joined again in the way that leaves
   the most complete entries and the fewest loose ends. Entries said one after another gather on the same sheet. */
import type { Draft } from "../data/ledger.ts";
import { isFull, piecesIn, type FullLang, type Item, type LangCode, type ShopData } from "../data/types.ts";
import type { Answer, SheetLine } from "./answer.ts";
import { aboutPaying, justSum } from "./bill.ts";
import { bareMoney } from "./cash.ts";
import { TOOK } from "./counts.ts";
import * as F from "./format.ts";
import { t, type Key } from "./format.ts";
import { BACKREF, HONORIFICS, MONEY, NO } from "./lexicon.ts";
import { backMark, giver, parse, personsIn, type Context, type IntentId, type Parse, type ShopIndex } from "./nlu.ts";
import { goodsIn } from "./newgoods.ts";
import { called, fold } from "./people.ts";
import { dayWords, noteTitle } from "./owner.ts";
import { capital, customer, DATED, mid, MODE_KEY, Reply, supplierOf, who, type Options } from "./reply.ts";
import { respond } from "./respond.ts";
import { rangeOn, salesTotal } from "./skills.ts";
import { normalize, phon } from "./text.ts";
import { billed, settle } from "./which.ts";

/** What can stand on a sheet: things that change the books. */
const RECORD = new Set<IntentId>([
  "sale.record", "stock.purchase", "stock.count", "stock.soldout", "price.set", "item.add", "udhaar.add", "udhaar.pay", "day.close", "expense.add", "note.add", "note.done",
  "owe.add", "owe.pay", "loss.add", "expiry.add", "staff.add", "staff.leave", "home.take",
]);
export const isRecord = (a: Answer) => !!a.pending && RECORD.has(a.intent);

const W = (s: string) => new Set(s.split(" ").map((w) => normalize(w)));
const AND = W("aur and or और आणि અને ane ani phir fir then also plus & tatha तथा फिर मग પછી pachi mag");
/** Words a clause ends on, in languages that put the verb last. */
const ENDS = W(
  "ho kar kiya kiye ke gaya gayi gaye gya hai hain tha thi the diya diye di dia liya liye li aaya aaye aayi hua hui hue bika bike biki becha beche khatam khattam udhaar udhar jama wapas nikale nikala bhara likho likhna rakhna lena dena karna bharna jana denge dega degi rahe raha rahi do lo chuka chuke sold finished over today " +
    "हो कर किया किए के गया गई गए गये है हैं था थी थे दिया दिए दिये दी लिया लिए ली आया आए आयी हुआ हुए बिका बिके बेचा बेचे ख़त्म खत्म उधार जमा वापस निकाले भरा लिखो रखना लेना देना करना भरना जाना देंगे देगा रहे दो लो " +
    "आहे आहेत झाला झाली झाले झालं दिले दिला दिली दिलं घेतले घेतला घेतली आले आला आली संपले संपला संपली संपलं विकले विकला विकली लिहा उधारी काढले भरले द्यायचे द्यायचं करायचं भरायचं जायचं देणार ठेवा नाही " +
    "છે ગયું ગયો ગઈ ગયા આપ્યા આપ્યું આપી લીધા લીધું લીધી આવ્યા આવ્યું આવી ખલાસ વેચાયા વેચ્યા લખો ઉધાર જમા થયું થયા થઈ ભરવાનું કરવાનું આપવાના આપશે જવાનું રાખવાનું રાખો zala zali zale dile ghetle aale sampli sampla sample aapya lidha aavya khalas chhe",
);
/** English puts the verb first. */
const STARTS = W("gave paid sold took received got remind spent close wrote write add note bought record i we");
/** Something that has happened, rather than something wanted. */
const HAPPENED = W(
  "aaya aaye aayi received arrived delivered bika bike biki becha beche sold khatam khattam finished udhaar udhar khate credit diya diye paid gave jama wapas toot tut phoot kharab expire advance chutti nikale " +
    "आया आए आयी बिका बिके बेचा बेचे ख़त्म खत्म उधार खाते दिया दिए जमा वापस टूट टूटे ख़राब खराब आले आला आली विकले विकला संपले संपला संपली संपलं दिले दिला उधारी परत फुटले " +
    "આવ્યા આવ્યું આવી વેચાયા વેચ્યા ખલાસ ઉધાર આપ્યા આપ્યું જમા પાછા તૂટ્યા ખરાબ",
);
const PRICE_OF = W("ka ki ke rate bhav daam price का की के रेट भाव दाम चा ची चे चं दर नो नी નું નો ની ના ભાવ");
const GOODS = new Set<IntentId>(["order.read", "stock.level", "price.get", "price.set", "stock.count", "stock.purchase", "sale.record", "sales.item"]);
/** "2 Maggi", "1 kilo sugar please": goods and a number, with nothing said about them. */
const FILL = W(
  "aur and please pls hi hello send give want need me some de do dena dedo dijiye chahiye chahie bhejo bhejna bhej lao lana le lo ek bhai bhaiya uncle ji ka ki ke ko the a of packet packets pack " +
    "और दे दो देना दीजिए चाहिए भेजो भेज लाओ भाई भैया जी का की के पैकेट आणि द्या दे हवे हवं पाहिजे पाठवा पाकिट पाकिटं અને આપો આપજો જોઈએ મોકલો મોકલજો ભાઈ પેકેટ",
);

type Bit = { from: number; to: number; people: string[] };

const STEM = /^(kar|le|de|aa|ja|ho|bech|likh|rakh|bhar|dekh|gin|mil|कर|ले|दे|आ|जा|हो|बेच|लिख|रख|भर|देख|गिन|मिल)$/;

/** Places where one entry could end and the next begin. */
/* "Light bill bharna baaki hai kya": the last word asks, it does not start anything new. */
const TAG = /^(kya|na|kay|right|no|nahi|nahin|क्या|ना|काय|का|नहीं|नाही|શું|ને|નહીં)$/;

function cut(text: string, idx: ShopIndex, english: boolean): Bit[] {
  // A name like "B-204 Sharma ji" is never cut in two. Folding keeps every letter in its place.
  const words = [...fold(text, idx.look, idx.people).matchAll(/\S+/g)].map((m) => ({ raw: m[0], at: m.index, end: m.index + m[0].length, n: normalize(m[0]) }));
  const names = personsIn(words.map((w) => w.n), idx);
  const bits: Bit[] = [];
  let from: number | undefined;
  let to = 0;
  const close = () => {
    if (from !== undefined && to > from) bits.push({ from, to, people: names.filter((x) => words[x.start].at >= from! && words[x.start].at < to).map((x) => x.id) });
    from = undefined;
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const hard = prev && (/[;|।\n:]$/.test(prev.raw) || /,$/.test(prev.raw) || (/[^\d\s.]\.$/.test(prev.raw) && prev.n.length > 2) || /\d\.$/.test(prev.raw) || text.slice(prev.end, w.at).includes("\n"));
    // English "the" is not Hindi "थे", and "ke liye" means "for", not "took".
    const ended = prev && ENDS.has(prev.n) && !ENDS.has(w.n) && !(i === words.length - 1 && TAG.test(w.n)) && !(english && prev.n === "the") && !(/^(liye|लिए|लिये)$/.test(prev.n) && /^(ke|के|mere|apne|मेरे|अपने)$/.test(words[i - 2]?.n ?? ""));
    // "Sharma ji 120 Rao tai 80": a name the shop may not know yet, right after somebody's figure.
    const named = prev && /^\d/.test(prev.n) && (called(w.n) || (!HONORIFICS.has(w.n) && !ENDS.has(w.n) && HONORIFICS.has(words[i + 1]?.n ?? "")));
    // "Sharma ji paid 250": the verb belongs to the name that opened the clause.
    const doer = english && prev && names.some((x) => i <= x.end + 1 && i > x.start && words[x.start].at === from) && !hard;
    // The "ke" of "kar ke" ends something. The one of "chai ke 50" doesn't.
    const its = prev && /^(ke|के)$/.test(prev.n) && !STEM.test(words[i - 2]?.n ?? "");
    if (hard || (ended && !its) || named || AND.has(w.n) || (STARTS.has(w.n) && !doer) || (names.some((x) => x.start === i) && i > 0)) close();
    if (AND.has(w.n) && from === undefined) return;
    from ??= w.at;
    to = w.end;
  });
  close();
  return bits;
}

type Clause = {
  said: string;
  p: Parse;
  a: Answer;
  /** A complete entry. */
  good: boolean;
  /** A person and an amount, but not which way; or goods with nothing said about them. A neighbour may tell. */
  half: boolean;
  useful: boolean;
};

/** A name with nothing said about it: "…, Gupta ji", and then somebody came to the counter. */
const nameOnly = (c: Clause) => {
  const x = c.p.ent.customer;
  return !c.good && !!x && c.p.ent.money === undefined && !c.p.ent.items.length && c.p.tokens.every((w, i) => (i >= x.start && i < x.end) || HONORIFICS.has(w) || AND.has(w) || w.length <= 2);
};
/** "100 mile", "50 jama": money that came, and nobody named. */
const cameAlone = ({ p: { ent, tokens, lang } }: Clause) => ent.numbers.length === 1 && bareMoney(tokens, (k) => k >= ent.numbers[0].start && k < ent.numbers[0].end, lang === "en") === "came";
/** Entries that aren't about a person, so a name beside them is the start of something else. */
const NOBODY = new Set<IntentId>(["stock.soldout", "stock.purchase", "stock.count", "price.set", "day.close", "expense.add", "loss.add", "expiry.add", "home.take"]);

const SPENT = W("kharcha kharch kharche expense expenses spent खर्च खर्चा खर्चे ખર્ચ ખર્ચો ખર્ચા");

const DUE = W("dena denge dega degi dengi de hai hain chukana chukayenge chukayega bharna pay paid payable due will to be by it is देना देंगे देगा देगी चुकाना चुकाएंगे भरना है हैं द्यायचे द्यायचं देणार देतील आहे आहेत આપવાના આપવાનું આપશે ચૂકવવાના ચૂકવશે છે");
/** "…, 5 tarikh tak dena hai": a day, and that something is to be paid on it. */
const onlyDay = ({ a, p: { ent } }: Clause) =>
  a.intent === "note.add" && !!ent.note?.on && !ent.customer && !ent.newName && !ent.items.length && !ent.money && ent.note.text.split(/\s+/).every((w) => DUE.has(normalize(w)));

/** "…, 5 ko", "15 tak dena hai". */
const justDate = (toks: string[]) => /^\d{1,2}$/.test(toks[0] ?? "") && Number(toks[0]) <= 31 && /^(ko|tak|tarikh|tareekh|को|तक|तारीख|तारखेला|ला|पर्यंत|ને|સુધી|તારીખે)$/.test(toks[1] ?? "") && toks.slice(2).every((x) => DUE.has(x) || /^(ko|tak|को|तक)$/.test(x));

/** Something happened to goods that aren't on the list. */
const lost = (p: Parse) => !!p.ent.unknownItem && !p.question && (RECORD.has(p.intent) || (p.intent === "stock.level" && p.tokens.some((x) => HAPPENED.has(x))));

/** Read one stretch of the sentence on its own. */
function read(said: string, s: ShopData, idx: ShopIndex, ctx: Context, opt: Options): Clause {
  const p = billed(settle(parse(said, s, idx, ctx), opt.person), opt.bill);
  const a = respond(p, s, idx, ctx, opt);
  const { items, numbers, customer: c, newName, customerOptions, wayUnsure, money } = p.ent;
  // "Maggi ka 16" is a price; "Maggi 10" could be anything its neighbour says.
  const priced = p.intent === "price.set" && p.tokens.some((x) => PRICE_OF.has(x));
  const bare = items.length > 0 && GOODS.has(p.intent) && !priced && p.tokens.every((x, i) => FILL.has(x) || items.some((r) => i >= r.start && i < r.end) || numbers.some((n) => i >= n.start && i < n.end));
  const good = isRecord(a) && !p.spare && !bare && !(a.intent === "expense.add" && items.length > 0 && !p.tokens.some((x) => SPENT.has(x)));
  // "Sugar ka rate 48 kar do aur Maggi ka 16": a figure for it, and the neighbour says of what.
  const figure = bare && items.length === 1 && items[0].qty === undefined && numbers.length === 1 && !numbers[0].unit;
  const half = !good && !p.spare && (figure || (!!wayUnsure && !!money && (!!c || !!newName) && !(customerOptions && customerOptions.length > 1)) || (bare && items.every((r) => r.qty !== undefined)));
  // "Crocin khatam" in a shop that doesn't list it: nothing that was said is dropped without a word.
  return { said, p, a, good, half, useful: items.length > 0 || !!c || !!newName || numbers.length > 0 || lost(p) };
}

/** Join neighbours so that as much as possible of the sentence becomes complete entries. */
function arrange(text: string, bits: Bit[], make: (said: string, at: number) => Clause): Clause[] {
  const reach = bits.length > 12 ? 4 : 6;
  const alone = bits.map((b) => make(text.slice(b.from, b.to), b.from));
  const best: { v: number; from: number; c?: Clause }[] = [{ v: 0, from: 0 }];
  for (let i = 1; i <= bits.length; i++) {
    best[i] = { v: -Infinity, from: i - 1 };
    for (let j = i - 1; j >= Math.max(0, i - reach); j--) {
      const run = bits.slice(j, i);
      if (run.length > 1) {
        // Entries that stand on their own are never joined, nor are two people.
        if (alone.slice(j, i).every((c) => c.good || (c.half && c.p.ent.wayUnsure))) continue;
        if (new Set(run.flatMap((b) => b.people)).size > 1) break;
      }
      const c = run.length > 1 ? make(text.slice(bits[j].from, bits[i - 1].to), bits[j].from) : alone[j];
      // "…udhaar Sharma ji, 100 mile": what came in is never the size of an udhaar.
      if (run.length > 1 && c.good && c.a.intent === "udhaar.add" && !c.p.ent.partly && alone.slice(j, i).some(cameAlone)) continue;
      if (run.length > 1 && c.good && NOBODY.has(c.a.intent) && alone.slice(j, i).some(nameOnly)) continue;
      // "Verma ji ko 300 udhaar, crocin khatam": joined, the goods that aren't on the list would vanish.
      const gone = run.length > 1 ? alone.slice(j, i).filter((x) => !x.good && lost(x.p)) : [];
      if (gone.length > 1 || (c.good && c.a.intent !== "item.add" && gone.some((x) => x.p.intent !== c.a.intent))) continue;
      const v = best[j].v + (c.good ? 1 : c.half || (run.length === 1 && cameAlone(c) && bits.slice(0, j).some((b) => b.people.length)) ? 0.4 : lost(c.p) ? 0.1 : c.useful ? -0.25 : -0.3) - 0.02 - (c.good ? 0 : 0.12 * (i - j - 1)) + (run.length > 1 && c.good && c.p.ent.partly ? run.length : 0);
      if (v > best[i].v) best[i] = { v, from: j, c };
    }
  }
  const out: Clause[] = [];
  for (let i = bits.length; i > 0; i = best[i].from) out.unshift(best[i].c!);
  return out;
}

/** Several entries in one message, or undefined when it is one thing after all. */
export function breath(text: string, whole: { p: Parse; a: Answer }, s: ShopData, idx: ShopIndex, ctx: Context, opt: Options): Clause[] | undefined {
  if (whole.p.tokens.length < (/[,;\n]/.test(text.trim().slice(0, -1)) ? 4 : 5) - (ctx.await ? 1 : 0) || whole.a.effect || whole.p.fix || (whole.p.question && /\?\s*$/.test(text)) || ["sum", "why", "help", "limits"].includes(whole.p.intent)) return undefined;
  // "Crocin 26 ka aata hai, 30 ka bikta hai": one thing and its two prices. "Naya item …, …": goods and nothing else.
  if ((whole.p.intent === "item.add" || whole.p.ent.cost !== undefined) && isRecord(whole.a)) return undefined;
  if (whole.p.ent.wanted && !/[,;\n]/.test(text) && !whole.p.tokens.some((x) => AND.has(x))) return undefined;
  // Goods kept for one person, said without a pause, are one thing.
  if (whole.p.intent === "note.add" && whole.p.ent.note?.kind === "keep" && !/[,;\n]/.test(text) && !whole.p.tokens.some((x) => HAPPENED.has(x))) return undefined;
  // An order read out: nothing in it has happened yet.
  if (whole.p.intent === "order.read" && !whole.p.tokens.some((x) => HAPPENED.has(x))) return undefined;
  const bits = cut(text, idx, whole.p.lang === "en");
  if (bits.length < 2 || bits.length > 40) return undefined;
  const fixed = whole.a.lang;
  const seen = new Map<string, Clause>();
  let last = ctx.lastCustomer;
  const make = (said: string, at: number): Clause => {
    let c = seen.get(`${at}:${said}`);
    if (!c) {
      const before = personsIn(fold(text.slice(0, at), idx.look, idx.people).split(/\s+/).map(normalize), idx).pop();
      last = before?.id ?? ctx.lastCustomer;
      seen.set(`${at}:${said}`, (c = read(said, s, idx, { lang: ctx.lang ?? whole.p.lang, await: at === bits[0].from ? ctx.await : undefined, lastCustomer: last, lastSubject: last ? "customer" : undefined }, { ...opt, fixed })));
    }
    return c;
  };
  let cs = arrange(text, bits, make);
  // "…, 5 ko" on its own is a day, never five rupees.
  cs = cs.map((c) => (c.good && justDate(c.p.tokens) ? { ...c, good: false, half: false, useful: false } : c));

  /* "10 bread aaye, 2 kharab nikle": the same goods, left unsaid the second time. */
  cs.forEach((c, i) => {
    const before = cs[i - 1];
    const same = before?.good && !before.a.intent.startsWith("udhaar.") && before.p.ent.items.length === 1 ? before.p.ent.items[0] : undefined;
    const [n, more] = c.p.ent.numbers;
    if (c.good || !same || !n || more || n.money || c.p.ent.items.length || c.p.ent.customer || c.p.ent.unknownItem || c.p.question) return;
    const words = c.p.tokens;
    const full = read([...words.slice(0, n.end), ...before.p.tokens.slice(same.start, same.end), ...words.slice(n.end)].join(" "), s, idx, { lang: ctx.lang ?? whole.p.lang }, { ...opt, fixed });
    if (full.good && EACH_GOODS.has(full.a.intent)) cs[i] = { ...full, said: c.said };
  });

  /* "HUL ka 8400 ka bill, 5 tarikh tak dena hai", "Gupta ji 340 udhaar, 5 ko denge": the day belongs to what came before it. */
  cs.forEach((c, i) => {
    const before = cs[i - 1];
    if (!before?.good || !(onlyDay(c) || justDate(c.p.tokens))) return;
    const { customer: who, newName } = before.p.ent;
    if (before.a.intent === "owe.add") {
      const both = read(`${before.said.replace(/[,;.]\s*$/, "")} ${c.said}`, s, idx, { lang: ctx.lang ?? whole.p.lang }, { ...opt, fixed });
      if (!both.good || !both.a.pending!.drafts.some((d) => d.kind === "owe" && d.data.due)) return;
      cs[i - 1] = both;
      cs[i] = { ...c, good: false, half: false, useful: false, p: { ...c.p, question: false } };
    } else if (before.a.intent === "note.add" && !before.p.ent.note?.on) {
      // "Rent pay karna hai 5 ko": the day of the job, not five rupees.
      const both = read(`${before.said.replace(/[,;.]\s*$/, "")} ${c.said}`, s, idx, { lang: ctx.lang ?? whole.p.lang }, { ...opt, fixed });
      if (!both.good || both.a.intent !== "note.add" || !both.p.ent.note?.on) return;
      cs[i - 1] = both;
      cs[i] = { ...c, good: false, half: false, useful: false, p: { ...c.p, question: false } };
    } else if (before.a.intent === "udhaar.add" && (who || newName)) {
      const full = read(`${who ? before.p.tokens.slice(who.start, who.end).join(" ") : newName} ${c.said}`, s, idx, { lang: ctx.lang ?? whole.p.lang }, { ...opt, fixed });
      if (full.good && full.a.intent === "note.add") cs[i] = { ...full, said: c.said };
    }
  });

  /* "10 bread aaye 350 diye", "20 Surf aaye 2500 ke": money with no name beside it is what the goods came to.
     "HUL ka maal aaya 1450 ka, 20 Maggi": and these are the goods. */
  const joined = new Set<number>();
  cs.forEach((c, i) => {
    // "20 Surf aaye, 1450 ke, 5 tarikh ko dena hai": every piece goes with the goods.
    let g = i - 1;
    while (joined.has(g)) g--;
    const goods = cs[g];
    const number = (k: number) => c.p.ent.numbers.some((n) => k >= n.start && k < n.end);
    const bill = goods?.a.intent === "owe.add" && !!(goods.p.ent.supplier || goods.p.ent.payee) && !goods.p.ent.items.length;
    const pays = !!goods && (goods.p.ent.items.length > 0 || bill) && aboutPaying(c.p.tokens, number);
    const sum = pays || justSum(c.p.tokens, number);
    const its = goods?.a.intent === "stock.purchase" && (pays || (goods.p.ent.money === undefined && (sum || (c.a.intent === "expense.add" && !c.p.ent.spentOn))));
    const then = goods?.a.intent === "owe.add" && goods.p.ent.wayUnsure && c.half && c.p.ent.items.length > 0;
    if (!its && !then && !(bill && pays)) return;
    const both = read(`${goods.said.replace(/[,;.]\s*$/, "")} ${c.said}`, s, idx, { lang: ctx.lang ?? whole.p.lang }, { ...opt, fixed });
    if (bill && pays && both.good && both.a.intent === "owe.add") {
      cs[g] = both;
      joined.add(i);
      cs[i] = { ...c, good: false, half: false, useful: false, p: { ...c.p, question: false } };
    } else if (both.a.intent === "stock.purchase" && (both.good ? sum || both.a.pending!.drafts.some((d) => d.kind === "owe") : both.p.ent.money !== undefined)) {
      cs[g] = both.good ? both : { ...both, half: false, useful: true };
      joined.add(i);
      cs[i] = { ...c, good: false, half: false, useful: false, p: { ...c.p, question: false } };
    }
  });

  /* "Sharma ji 250, Gupta ji 340 udhaar": the word that says which way comes once, usually at the end. */
  const way = (c: Clause) => (c.good && (c.a.intent === "udhaar.add" || c.a.intent === "udhaar.pay") ? c.a.intent : headWay(c));
  const again = (c: Clause, intent: IntentId): Clause => {
    const p: Parse = { ...c.p, intent, ent: { ...c.p.ent, wayUnsure: undefined }, options: undefined, confidence: 0.9 };
    const a = respond(p, s, idx, { lang: ctx.lang }, { ...opt, fixed });
    return { ...c, p, a, good: isRecord(a) && !p.spare };
  };
  /* "Sharma ji ne 200 udhaar liya, 100 diye": money with no name beside it is theirs, never the shop's expense. */
  cs = cs.map((c, i) => {
    const before = cs[i - 1];
    const { customer: who, newName, caseMark } = before?.p.ent ?? {};
    const [n, more] = c.p.ent.numbers;
    if (!before?.good || !/^udhaar\.(add|pay)$/.test(before.a.intent) || !(who || newName) || !n || more || c.p.question || c.p.ent.items.length || c.p.ent.newName || (c.p.ent.customer && c.p.ent.customer.start >= 0)) return c;
    // "Usne 100 diye" says who; so does the name that opened the sentence.
    const him = c.p.tokens.some((x) => BACKREF.has(x));
    const mark = him ? c.p.tokens.map(backMark).find(Boolean) : undefined;
    const way = bareMoney(c.p.tokens, (k) => (k >= n.start && k < n.end) || BACKREF.has(c.p.tokens[k]), c.p.lang === "en" && !him);
    if (!way || mark === "to") return c;
    const theirs = way === "came" || mark === "by" || caseMark === "by" || (caseMark !== "to" && before.p.tokens.some((x) => TOOK.has(x)));
    const ent = { ...c.p.ent, money: n.v, spentOn: undefined, unnamed: theirs ? undefined : true, ...(theirs ? { customer: who, newName: who ? undefined : newName, way: "in" as const } : { customer: undefined }) };
    const paid = again({ ...c, p: { ...c.p, ent, spare: undefined } }, "udhaar.pay");
    // What they owe grew a moment ago, in this same message, so the whole of it is theirs to pay.
    const drafts = paid.a.pending?.drafts.map((d) => (d.kind === "credit" ? { ...d, data: { ...d.data, amount: -n.v } } : d));
    return drafts ? { ...paid, a: { ...paid.a, pending: { ...paid.a.pending!, drafts } } } : paid;
  });
  for (let pass = 0; pass < 2; pass++) {
    cs = cs.map((c, i) => {
      if (c.good) return c;
      if (c.p.ent.wayUnsure && (c.p.ent.customer || c.p.ent.newName) && !(c.p.ent.customerOptions && c.p.ent.customerOptions.length > 1)) {
        const near = cs.slice(i + 1).map(way).find(Boolean) ?? cs.slice(0, i).reverse().map(way).find(Boolean);
        return near ? again(c, near) : c;
      }
      // "20 Maggi aaye, 10 Surf": goods with no verb go with their neighbour.
      if (c.half && c.p.ent.items.length) {
        const like = (x?: Clause) => (x?.good && ["stock.purchase", "stock.count", "sale.record", "loss.add", "price.set"].includes(x.a.intent) ? x : undefined);
        const n = like(cs[i - 1]) ?? like(cs[i + 1]);
        // "Maggi ka 16" after goods that came says nothing about how many; after a price it is one.
        const priced = n?.a.intent === "price.set";
        if (!priced && c.p.ent.items.some((r) => r.qty === undefined)) return c;
        return n ? again({ ...c, p: { ...c.p, ent: { ...c.p.ent, why: n.p.ent.why, ...(priced ? { money: c.p.ent.money ?? c.p.ent.numbers[0]?.v } : {}) } } }, n.a.intent) : c;
      }
      if (c.p.intent === "stock.level" && c.p.ent.items.length && !c.p.question && cs[i + 1]?.good && cs[i + 1].a.intent === "stock.soldout") return again(c, "stock.soldout");
      return c;
    });
  }
  /* "Kal Sharma ji ko 200 udhaar diya, Gupta ji ko 300": the day holds until another is said. */
  let day: string | undefined;
  cs = cs.map((c) => {
    const drafts = c.a.pending?.drafts ?? [];
    const own = drafts.find((d) => d.day)?.day;
    if (own || c.p.ent.date) day = own;
    if (!day || own || !c.good || !drafts.some((d) => DATED.has(d.kind))) return c;
    return { ...c, a: { ...c.a, pending: { ...c.a.pending!, drafts: drafts.map((d) => (DATED.has(d.kind) ? { ...d, day } : d)) } } };
  });
  cs = cs.filter((c) => c.good || c.useful || c.p.question);
  const good = cs.filter((c) => c.good);
  // "Crocin khatam aur Dolo khatam", and neither is on the list: each is asked about in its turn.
  if (!good.length && cs.length > 1 && cs.every((c) => lost(c.p))) return cs;
  // "Maggi khatam, Gupta ji", "Sharma ji 250, Maggi khatam": somebody beside an entry that is about nobody.
  // "20 Maggi aur 10 Surf aaye 1450 ke": one delivery and one bill, however many goods.
  if (whole.p.intent === "stock.purchase" && whole.p.ent.money && !cs.some((c) => c.p.ent.customer || c.p.ent.newName || c.p.question || (c.good && !DELIVERED.has(c.a.intent)))) return undefined;
  // "HUL ka bill 6200, 2000 diye baaki udhaar": one bill and how it was paid.
  if (whole.p.intent === "owe.add" && whole.p.ent.bill && !whole.p.spare && isRecord(whole.a)) return undefined;
  const comma = /[,;\n]/.test(text);
  // "Draft a reminder for Gupta ji": the name finishes the sentence, it doesn't hang after it.
  if (cs.some(nameOnly) && good.length === 1 && !comma && !NOBODY.has(good[0].a.intent)) return undefined;
  const named = cs.some((c) => nameOnly(c) || (!c.good && lost(c.p))) || (cs.some((c) => !c.good && c.p.ent.wayUnsure && c.p.ent.money && !c.p.ent.items.length) && good.some((c) => NOBODY.has(c.a.intent)));
  if (good.length + (cs.length > good.length ? 1 : 0) < 2 || !good.length) {
    // Nothing whole, but a list of names and amounts: ask once which way it went.
    const sum = (c: Clause) => !!c.p.ent.wayUnsure && !!c.p.ent.money;
    if (cs.length > 1 && cs.some(sum) && cs.every((c) => sum(c) || nameOnly(c))) return cs;
    return undefined;
  }
  if (!named && isRecord(whole.a) && !whole.p.spare && (good.length < 2 || (EACH_GOODS.has(whole.a.intent) && good.every((c) => c.a.intent === whole.a.intent)))) return undefined;
  if (whole.p.intent === "order.read" && good.length < 2) return undefined;
  // "Sharma ji ko 2 Maggi aur 1 kilo chini udhaar": one person, one entry, however many goods.
  if (whole.a.intent === "udhaar.add" && isRecord(whole.a) && !whole.p.spare && whole.p.ent.items.length > 1 && cs.filter((c) => c.p.ent.customer || c.p.ent.newName).length <= 1 && cs.every((c) => c.p.ent.items.length) && !cs.some((c) => c.good && APART.has(c.a.intent))) return undefined;
  // "8,400 cash, Maggi khatam, Red Bull maang rahe the" is one closing note.
  if (!named && whole.a.intent === "day.close" && isRecord(whole.a) && cs.every((c) => c.a.intent === "day.close" || c.a.intent === "stock.soldout")) return undefined;
  return cs;
}

/** Said of goods, these are never what somebody took on credit: "…, bread khatam", "…, 20 bread aaye". */
const APART = new Set<IntentId>(["stock.soldout", "stock.purchase", "stock.count", "loss.add", "expiry.add", "price.set"]);
/** What the pieces of one delivery and its bill may look like on their own. */
const DELIVERED = new Set<IntentId>(["stock.purchase", "sale.record", "expense.add", "owe.add", "owe.pay", "price.set"]);
/** Goods with one thing said about all of them are one entry. */
const EACH_GOODS = new Set<IntentId>(["item.add", "stock.purchase", "stock.count", "stock.soldout", "sale.record", "loss.add"]);
const GIVEN = /^(udhaar|udhar|udhari|credit|khata|khate|उधार|उधारी|खाता|खाते|ઉધાર|ઉધારી|ખાતું)$/;
const RETURNED = /^(jama|paid|wapas|received|mile|जमा|वापस|मिले|परत|જમા|પાછા|મળ્યા)$/;
/** "Udhaar: Sharma ji 250, …": a heading that says which way the whole list goes. */
const headWay = (c: Clause): IntentId | undefined => (c.useful || c.p.tokens.length > 3 ? undefined : c.p.tokens.some((x) => GIVEN.test(x)) ? "udhaar.add" : c.p.tokens.some((x) => RETURNED.test(x)) ? "udhaar.pay" : undefined);

const WAY_OUT = W("udhaar udhar udhari credit khata khate diya diye given gave उधार उधारी खाता खाते दिया दिए दिये दिले ઉધાર ઉધારી ખાતું આપ્યા આપ્યું dile aapya");
const WAY_IN = W("jama paid wapas vapas back received got mila mile aaya aaye जमा वापस मिला मिले आए आये परत आले મળ્યા પાછા જમા આવ્યા parat aale malya pacha");
/** "Udhaar", "sab wapas mile": the answer to which way a list of names and amounts went. */
const GAVE = W("diya diye given gave दिया दिए दिये दिले આપ્યા આપ્યું dile aapya");
export function wayWord(tokens: string[], lang: LangCode, most = 4): "udhaar.add" | "udhaar.pay" | undefined {
  if (tokens.length > most) return undefined;
  if (tokens.some((x) => WAY_IN.has(x))) return "udhaar.pay";
  const out = tokens.filter((x) => WAY_OUT.has(x));
  if (!out.length) return undefined;
  // "Diye" alone is the shop's own giving. "Unhone diye" and "Gupta ji ne diye" are money coming back.
  const who = out.every((x) => GAVE.has(x)) ? giver(tokens, lang) : undefined;
  return who && who !== "to" ? "udhaar.pay" : "udhaar.add";
}

/* ───────── lines ───────── */

/** How an entry reads on the sheet: who or what, which way, how much. */
export function lineOf(s: ShopData, L: FullLang, d: Draft, names: Record<string, string> = {}): { label: string; sub?: string; value?: string } {
  const line = plainLine(s, L, d, names);
  // Written under another day: the day is said.
  return d.day && d.day !== s.today && d.kind !== "close" ? { ...line, sub: [line.sub, F.dateText(L, d.day)].filter(Boolean).join(", ") } : line;
}
function plainLine(s: ShopData, L: FullLang, d: Draft, names: Record<string, string>): { label: string; sub?: string; value?: string } {
  const item = (id?: string) => (id && s.byId[id] ? F.itemName(L, s.byId[id]) : "");
  const qty = (id: string, n: number) => (s.byId[id] ? F.qty(L, s.byId[id], n) : String(n));
  const person = (id: string) => names[id] ?? who(L, customer(s, id) ?? { name: "" });
  switch (d.kind) {
    case "credit":
      return { label: person(d.data.customerId), sub: t(L, d.data.amount > 0 ? "l_credit" : "l_paid"), value: F.rupees(Math.abs(d.data.amount)) };
    case "sale":
      return { label: d.data.itemId ? `${item(d.data.itemId)}, ${qty(d.data.itemId, d.data.qty)}` : t(L, "l_sales"), sub: `${t(L, "l_sold")}, ${t(L, MODE_KEY[d.data.mode]).toLowerCase()}`, value: F.rupees(d.data.amount) };
    case "purchase":
      return { label: item(d.data.itemId), sub: t(L, "l_came_in"), value: `+${qty(d.data.itemId, d.data.qty)}` };
    case "count":
      return { label: item(d.data.itemId), sub: t(L, "l_on_shelf"), value: qty(d.data.itemId, d.data.qty) };
    case "soldout":
      return { label: item(d.data.itemId), sub: t(L, "l_soldout") };
    case "item":
      return { label: F.itemName(L, d.data), sub: t(L, "l_new_item"), value: F.rupees(d.data.price) };
    case "price":
      // Only what it is bought at has changed.
      if (d.data.cost !== undefined && d.data.price === d.data.from) return { label: item(d.data.itemId), sub: t(L, "l_buy"), value: F.rupees(d.data.cost) };
      return { label: item(d.data.itemId), sub: d.data.cost === undefined ? t(L, "l_new_price") : `${t(L, "l_buy")} ${F.rupees(d.data.cost)}`, value: F.rupees(d.data.price) };
    case "close": {
      // "Aaj ki sale 8400": the whole stands beside the part that was cash.
      const range = rangeOn(s, d.day ?? s.today);
      const day = salesTotal(s, range);
      const other = Math.round(day.upi + day.credit);
      const when = d.day ? capital(L, F.dayOnly(L, range)) : t(L, "l_closing");
      return { label: t(L, "l_cash"), sub: other ? `${when}, ${mid(L, t(L, "l_total"))} ${F.rupees(other + d.data.cash)}` : when, value: F.rupees(d.data.cash) };
    }
    case "asked":
      return { label: d.data.itemId ? item(d.data.itemId) : d.data.word, sub: t(L, "l_asked") };
    case "expense":
      return { label: d.data.home ? t(L, "l_home") : d.data.what, sub: d.data.home ? undefined : t(L, "l_expenses"), value: F.rupees(d.data.amount) };
    case "owe":
      return { label: names[d.data.supplierId] ?? supplierOf(L, s, d.data.supplierId), sub: d.data.amount > 0 ? (d.data.due ? `${t(L, "l_to_pay")}, ${dayWords(L, s, d.data.due)}` : t(L, "l_to_pay")) : t(L, "l_paid_out"), value: F.rupees(Math.abs(d.data.amount)) };
    case "loss":
      return { label: item(d.data.itemId), sub: t(L, `l_why_${d.data.why}` as Key), value: `−${qty(d.data.itemId, d.data.qty)}` };
    case "expiry":
      return { label: item(d.data.itemId), sub: t(L, "l_expires"), value: F.dateText(L, d.data.on) };
    case "staff":
      return { label: d.data.name, sub: capital(L, t(L, d.data.amount ? (d.data.pay === "salary" ? "pay_salary" : "pay_advance") : "l_day_off")), value: d.data.amount ? F.rupees(d.data.amount) : t(L, "l_days", { n: d.data.leave ?? 1 }) };
    case "note":
      return { label: noteTitle(s, L, d.data), sub: d.data.on ? capital(L, dayWords(L, s, d.data.on, d.data.at)) : t(L, "l_notes") };
    case "noted": {
      const n = s.notes.find((x) => x.id === d.data.id);
      return { label: n ? noteTitle(s, L, n) : "", sub: t(L, "l_done") };
    }
    default:
      return { label: "" };
  }
}

/** Entries that only prepare the way for the one that matters. */
const SMALL = new Set<Draft["kind"]>(["customer", "supplier", "noted", "word"]);
const EACH = new Set<Draft["kind"]>(["purchase", "count", "soldout", "loss", "sale", "asked", "close"]);

const goodsLine = (s: ShopData, L: FullLang, d: Draft & { kind: "item" }, said: string): SheetLine => ({ key: `item.add:${d.data.id}`, intent: "item.add", said, drafts: [d], ...lineOf(s, L, d), items: [], amount: d.data.price });
/** The goods an entry speaks of. */
const goodsOf = (d: Draft): string[] => ("itemId" in d.data && d.data.itemId ? [d.data.itemId] : d.kind === "credit" ? (d.data.items ?? []) : []);

/** Goods named a moment ago and not saved yet go along with whatever speaks of them. */
export function carry(s: ShopData, a: Answer, fresh: Item[]): Answer {
  const pend = a.pending;
  if (!pend) return a;
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  const said = new Set(pend.drafts.flatMap(goodsOf));
  const have = new Set(goodsIn(pend.drafts).map((x) => x.id));
  const need = fresh.filter((x) => said.has(x.id) && !have.has(x.id)).map((data) => ({ kind: "item" as const, data }));
  if (!need.length) return a;
  const lines = pend.lines && [...need.map((d) => goodsLine(s, L, d, d.data.name)), ...pend.lines];
  const cards = a.cards.map((c) => (c.kind === "confirm" ? { ...c, rows: [...need.map((d) => lineOf(s, L, d)), ...c.rows] } : c.kind === "sheet" && lines ? { ...c, lines } : c));
  return { ...a, cards, pending: { ...pend, drafts: [...need, ...pend.drafts], lines } };
}

export function linesOf(s: ShopData, L: FullLang, a: Answer, p: Parse, said: string): SheetLine[] {
  const pend = { ...a.pending! };
  // New goods stand on lines of their own, whatever was said about them.
  const goods = pend.drafts.flatMap((d) => (d.kind === "item" ? [goodsLine(s, L, d, said)] : []));
  pend.drafts = pend.drafts.filter((d) => d.kind !== "item");
  if (!pend.drafts.length) return goods;
  const names: Record<string, string> = {};
  for (const d of pend.drafts) {
    if (d.kind === "customer") names[d.data.customerId] = d.data.name;
    if (d.kind === "supplier") names[d.data.id] = d.data.name;
  }
  const make = (drafts: Draft[], main: Draft): SheetLine => {
    const amount = main.kind === "close" ? main.data.cash : "amount" in main.data ? Math.abs(main.data.amount ?? 0) : "qty" in main.data ? main.data.qty : undefined;
    return { key: keyOf(main, a.intent), intent: a.intent, said, drafts, ...lineOf(s, L, main, names), aloud: inHindi(s, L, main, names), customer: pend.customer, newName: pend.newName, items: pend.items ?? p.ent.items, amount };
  };
  const main = pend.drafts.filter((d) => !SMALL.has(d.kind));
  if (main.length > 1 && main.every((d) => EACH.has(d.kind))) return [...goods, ...main.map((d) => make([d], d))];
  const bill = main.filter((d) => d.kind === "owe");
  if (a.intent === "stock.purchase" && bill.length) return [...goods, ...main.filter((d) => d.kind !== "owe").map((d) => (d.kind === "price" ? { ...make([d], d), key: keyOf(d, "price.set"), intent: "price.set" as const } : make([d], d))), { ...make(bill, bill[bill.length - 1]), intent: bill.length > 1 ? "owe.pay" : "owe.add" }];
  return [...goods, make(pend.drafts, main[main.length - 1] ?? pend.drafts[pend.drafts.length - 1])];
}

function keyOf(d: Draft, intent: IntentId): string {
  const x = d.data as Record<string, unknown>;
  return `${intent}:${x.customerId ?? x.itemId ?? x.supplierId ?? x.id ?? x.name ?? x.what ?? x.word ?? x.text ?? ""}${d.kind === "staff" ? (x.leave ? ":off" : `:${x.pay}`) : ""}${d.day && d.kind !== "close" ? `:${d.day}` : ""}`;
}

/** Add to what is already waiting. The same person or item again is a change of mind, not a second entry. */
function gather(old: SheetLine[], more: SheetLine[]): { lines: SheetLine[]; changed?: SheetLine } {
  const lines = [...old];
  let changed: SheetLine | undefined;
  for (const x of more) {
    const i = lines.findIndex((y) => y.drafts.length && y.key === x.key);
    if (i >= 0) {
      lines[i] = x;
      changed = x;
    } else lines.push(x);
  }
  return { lines, changed };
}

/** Hinglish is spoken by a Hindi voice, so it reads the line in Hindi. */
const inHindi = (s: ShopData, L: FullLang, d: Draft, names: Record<string, string>) => (L === "hinglish" ? lineText(lineOf(s, "hi", d, names)) : undefined);
const lineText = (x: Pick<SheetLine, "label" | "value" | "sub">) => [x.label, x.value, x.sub?.toLowerCase()].filter(Boolean).join(", ");

type Say = { key: Key; what?: string };

/** The answer for a sheet: every line, and one question for all of them. */
export function sheetAnswer(s: ShopData, a: Pick<Answer, "lang">, lines: SheetLine[], say?: Say, ways?: { given: string; paid: string }, next?: string): Answer {
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  const R = new Reply({ lang: a.lang, L, s, intent: "many", confidence: 0.95 });
  const ready = lines.filter((x) => x.drafts.length);
  const loose = lines.length - ready.length;
  const count = ready.length;
  R.facts.count = count;
  // Reminders and dates change no money, so they are written at once and can be taken back.
  const quiet = count > 0 && !loose && ready.every((x) => x.intent === "note.add" || x.intent === "note.done" || x.intent === "expiry.add" || x.intent === "staff.leave");
  if (ways && !count) R.say("sheet_way");
  else {
    if (count || say) R.say(quiet ? (count === 1 ? "sheet_done_one" : "sheet_done") : (say?.key ?? (count === 1 ? "sheet_one" : "sheet")), { count, what: say?.what });
    if (!say && count) R.aloudHere(() => ready.slice(0, 6).map((x) => x.aloud ?? lineText(x)).join(". ") + (L === "hi" || L === "hinglish" ? "।" : "."));
    // One line with a choice to make is simply asked about; it can be answered in words.
    const [first] = lines.filter((x) => !x.drafts.length);
    if (loose === 1 && first.options && first.need) R.say("sheet_open", (_l, sp) => ({ need: (sp && first.aloud) || first.need }));
    else if (loose) R.say("sheet_unclear", { n: loose });
  }
  R.card({ kind: "sheet", lines, ways });
  // Somebody or something new that is named twice still goes in once.
  const opened = new Set<string>();
  const drafts = ready.flatMap((x) => x.drafts).filter((d) => {
    const id = d.kind === "customer" ? d.data.customerId : d.kind === "supplier" || d.kind === "item" ? d.data.id : undefined;
    return !id || (!opened.has(id) && !!opened.add(id));
  });
  if (drafts.length) {
    const cust = [...ready].reverse().find((x) => x.customer);
    R.pending = { intent: "many", drafts, lines, yes: count === 1 ? t(L, "l_yes") : t(L, "l_save_all", { n: count }), no: t(L, "l_no"), customer: cust?.customer, auto: quiet || undefined };
  }
  return R.ask(next).build();
}

/** Turn the clauses of one breath into lines, joining whatever was already waiting. */
export function breathAnswer(cs: Clause[], s: ShopData, whole: Answer, ctx: Context): Answer {
  const L: FullLang = isFull(whole.lang) ? whole.lang : "en";
  const lines: SheetLine[] = [];
  const asks: string[] = [];
  cs.forEach((c, i) => {
    if (c.good) {
      for (const x of linesOf(s, L, c.a, c.p, c.said)) lines.push({ ...x, key: lines.some((y) => y.key === x.key) ? `${x.key}#${i}` : x.key });
    } else if (c.p.question && !c.p.ent.wayUnsure) asks.push(c.said);
    else {
      const which = c.a.cards.find((k) => k.kind === "choose");
      const options = which?.kind === "choose" ? which.options : undefined;
      // Who it is may be the very thing that is open.
      const who1 = c.p.ent.customer && !options?.some((x) => x.is) ? customer(s, c.p.ent.customer.id) : undefined;
      const key = nameOnly(c) ? "sheet_bare" : c.p.ent.wayUnsure ? "sheet_way" : which || c.a.await || RECORD.has(c.p.intent) ? undefined : "l_finish";
      const need = key ? t(L, key) : c.a.text;
      const aloud = key ? t(L === "hinglish" ? "hi" : L, key) : c.a.speak;
      lines.push({ key: `?${i}`, intent: c.p.intent, said: c.said, label: who1 && c.p.ent.money ? who(L, who1) : capital(L, c.said.replace(/[\s,;:.।]+$/u, "")), value: who1 && c.p.ent.money ? F.rupees(c.p.ent.money) : undefined, drafts: [], need, aloud, options, customer: options?.some((x) => x.is) ? undefined : c.p.ent.customer?.id, newName: c.p.ent.newName, amount: c.p.ent.money });
    }
  });
  const unsure = lines.filter((x) => !x.drafts.length && x.amount && (x.customer || x.newName));
  const bare = lines.filter((x) => !x.drafts.length && !x.amount && x.customer);
  const list = (key: Key) => [...unsure.map((x) => t(L, key, { name: x.customer ? who(L, customer(s, x.customer)!) : x.newName, amount: F.rupees(x.amount!) })), ...bare.map((x) => x.said)].join(", ");
  const ways = unsure.length > 0 && lines.length > 1 && unsure.length + bare.length === lines.length ? { given: list("f_add_udhaar"), paid: list("f_paid") } : undefined;
  if (!ctx.sheet?.length || ways) return sheetAnswer(s, whole, lines, undefined, ways, asks[0]);
  const g = gather(ctx.sheet, lines);
  return sheetAnswer(s, whole, g.lines, { key: "sheet_added" }, undefined, asks[0]);
}

/** One more complete entry while others are waiting. */
export function addTo(sheet: SheetLine[], a: Answer, p: Parse, s: ShopData, said: string): Answer {
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  // A line that was missing a word is finished by this one.
  const mine = linesOf(s, L, a, p, said);
  const rest = sheet.filter((x) => x.drafts.length || !(x.said === said || (x.customer && x.customer === mine[0].customer)));
  const g = gather(rest, mine);
  if (g.lines.length === 1) return a;
  return sheetAnswer(s, a, g.lines, g.changed ? { key: "sheet_changed", what: lineText(g.changed) } : { key: "sheet_added" });
}

/* ───────── changing the sheet by voice ───────── */

const OFF = W("hata hatao hatado hatana nikal nikalo nikaal cancel remove delete drop kaat kaato mat हटा हटाओ हटाना निकालो कैंसल काढ काढा काढून काढुन नको रद्द हटाव કાઢ કાઢી કાઢો રદ હટાવો kadh kadho");

/** One line less. New goods that are taken off can't come in or run out either; money that was said about them stays. */
function takeOff(lines: SheetLine[], x?: SheetLine): SheetLine[] {
  const gone = new Set(goodsIn(x?.drafts).map((g) => g.id));
  return lines
    .filter((y) => y !== x)
    .flatMap((y) => {
      const drafts = y.drafts.flatMap((d): Draft[] => {
        if (!goodsOf(d).some((id) => gone.has(id))) return [d];
        if (d.kind === "credit") return [{ ...d, data: { ...d.data, items: d.data.items!.filter((id) => !gone.has(id)) } }];
        return d.kind === "sale" ? [{ ...d, data: { ...d.data, itemId: undefined } }] : [];
      });
      return drafts.length || !y.drafts.length ? [{ ...y, drafts }] : [];
    });
}

/** "Maggi hata do", "Gupta ji 400", "nahi, 300": edits to lines that are waiting. */
export function amend(sheet: SheetLine[], a: Pick<Answer, "lang">, p: Parse, s: ShopData): Answer | undefined {
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  const ready = sheet.filter((x) => x.drafts.length);
  if (ready.length < 2 || p.question) return undefined;
  const ids = p.ent.items.flatMap((r) => r.ids);
  const sounds = p.tokens.filter((x) => x.length > 2 && !OFF.has(x)).map(phon);
  const about = (x: SheetLine) =>
    (!!p.ent.customer && x.customer === p.ent.customer.id) ||
    (ids.length > 0 && x.drafts.some((d) => (d.kind === "item" ? ids.includes(d.data.id) : "itemId" in d.data && d.data.itemId && ids.includes(d.data.itemId)))) ||
    (!p.ent.customer && !ids.length && normalize(x.label).split(" ").some((w) => w.length > 2 && sounds.includes(phon(w))));
  const target = [...ready].reverse().find(about);
  if (p.tokens.some((x) => OFF.has(x)) && p.tokens.length <= 7 && target) {
    const off = ready.find((x) => x.intent === "item.add" && about(x)) ?? target;
    return sheetAnswer(s, a, takeOff(sheet, off), { key: "sheet_removed", what: lineText(off) });
  }
  const nums = p.ent.numbers.filter((n) => !n.unit);
  const refuses = p.tokens.some((x) => NO.has(x));
  const plain = p.tokens.every((x, i) => NO.has(x) || MONEY.has(x) || p.ent.numbers.some((n) => i >= n.start && i < n.end) || x.length <= 2 || /^(sahi|galat|sorry|matlab|actually|make|it|nahi|karo|kar|do|likho)$/.test(x));
  if (nums.length && nums.length <= 2 && ((target && p.ent.wayUnsure) || (refuses && plain))) {
    const amount = nums[nums.length - 1].v;
    // "8400 nahi, 8200" is about the line that says 8400; otherwise the last one with a figure.
    const line = target ?? ready.find((x) => nums.length > 1 && x.amount === nums[0].v) ?? [...ready].reverse().find((x) => x.amount !== undefined);
    if (!line) return undefined;
    const per = line.items?.length === 1 && s.byId[line.items[0].ids[0]] && (line.amount ?? 1) % 1 ? piecesIn(s.byId[line.items[0].ids[0]]) : undefined;
    const next = changed(s, L, line, per ? amount / per : amount);
    return sheetAnswer(s, a, sheet.map((x) => (x === line ? next : x)), { key: "sheet_changed", what: lineText(next) });
  }
  return undefined;
}

function changed(s: ShopData, L: FullLang, line: SheetLine, amount: number): SheetLine {
  const drafts = line.drafts.map((d): Draft => withAmount(d, amount));
  const main = drafts.filter((d) => !SMALL.has(d.kind)).pop() ?? drafts[drafts.length - 1];
  const names = Object.fromEntries(drafts.flatMap((d) => (d.kind === "customer" ? [[d.data.customerId, d.data.name]] : d.kind === "supplier" ? [[d.data.id, d.data.name]] : [])));
  return { ...line, drafts, amount, ...lineOf(s, L, main, names), aloud: inHindi(s, L, main, names) };
}

/** The sheet with another figure in one line. */
export function withLine(s: ShopData, a: Answer, key: string, amount: number): Answer {
  const L: FullLang = isFull(a.lang) ? a.lang : "en";
  let said: SheetLine | undefined;
  const lines = (a.pending?.lines ?? []).map((x) => (x.key === key && x.drafts.length ? (said = changed(s, L, x, amount)) : x));
  return sheetAnswer(s, a, lines, said && { key: "sheet_changed", what: lineText(said) });
}

function withAmount(d: Draft, amount: number): Draft {
  switch (d.kind) {
    case "credit":
    case "owe":
      return { ...d, data: { ...d.data, amount: Math.sign(d.data.amount) * amount } } as Draft;
    case "sale":
    case "expense":
    case "staff":
      return { ...d, data: { ...d.data, amount } } as Draft;
    case "close":
      return { ...d, data: { cash: amount } };
    case "purchase":
    case "count":
    case "loss":
      return { ...d, data: { ...d.data, qty: amount } } as Draft;
    case "price":
      return { ...d, data: { ...d.data, price: amount } };
    case "item":
      return { ...d, data: { ...d.data, price: amount, cost: d.data.price > 0 ? Math.round(((d.data.cost * amount) / d.data.price) * 100) / 100 : d.data.cost } };
    default:
      return d;
  }
}

/** The sheet with one line taken off by hand. */
export const without = (s: ShopData, a: Answer, key: string): Answer => sheetAnswer(s, a, takeOff(a.pending?.lines ?? [], a.pending?.lines?.find((x) => x.key === key)));
