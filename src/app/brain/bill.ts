/* What a delivery came to. "HUL se 20 Surf aaye 2500 ke": the whole bill. "20 Surf aaye 125 ke": the rate of one.
   When the bill is for one kind of goods and the figure makes sense, it also says what one costs the shop now. */
import type { Item } from "../data/types.ts";
import { dayWord, toCome } from "./later.ts";
import { MONEY } from "./lexicon.ts";
import { normalize } from "./text.ts";

const W = (s: string) => new Set(s.split(/\s+/).map((w) => normalize(w)).filter(Boolean));

export type Bill = {
  /** What the whole delivery came to. */
  total: number;
  /** Set when the figure that was said is for one. */
  rate?: number;
  /** What one costs now. Unset when the bill may hold more than these goods. */
  each?: number;
};

const paise = (n: number) => Math.round(n * 100) / 100;
/** How many times bigger one is than the other, either way round. */
const apart = (x: number, y: number) => (x > 0 && y > 0 ? Math.max(x / y, y / x) : Infinity);

const WHOLE = W("bill total kul बिल कुल एकूण બિલ કુલ");

export function billOf(lines: { it: Item; qty: number }[], said: number, tokens: string[]): Bill {
  if (lines.length !== 1 || !(lines[0].qty > 0)) return { total: said };
  const { it, qty } = lines[0];
  const usual = it.cost > 0 ? it.cost : it.price * 0.85;
  const forOne = qty > 1 && apart(said, usual) < 1.45 && apart(said, usual) < apart(said, usual * qty);
  const total = forOne ? paise(said * qty) : said;
  const each = paise(total / qty);
  // "2900 ka bill" may be for other goods as well.
  const only = forOne || !tokens.some((x) => WHOLE.has(x));
  return { total, rate: forOne ? said : undefined, each: only && apart(each, usual) < 1.3 ? each : undefined };
}

const SUM = W(
  "ka ke ki mein me main ma maa bill total kul rs rupaye rupay rupees rupee for at came to is was it hua hue hui bana bane la cha che chi chya na ni nu no hisaab hisab se wala wale wali waala waale " +
    "वाला वाले वाली वाळा વાળા વાળું વાળી का के की में बिल कुल रुपये रुपए रुपया हुआ हुए बना बने हिसाब से ला चा चे ची चं च्या मध्ये एकूण झाले झालं रुपयांचे ના નો ની નું માં બિલ કુલ રૂપિયા થયા થયું હિસાબે ₹",
);
/** "…, 1450 ka bill", "…, 125 wale": a figure and nothing that says what it is for. */
export const justSum = (tokens: string[], isNumber: (i: number) => boolean): boolean => tokens.some((_, i) => isNumber(i)) && tokens.every((t, i) => isNumber(i) || SUM.has(t));

const BOUGHT = W("liya liye li kharida kharide kharidi khareeda khareede bought took got लिया लिए लिये ली खरीदा खरीदे खरीदी ख़रीदा ख़रीदे घेतला घेतले घेतली घेतलं લીધા લીધું લીધી લીધો ખરીદ્યા ખરીદ્યું");
/** "HUL se 20 Surf liye": from a supplier, so it came in. */
export const boughtIn = (tokens: string[]) => tokens.some((t) => BOUGHT.has(t));

/* How a delivery was paid for, told in the same breath: "paise abhi nahi diye", "5 tarikh ko dena hai", "cash diya",
   "500 diye baaki udhaar". A part paid keeps both figures. When the words don't settle it, Galla asks. */
