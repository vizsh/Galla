/* The sums done at a counter with three people waiting: change from a note, "45 + 120", ₹20 of sugar,
   a margin, the price of one out of a box. Plain arithmetic on the figures that were said. */
import { earlier } from "./later.ts";
import type { Item, ShopData } from "../data/types.ts";
import type { Seen } from "./desk.ts";
import { NUMBER_WORDS } from "./lexicon.ts";
import { asciiDigits } from "./text.ts";

export type Sum =
  | { kind: "change"; bill: number; given: number; goods?: { itemId: string; qty: number }[] }
  | { kind: "total"; parts: string; value: number }
  | { kind: "worth"; itemId: string; amount: number }
  | { kind: "margin"; buy: number; sell: number }
  | { kind: "sell"; buy: number; pct: number; itemId?: string }
  | { kind: "each"; total: number; qty: number; unit?: string }
  | { kind: "free"; buy: number; free: number; itemId?: string; price?: number }
  | { kind: "off"; amount: number; pct: number; itemId?: string };

const P = (...xs: string[]) => xs.join("|").split("|");
const W = (s: string) => new Set(s.split(" "));

/* ───────── "45 + 120 + 30" ───────── */

const PLUS = W("+ plus jod aur and और आणि અને ane ani अधिक વત્તા");
const LESS = W("- − – minus ghata ghatao घटा घटाओ माइनस वजा बाद ઓછા માઇનસ less");
const TIMES = W("× * x into times guna gunaa multiply multiplied गुणा गुना इनटू गुणिले ગુણ્યા ગુણા");
const OVER = W("÷ / divide divided bhag bhaag भाग भागिले ભાગ્યા");
const SUMMING = W("total jodo jod jodke sum add totalkaro जोड़ जोड़ो जोडो कुल टोटल एकूण बेरीज કુલ સરવાળો ટોટલ");
const AROUND = W(
  "= kitna kitne kitni hua hue hota hote hai hain hoga honge karo kar karke do batao bata bolo how much is what whats the equals equal to by it up of kya ka ke ki mein me se please zara galla calculate calculator hisaab hisab rs rupaye rupees rupee " +
    "कितना कितने कितनी हुआ हुए होता होगा है हैं करो करके बताओ क्या का के में से हिसाब रुपये किती झाले झालं होतात आहे सांग करा કેટલા કેટલું થાય થયા થયું છે કહો કરો રૂપિયા kiti ketla zale thaya thay",
);

/** A line that is nothing but figures and signs, worked out left to right with × and ÷ first. */
export function reckon(text: string): { parts: string; value: number } | undefined {
  const x = asciiDigits(text).toLowerCase().replace(/(\d),(?=\d{2,3}(\D|$))/g, "$1").replace(/₹/g, " ");
  const toks = x.match(/\d+(?:\.\d+)?|[+\-−–×*÷/=]|[\p{L}\p{M}]+/gu) ?? [];
  const nums: number[] = [];
  const ops: string[] = [];
  let summing = false;
  let asked = /[?=]/.test(text);
  let open = false;
  for (const t of toks) {
    const n = /^\d/.test(t) ? Number(t) : undefined;
    if (n !== undefined) {
      if (nums.length && !open) ops.push("+?");
      nums.push(n);
      open = false;
      continue;
    }
    const op = PLUS.has(t) ? "+" : LESS.has(t) ? "-" : TIMES.has(t) ? "*" : OVER.has(t) ? "/" : undefined;
    if (SUMMING.has(t)) summing = true;
    if (op && nums.length && !open) {
      ops.push(op);
      open = true;
    } else if (SUMMING.has(t) || AROUND.has(t)) asked = true;
    else if (!op) return undefined;
  }
  if (open) ops.pop();
  if (nums.length < 2 || nums.length > 60) return undefined;
  if (ops.includes("+?")) {
    if (!summing) return undefined;
    ops.forEach((o, i) => o === "+?" && (ops[i] = "+"));
  }
  // "12/5" may be a date and "98-20" a phone number: only when a sum is plainly meant.
  if (!asked && !summing && ops.every((o) => o === "/" || o === "-") && !(ops.length === 1 && ops[0] === "-" && nums[0] > nums[1] && nums[1] >= 10 && /\s[-−–]\s/.test(text))) return undefined;
  const terms = [nums[0]];
  const signs: number[] = [1];
  ops.forEach((o, i) => {
    const n = nums[i + 1];
    if (o === "*") terms[terms.length - 1] *= n;
    else if (o === "/") terms[terms.length - 1] /= n || NaN;
    else {
      terms.push(n);
      signs.push(o === "-" ? -1 : 1);
    }
  });
  const value = Math.round(terms.reduce((a, v, i) => a + v * signs[i], 0) * 100) / 100;
  const SIGN: Record<string, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  return Number.isFinite(value) ? { parts: nums.map((n, i) => (i ? `${SIGN[ops[i - 1]]} ${n}` : String(n))).join(" "), value } : undefined;
}

/* ───────── the rest, by what was asked ───────── */

const BACK = P(
  "how much back|wapas|vapas|vapis|wapis|lautana|lautau|lautaun|lautane|chhutta|chutta|chhutte|chutte|chhuta|khulla|khulle|khula|chillar|change|give back|return|balance|parat|sutte|pacha|paacha|pachha",
  "वापस|लौटाना|लौटाऊं|लौटाने|छुट्टा|छुट्टे|खुल्ला|खुल्ले|खुले|चिल्लर|परत|सुट्टे|मोड|પાછા|પાછું|પાછુ|છૂટા|છુટ્ટા|પરત",
);
const GIVEN = P("diye|diya|dia|de raha|de rahe|note|given|gave|out of|hands|paid|दिए|दिये|दिया|दे रहा|नोट|दिले|दिली|નોટ|આપ્યા|આપી|dile|aapya|apya");
const BILL = P("hua|hue|huye|bill|total|saman|saaman|bana|bane|worth|हुआ|हुए|बिल|सामान|बना|बने|टोटल|झाले|झालं|झाली|થયું|થયા|બિલ|સામાન|zale|thaya|thayu");
/** "Verma ji ko 300 udhaar, bijli ka bill 1200 diya": two entries, not a note handed over for a bill. */
const ON_KHATA = P("udhaar|udhar|udhari|khate|khata|credit|उधार|उधारी|खाते|खाता|खात्यात|ઉધાર|ઉધારી|ખાતે|ખાતામાં");
const SENT = P("galti|galati|mistake|mistakenly|upi|gpay|phonepe|paytm|payment|bheja|bheje|sent|fake|fraud|cash back|cashback|गलती|भेजा|भेजे|पेमेंट|यूपीआई|चुकून|पाठवले|ભૂલથી|મોકલ્યા|પેમેન્ટ");
const PRICED = P("price|prices|rate|rates|bhav|bhaav|daam|dam|kimat|kimmat|दाम|भाव|रेट|कीमत|क़ीमत|किंमत|ભાવ|રેટ|કિંમત");
/** Words that can stand beside goods and a customer's note without meaning anything else. */
const AT_COUNTER = new Set(
  ("aur and or & ka ki ke kitna kitne hai hain hua hue ne usne unhone isne customer grahak note notes ka diya diye di de raha rahe rahi rs rupaye rupees rupee total bill saman saaman do dena doon du wapas vapas lautana chhutta chutta change give given gave back return i how much for the a of he she they to packet packets pack kg kilo piece pieces " +
    "और का की के कितना कितने है हैं हुआ हुए ने उसने उन्होंने ग्राहक नोट दिया दिए दिये रुपये रुपए टोटल बिल सामान दो देना दूँ दूं वापस लौटाना छुट्टा पैकेट किलो आणि ने त्याने त्यांनी दिले दिली किती परत द्यायचे झाले झालं पाकिट અને એ એણે એમણે આપ્યા આપી કેટલા પાછા આપવાના થયા થયું પેકેટ").split(" "),
);
const EACH = P(
  "kilo kitne|kilo kitna|kg kitne|kg kitna|ek kitne|ek kitna|ek ka kitna|ek ka bhav|ek ka rate|per kilo|per kg|per piece|per packet|per litre|each|apiece|pada|padaa|padta|padega|padi|padla|padyu|ek kiti",
  "एक कितने|एक कितना|एक का कितना|किलो कितने|किलो कितना|प्रति किलो|पड़ा|पड़ता|पड़ेगा|पड़ी|एक कितीला|एक किती|एकाची|किलो किती|किलो कितीला|पडला|पडलं|पडली|पडतं|पडतो|એક કેટલા|એક કેટલાનું|એકનો|કિલો કેટલા|પડ્યું|પડ્યો|પડી|પડે",
);
const OFF = P("off|discount|chhoot|chhut|chut|choot|छूट|डिस्काउंट|सूट|સૂટ|છૂટ|ડિસ્કાઉન્ટ|kam karke|kam karo");
const EARN = P("margin|profit|munafa|munaafa|fayda|faayda|kamai|kamana|nafa|bachega|bachta|मार्जिन|मुनाफा|फायदा|कमाई|नफा|બચત|નફો|માર્જિન|ફાયદો|nafo|bechu|bechun|bechna|बेचूं|बेचना|विकू|विकायचं|વેચું|વેચવું|selling price|sell at|sell it");
const BOUGHT = P("liya|liye|li|kharida|kharidi|kharide|laya|cost|costs|bought|buy|padta|pada|khareed|लिया|ली|खरीदा|खरीदी|घेतला|घेतली|घेतलं|લીધું|લીધો|ખરીદ્યું|ghetla|lidhu");
const FREE = "(?:free|muft|mufat|mofat|फ्री|मुफ्त|मोफत|ફ્રી|મફત)";
const FREE_ON = [
  new RegExp(` (\\d+)(?: (?!\\d)\\S+){0,2}? (?:pe|par|per|with|ke saath|ke sath|get|plus|lo to|पे|पर|के साथ|वर|લો તો|સાથે|પર)(?: (?!\\d)\\S+)? (\\d+)(?: (?!\\d)\\S+)? ${FREE}(?= )`, "u"),
  new RegExp(` buy (\\d+).{0,20} get (\\d+)`, "u"),
];
const FREE_FIRST = new RegExp(` (\\d+)(?: (?!\\d)\\S+)? ${FREE} (?:on|with|for every|pe|par)(?: \\S+)? (\\d+)(?= )`, "u");
const PCT = /(\d+(?:\.\d+)?)\s*(?:%|percent|per cent|pct|takka|takke|taka|pratishat|प्रतिशत|परसेंट|पर्सेंट|टक्के|टक्का|टका|ટકા)/u;
const LOOSE = new Set(["kg", "l", "m"]);
const OF = new Set(["ka", "ki", "ke", "का", "की", "के", "चा", "ची", "चे", "चं", "च्या", "નું", "ની", "નો", "ના", "worth", "of", "wali", "wala", "वाली", "वाला"]);
const POUR = P("kitna aayega|kitni aayegi|kitna milega|kitni milegi|kitna dena|kitni deni|kitna du|kitni du|kitna doon|kitne gram|kitna gram|how much|how many|kitna tol*|kitni tol*|tol do|naap|कितना आएगा|कितनी आएगी|कितना मिलेगा|कितना देना|कितनी देनी|कितने ग्राम|कितना दूं|किती येईल|किती देऊ|किती ग्रॅम|કેટલું આવે|કેટલી આવે|કેટલું આપું|કેટલા ગ્રામ|kiti yeil|kiti deu|ketlu aave|ketli aave");