const GAVE = W(
  "diya diye dia diyaa di paid gave given chukaya chukaye chukta aapya aapyu didha didhu dile dila " +
    "दिया दिए दिये दी चुकाया चुकाए दिले दिला दिली दिलं दिल्या આપ્યા આપ્યું આપ્યો આપી દીધા દીધું ચૂકવ્યા ચૂકવી",
);
const NOT = W("nahi nahin nhi nai naahi nathi not unpaid havent haven hasnt hasn didnt didn नहीं नही नाही नाहीत નથી નહીં");
const LATER = W(
  "baaki baki baqi bakaya rest remaining balance baad later pending udhaar udhar udhari credit unpaid " +
    "बाकी बाक़ी बकाया बाद नंतर उधार उधारी उधारीवर उरलेले राहिलेले બાકી બાકીના પછી ઉધાર ઉધારી",
);
const COIN = W("cash nakad naqad nagad rokda rokad rokh upi gpay phonepe phonpe paytm online cheque cheq नकद नगद कैश रोख यूपीआई ऑनलाइन चेक રોકડા રોકડ કેશ યુપીઆઈ ઓનલાઇન ચેક");
const HALF = W("aadha aadhe aadhi adha adhe half ardhe ardha आधा आधे आधी अर्धे अर्धा અડધા અડધો અડધું");
const CASH_OF = W("paise paisa paisey payment पैसे पैसा पेमेंट પૈસા પેમેન્ટ");
/** The figure is the bill itself: "1450 ka", "for 1450", "bill 1450". */
const ITS = /^(ka|ke|ki|mein|me|का|के|की|में|चा|चे|ची|चं|नો|ની|નું|ના|માં|bill|total|बिल|બિલ)$/;
const FOR = /^(for|bill|total|kul|of|at|बिल|कुल|બિલ|કુલ)$/;
const WITH = /^(mein|me|main|se|in|by|में|से|માં|થી|ने)$/;
const PAYING = W(
  "de do dena kar kara kiya kiye karna karenge karunga ho hai hain he tha the thi hua hue gaya gaye gayi hi bhi to toh abhi already pehle sab saare saara sara poora pura poore full all kuch thoda thode some " +
    "on in by ka ke ki ko usko unko him them it is was are be been we i have has had will yet now and aur bill total the a rs account bank kal hoga honge " +
    "दे दो देना कर किया किए करना हो है हैं था थे थी हुआ हुए गया गए ही भी तो अभी सब सारे पूरा पूरे कुछ थोड़े का के की को उनको उसको और बिल आहे आहेत होते झाले केले केलं अजून आत्ता सगळे पूर्ण काही थोडे त्यांना आणि " +
    "છે હતા હતું કર્યા કર્યું હજી હમણાં બધા પૂરા થોડા કંઈક એમને અને બિલ ના ની નું નો ને",
);

export type Settled = { total?: number; way?: "given" | "paid"; paid?: number; left?: number; half?: boolean };
type Figure = { v: number; start: number; end: number };

const near = (toks: string[], a: Set<string>, b: Set<string>, reach: number) => toks.some((t, i) => a.has(t) && toks.some((x, j) => j !== i && Math.abs(i - j) <= reach && b.has(x)));

/** `sums` are the figures that count money: not how many came, and not the 5 of "5 tarikh". */
export function settled(toks: string[], sums: Figure[]): Settled | undefined {
  const order = [...sums].sort((x, y) => x.start - y.start);
  const unpaid = near(toks, NOT, GAVE, 3) || toks.some((t) => t === "unpaid");
  if (order.length > 1) {
    const role = (n: Figure, k: number): "bill" | "paid" | "left" | undefined => {
      const before = toks[n.start - 1] ?? "";
      const after = toks.slice(n.end, order[k + 1]?.start ?? toks.length).slice(0, 5);
      if (ITS.test(after[0] ?? "") || FOR.test(before)) return "bill";
      const gave = after.findIndex((t) => GAVE.has(t));
      const later = after.findIndex((t) => LATER.has(t) || toCome([t]));
      if (gave >= 0 && !near(after, NOT, GAVE, 3) && (later < 0 || gave < later)) return "paid";
      if (/^(paid|gave|given)$/.test(before)) return "paid";
      if (later >= 0 || LATER.has(before)) return "left";
      // "1450 ke, 500 cash": less than the bill, so it was put down. "Cash 8400" is the box, and so is
      // "… dena hai, cash 4200", when nothing was paid.
      if ((COIN.has(before) || COIN.has(after[0] ?? "")) && order.some((x) => x.v > n.v) && !toCome(toks.slice(0, n.start)) && !toks.slice(0, n.start).some((t) => LATER.has(t))) return "paid";
      return undefined;
    };
    const roles = order.map(role);
    const of = (r: "bill" | "paid" | "left" | undefined) => order.filter((_, i) => roles[i] === r);
    const add = (xs: Figure[]) => (xs.length ? xs.reduce((a, x) => a + x.v, 0) : undefined);
    const bills = [...of("bill"), ...of(undefined)];
    const paid = add(of("paid"));
    const left = add(of("left"));
    if (bills.length > 1 || (paid === undefined && left === undefined)) return undefined;
    if (!bills.length) return paid !== undefined && left !== undefined ? { total: paid + left, paid } : undefined;
    return paid !== undefined ? { total: bills[0].v, paid } : { total: bills[0].v, left };
  }
  if (unpaid) return { way: "given" };
  const at = order[0];
  // "HUL ne 20 Surf diye 1450 ke": those were the goods. Money was given after the figure, or the word for it is there.
  const gave = toks.findIndex((t, i) => GAVE.has(t) && ((at && i >= at.end) || (/^(paid|gave|given)$/.test(t) && at && at.start - i <= 2 && i < at.start && !FOR.test(toks[at.start - 1] ?? "")) || toks.slice(Math.max(0, i - 3), i).some((x) => CASH_OF.has(x) || COIN.has(x))));
  const later = toks.findIndex((t) => LATER.has(t));
  if (toks.some((t) => HALF.has(t)) && (gave >= 0 || later >= 0)) return { half: true };
  if (toCome(toks)) return { way: "given" };
  // "Udhaar diye": given on credit.
  if (later >= 0 && toks.slice(later + 1, later + 4).some((t) => GAVE.has(t)) && LATER.has(toks[later]) && !toks.slice(0, later).some((t) => CASH_OF.has(t))) return { way: "given" };
  // "Kuch paise diye baaki udhaar": how much was given is not said, so it is asked.
  if (gave >= 0) return later >= 0 ? {} : { way: "paid" };
  if (later >= 0) return { way: "given" };
  return toks.some((t) => COIN.has(t)) ? { way: "paid" } : undefined;
}