export const priceOf = (s: ShopData, refs: Seen["items"]) => refs.reduce((a, r) => a + (r.qty ?? 1) * (s.byId[r.ids[0]]?.price ?? 0), 0);

export function sumOf(x: Seen): Sum | undefined {
  const plain = reckon(x.text);
  if (plain) return { kind: "total", ...plain };

  const digits = ` ${x.toks.map((t) => (NUMBER_WORDS[t] && !NUMBER_WORDS[t].mult ? String(NUMBER_WORDS[t].v) : t)).join(" ")} `;
  const only = x.items.length === 1 ? x.items[0].ids[0] : undefined;
  // The 15 of "15 tarikh ko 900 diye" is a day.
  const day = earlier(x.toks, x.s.today)?.span;
  const amounts = x.numbers.filter((n) => !n.unit && !(day && n.start >= day[0] && n.start < day[1])).map((n) => n.v);

  /* "12 pe 1 free" */
  const f = FREE_ON.map((r) => r.exec(digits)).find(Boolean);
  const g = f ? undefined : FREE_FIRST.exec(digits);
  if (f || g) {
    const buy = Number(f ? f[1] : g![2]);
    const free = Number(f ? f[2] : g![1]);
    if (buy > 0 && free > 0 && free <= buy) return { kind: "free", buy, free, itemId: only, price: x.numbers.find((n) => n.v !== buy && n.v !== free)?.v };
  }

  /* "20% off on 500", "40 ka liya, 20% margin" */
  const pct = PCT.exec(asciiDigits(x.text).toLowerCase());
  if (pct) {
    const p = Number(pct[1]);
    const other = x.numbers.find((n) => n.v !== p)?.v ?? (x.numbers.filter((n) => n.v === p).length > 1 ? p : undefined);
    if (p > 0 && p < 100) {
      if (x.says(OFF) && (other || only)) return { kind: "off", amount: other ?? x.s.byId[only!].price, pct: p, itemId: other ? undefined : only };
      if (x.says(EARN) && (other || only)) return { kind: "sell", buy: other ?? x.s.byId[only!].cost, pct: p, itemId: only };
    }
  }
  if (amounts.length === 2 && x.says(EARN) && x.says(BOUGHT) && !x.person) return { kind: "margin", buy: amounts[0], sell: amounts[1] };

  /* "50 kilo ki bori 2100 ki, kilo kitne ka pada" */
  if (x.says(EACH)) {
    const sized = x.numbers.find((n) => n.unit && n.v > 0);
    const held = x.items.find((r) => r.qty !== undefined);
    const total = x.numbers.find((n) => n !== sized && (n.money || (n.v !== held?.qty && !n.unit)));
    if (total && (sized || held)) {
      const unit = sized?.unit ?? held?.unit ?? x.s.byId[held?.ids[0] ?? ""]?.unit;
      const v = sized?.v ?? held!.qty!;
      // "24 ka dabba 480 ka aata hai": the box costs 480 and holds 24.
      if (v > total.v && unit !== "g" && unit !== "ml") return { kind: "each", total: v, qty: total.v, unit: "pc" };
      return unit === "dozen" ? { kind: "each", total: total.v, qty: v * 12, unit: "pc" } : unit === "g" ? { kind: "each", total: total.v, qty: v / 1000, unit: "kg" } : { kind: "each", total: total.v, qty: v, unit };
    }
    // The "ek" of "ek kitne ka pada" is not a figure in the sum.
    const two = amounts.length > 2 ? amounts.filter((v) => v !== 1) : amounts;
    if (two.length === 2 && Math.min(...two) > 0) return { kind: "each", total: Math.max(...two), qty: Math.min(...two) };
  }

  /* "Gave 500 for 372" */
  const forBill = /^ (?:(?:he|she|they|customer|i was) )?(?:gave|given|paid) (?:me )?(?:rs )?(\d+)(?: rs| rupees| note)? (?:for|against|on) (?:a |the )?(?:bill of |bill )?(?:rs )?(\d+) /.exec(digits);
  if (forBill && amounts.length === 2 && !x.items.length) return { kind: "change", bill: Number(forBill[2]), given: Number(forBill[1]) };

  /* "372 hua, 500 diye, kitna wapas" */
  if (!x.says(SENT)) {
    const asks = x.says(BACK);
    if (amounts.length === 2 && !x.items.length && (asks || (!x.person && !x.supplier && !x.says(ON_KHATA) && x.says(GIVEN) && x.says(BILL))) && (!x.person || x.question)) {
      const plainOnes = x.numbers.filter((n) => !n.unit);
      // "Bill 372, 300 diye": the words beside each figure say which is which, and 300 is then short.
      const by = (cues: string[]) => {
        const hit = plainOnes.map((n, i) => x.near(Math.max(plainOnes[i - 1]?.end ?? 0, n.start - 1), n.start, cues) || x.near(n.end, Math.min(plainOnes[i + 1]?.start ?? x.toks.length, n.end + 3), cues));
        return hit[0] !== hit[1] ? (hit[0] ? 0 : 1) : undefined;
      };
      const given = by(GIVEN);
      const bill = by(BILL);
      const paid = given ?? (bill === undefined ? undefined : 1 - bill);
      return paid === undefined ? { kind: "change", bill: Math.min(...amounts), given: Math.max(...amounts) } : { kind: "change", bill: amounts[1 - paid], given: amounts[paid] };
    }
    // "2 Maggi, 1 dudh, 500 diya": the goods make the bill, and the note has to cover it.
    if (x.items.length && x.items.every((r) => r.qty !== undefined || x.items.length === 1)) {
      const counts = (n: Seen["numbers"][number], r: Seen["items"][number]) => r.qty === n.v && Math.abs(n.start - r.start) <= 2;
      const notes = x.numbers.filter((n) => !n.unit && !x.items.some((r) => counts(n, r)));
      const loose = x.toks.filter((t, i) => !x.items.some((r) => i >= r.start && i < r.end) && !x.numbers.some((n) => i >= n.start && i < n.end) && !AT_COUNTER.has(t));
      const bill = priceOf(x.s, x.items);
      const given = notes[0]?.v;
      if (notes.length === 1 && ((asks && x.question && !x.says(PRICED)) || (!x.person && !x.supplier && !loose.length && (asks || x.says(GIVEN)) && given >= bill && given <= Math.max(500, bill * 2.5 + 100)))) {
        return { kind: "change", bill, given, goods: x.items.map((r) => ({ itemId: r.ids[0], qty: r.qty ?? 1 })) };
      }
    }
    // "500 diye" straight after a total.
    if (amounts.length === 1 && !x.items.length && !x.person && !x.supplier && x.ctx.lastTotal && x.toks.length <= 7 && (asks || x.says(GIVEN)) && amounts[0] >= 1) return { kind: "change", bill: x.ctx.lastTotal, given: amounts[0] };
  }

  /* "20 ka chini": how much of a loose thing an amount buys. */
  if (x.items.length === 1 && !x.person && !x.supplier && x.numbers.length === 1 && !x.numbers[0].unit) {
    const n = x.numbers[0];
    const it: Item | undefined = x.s.byId[x.items[0].ids[0]];
    const linked = n.money || /^(रुपयां|रुपयाच|રૂપિયાન|rupaya*ch|rupiyan)/.test(x.toks[n.end] ?? "") || OF.has(x.toks[n.end] ?? "") || (x.lang === "en" && /^(for|worth)$/.test(x.toks[n.start - 1] ?? ""));
    const bare = x.toks.length <= (n.end - n.start) + 3;
    if (it && linked && it.price > 0 && !it.service && (x.says(POUR) || (bare && LOOSE.has(it.unit) && n.start < x.items[0].start))) return { kind: "worth", itemId: it.id, amount: n.v };
  }
  return undefined;
}

const NOTES = [500, 200, 100, 50, 20, 10, 5, 2, 1];
/** The fewest notes and coins that make an amount. */
export function notesFor(amount: number): [note: number, count: number][] {
  let left = Math.round(amount);
  const out: [number, number][] = [];
  for (const n of NOTES) {
    const k = Math.floor(left / n);
    if (k) out.push([n, k]);
    left -= k * n;
  }
  return out;
}