/** A word about paying, never the name of goods: "rest later" is not a product. */
export const payWord = (t: string) => [GAVE, NOT, LATER, COIN, HALF, CASH_OF, PAYING].some((w) => w.has(t)) || MONEY.has(t) || toCome([t]) || dayWord(t);

/** "…, 5 tarikh ko dena hai", "…, 500 cash diye baaki udhaar": a piece that only says how the goods were paid for. */
export function aboutPaying(toks: string[], number: (i: number) => boolean): boolean {
  if (!toks.length || !toks.every((t, i) => number(i) || payWord(t))) return false;
  return (
    toks.some((t) => GAVE.has(t) || LATER.has(t) || HALF.has(t) || t === "unpaid") ||
    toCome(toks) ||
    // "Cash 8400" is what the box holds; "cash mein" is how it was paid.
    toks.some((t, i) => COIN.has(t) && ((!number(i + 1) && !number(i - 1)) || WITH.test(toks[i + 1] ?? "") || WITH.test(toks[i - 1] ?? "")))
  );
}

const ARRIVED = W(
  "aaya aaye aayi aya aye ayi aa aagaye aagaya mila mile mili utra utre came arrived delivered received got aale aala avya aavya " +
    "आया आए आये आई आ मिला मिले मिली उतरा उतरे आले आला आली आलं मिळाले मिळाला આવ્યા આવ્યો આવ્યું આવી મળ્યા",
);
/** "20 Surf aaye", "got 20 Surf", and from a supplier "20 Surf diye" or "de gaya". `goods` tells which words are the goods.
    In "2 Maggi ke 28 aaye" it is the money that came. */
export const arrivedGoods = (toks: string[], goods: (i: number) => boolean, supplier: boolean): boolean =>
  toks.some((t, i) => {
    let b = i - 1;
    while (b > 0 && LATER.has(toks[b])) b--;
    if (ARRIVED.has(t)) return goods(b) || (/^(got|received)$/.test(t) && goods(i + 1));
    return supplier && goods(b) && (GAVE.has(t) || (/^(de|दे|chhod|chod|छोड़|દઈ|આપી)$/.test(t) && /^(gaya|gaye|gayi|गया|गए|गये|ગયા|ગયો)$/.test(toks[i + 1] ?? "")));
  });

const BESIDE_GOODS = W("on in at with today yesterday maal mal saamaan samaan saman goods stock delivery wala wale wali se from for ne wahan yahan aur and माल सामान वाला वाले से ने कडून कडे माल કડેથી પાસેથી માલ સામાન વાળા ને અને");
/** Nothing is told but the goods, whose they are, what they came to and how that was paid. With "Raju ko 500 advance diya"
    beside them, the "diya" is not about the bill. `own` tells which words are the goods, the figures or the supplier. */
export const onlyDelivery = (toks: string[], own: (i: number) => boolean): boolean => toks.every((t, i) => own(i) || ARRIVED.has(t) || BOUGHT.has(t) || BESIDE_GOODS.has(t) || payWord(t) || SUM.has(t));

/** What was handed over at once, out of a bill of `total`: the whole of it, a part (`some`), nothing yet, or not said. */
export function paidOf(total: number, told: Settled | undefined): { paid: boolean; owed: boolean; some?: number } {
  const part = told?.paid ?? (told?.left !== undefined ? total - told.left : told?.half ? Math.round(total / 2) : undefined);
  if (part === undefined) return { paid: told?.way === "paid", owed: told?.way === "given" };
  if (part <= 0) return { paid: false, owed: true };
  return Math.abs(part - total) < 1 ? { paid: true, owed: false } : { paid: false, owed: true, some: part };
}

/** "Maal aaya", "stock came", "the agent left goods": they came now, so a payment beside them is for them. */
export const cameNow = (toks: string[]) => toks.some((t, i) => ARRIVED.has(t) || t === "left" || (/^(de|दे|chhod|chod|छोड़|દઈ|આપી)$/.test(t) && /^(gaya|gaye|gayi|गया|गए|गये|ગયા|ગયો)$/.test(toks[i + 1] ?? "")));
