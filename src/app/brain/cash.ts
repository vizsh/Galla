/* "500 mile", "500 cash mila", "500 de diye": money came, or went, and that is all that was said.
   What came in is never taken for an expense: Galla asks who gave it, or whether it was a sale. */
import { MONEY } from "./lexicon.ts";
import { tokenize } from "./text.ts";

const W = (...xs: string[]) => new Set(xs.flatMap((x) => tokenize(x)));

const CAME = W(
  "mile mila mili mil aaye aaya aayi aye aya ayi aa aagaye aagaya received receive got get came jama credited vasool",
  "मिले मिला मिली मिल आए आये आया आयी आ जमा वसूल मिळाले मिळाला मिळालं मिळाली आले आला आलं आली आल्या",
  "મળ્યા મળ્યો મળ્યું મળી આવ્યા આવ્યો આવ્યું આવી જમા milale milala aale aala malya avya aavya",
);
export const HANDED_OVER = W(
  "diya diye de di gaya gaye gayi gave given paid dile dila gele aapya apya didha",
  "दिए दिये दिया दे दी गए गये गया दिले दिला दिली दिलं दिल्या गेले गेला गेली",
  "આપ્યા આપ્યું આપ્યો આપી દીધા દીધું ગયા",
);
/** "Wapas mile" came in; "wapas diye" could be either way. */
const BACK = W("wapas vapas returned back parat pacha", "वापस परत", "પાછા પાછું પાછો પાછી");
const BESIDE = W(
  "kiye kiya kar kara karaye karwaye kelya karya cash nakad naqad upi gpay phonepe phonpe paytm online bank account me mein se hai hain he the tha thi hue hua huye ho chuke aaj abhi just now today paise paisa in by via through i we have has been was bhi ji haan zale zala thaya",
  "कैश नकद यूपीआई यूपीआय ऑनलाइन बैंक में से हैं है थे था हुए हुआ हो आज अभी पैसे पैसा भी रोख आत्ता झाले झाला आहेत आहे",
  "રોકડા રોકડ કેશ યુપીઆઈ ઓનલાઇન બેંક માં થી થયા થયું ગયો છે આજે હમણાં પૈસા પણ",
  "किए किये किया कर करवाए केले केलं कर्या કર્યા કર્યું",
);

const ASKED = /^(kya|kyaa|kay|क्या|काय|का|શું)$/;

export function bareMoney(toks: string[], number: (i: number) => boolean, english: boolean): "came" | "went" | undefined {
  // "He paid 300" is about somebody; "500 mile he" is only a spelling of "hai".
  if (english && toks.includes("he")) return undefined;
  let way: "came" | "went" | undefined;
  let back = false;
  for (const [i, t] of toks.entries()) {
    if (number(i) || MONEY.has(t)) continue;
    if (CAME.has(t)) way = "came";
    else if (HANDED_OVER.has(t)) way ??= "went";
    else if (BACK.has(t)) back = true;
    else if (!BESIDE.has(t) && !ASKED.test(t)) return undefined;
  }
  return back ? (way === "went" ? undefined : "came") : way;
}

const SALE = /^(sales?|bikri|bikree|vikri|vechan|बिक्री|सेल|विक्री|વેચાણ|વકરો)$/;
const TRADE = /^(dhandh?a|dhande|business|galla|galle|collection|takings|turnover|kamai|kamaai|धंधा|धंदा|गल्ला|कमाई|कलेक्शन|ધંધો|ગલ્લો|કમાણી)$/;
const WRITE = /^(likh\S*|write|note|add|enter|record|jod\S*|daal\S*|dal|lihi\S*|lakh\S*|hui|hua|huyi|zali|zala|thayu|thayo|was|is|made|लिख\S*|जोड\S*|डाल\S*|लिहा\S*|नोंद\S*|हुई|हुआ|झाली|झाला|झालं|લખ\S*|ઉમેર\S*|નોંધ\S*|થયું|થયો|થઈ)$/;
/** The whole day, not one sale: "aaj ki total sale 8400". */
const WHOLE = /^(aaj|today\S*|total|kul|poora|poori|pura|puri|kal|yesterday\S*|आज\S*|कुल|पूरी|पूरा|काल\S*|कल|एकूण|આજ\S*|કુલ|ગઈકાલ\S*|ગઈ|કાલ\S*)$/;
/** "Galle mein 9200" is what the box holds, not what the day took. */
const INSIDE = /^(mein|me|main|madhe|ma|में|मध्ये|માં)$/;
const LIGHT = W(
  "ki ka ke ko mein me hai hain he tha thi the a an of for in all only bas sirf do dena din day dinbhar bhar cash rahi raha",
  "की का के को में है हैं था थी थे दो देना दिन भर रही रहा ची चा चे ला होती होता आहे आहेत",
  "નું ના ની નો ને માં છે હતું હતો હતી દો દિવસ દિવસનું",
);

/** "Aaj ki sale 8400": what the day took. "500 ki sale likho": one sale more. */
export function saleTold(toks: string[], number: (i: number) => boolean, dated: boolean): "day" | "one" | undefined {
  let sale = false;
  let trade = false;
  let write = false;
  let whole = dated;
  for (const [i, t] of toks.entries()) {
    if (number(i) || MONEY.has(t)) continue;
    if (SALE.test(t)) sale = true;
    else if (/^(गल्ल्यात|ગલ્લામાં)$/.test(t) || (TRADE.test(t) && INSIDE.test(toks[i + 1] ?? ""))) return undefined;
    else if (TRADE.test(t)) trade = true;
    else if (WHOLE.test(t)) whole = true;
    else if (WRITE.test(t)) write = true;
    else if (!LIGHT.has(t) && !BESIDE.has(t)) return undefined;
  }
  if (whole) return sale || trade ? "day" : undefined;
  return sale && write ? "one" : undefined;
}

/** Owed from before: "baaki hai", "purana hisaab". */
const STILL = W(
  "baaki baki bakaya bakaaya due dues pending owes owe owed owing purana purane puraana puraane hisaab hisab",
  "बाकी बकाया पुराना पुराने हिसाब जुना जुने जुनी हिशोब",
  "બાકી જૂનું જૂના જૂનો હિસાબ",
);
const OWED = W("udhaar udhar udhari lena lene leni lenge", "उधार उधारी लेना लेने लेनी लेंगे घ्यायचे घ्यायचं येणे येणं", "ઉધાર લેવાના લેવાનું");
const SMALL = W(
  "ka ke ki ko se pe par me mein ne hai hain he h tha the thi abhi aaj tak total kul toh to bhi khata khate paise paisa has have had is was are were still from of gaye gaya gayi amount mere mera hamare",
  "का के की को से पर में ने है हैं था थे थी अभी आज तक कुल तो भी खाता खाते गए गया गई मेरे ची चा चे च्या कडे कडून कडचे आहे आहेत होते होता गेले गेला आज",
  "ના નો ની નું ને પર પાસે પાસેથી માં છે હતા હતું હજી આજે કુલ પણ ખાતે ખાતામાં ગયા ગયું ગયો",
);

/** Money that comes from no customer: "commission ke 500 aaye". */
export const NO_PERSON = W("commission comission cashback refund interest byaaj byaj byaz scheme incentive loan cheque cheq parcel subsidy deposit कमीशन कैशबैक ब्याज लोन व्याज કમિશન કેશબેક વ્યાજ લોન");
/** Money that comes from a company or a scheme, whatever stands before it: "recharge ka commission". */
export const INCOME = W("commission comission commision cashback refund interest byaaj byaj byaz scheme incentive subsidy कमीशन कमिशन कैशबैक ब्याज व्याज કમિશન કેશબેક વ્યાજ");
export const CAME_IN = W("mila mile mili milla aaya aaye aayi aya aye jama received got came मिला मिले मिली आया आए आये आई मिळाले मिळाला मिळालं आले आला आलं આવ્યા આવ્યું આવ્યો મળ્યા મળ્યું મળ્યો");

/** "Rahul ke 200 baaki hain", "Rahul ke 200 aa gaye": only whose money it is, and which way it goes.
    `words` is the sentence without the name and the figure. */
export function whoseMoney(words: string[]): "still" | "owed" | "came" | undefined {
  let still = false;
  let owed = false;
  let came = false;
  let put = false;
  for (const t of words) {
    if (MONEY.has(t)) continue;
    if (STILL.has(t)) still = true;
    else if (OWED.has(t)) owed = true;
    else if (CAME.has(t)) came = true;
    else if (WRITE.test(t) && !/^(was|is|hua|hui)$/.test(t)) put = true;
    else if (!SMALL.has(t) && !BESIDE.has(t) && !ASKED.test(t)) return undefined;
  }
  // "85 pending, write it" is something to write, not something to look up.
  return came ? "came" : still && !put ? "still" : still || owed ? "owed" : undefined;
}

const HOW = W("kitna kitne kitni kitnaa how much many", "कितना कितने कितनी किती", "કેટલા કેટલું કેટલી કેટલો ketla ketlu kiti");
const COIN = W("cash nakad naqad nagad rokda rokad rokh rokde rokad", "कैश नकद नगद रोख रोकड", "રોકડા રોકડ કેશ");
const ONLINE = W("upi gpay phonepe phonpe paytm online", "यूपीआई यूपीआय ऑनलाइन", "યુપીઆઈ ઓનલાઇન");
const LENT = W("udhaar udhar udhari credit", "उधार उधारी", "ઉધાર ઉધારી");
const ASIDE = W("maine hamne humne i we you did do does get give take box counter there till until milakar milake mila jodkar jod together and aur plus out ne ki", "मैंने हमने मिलाकर मिलाके और मी आम्ही आणि मिळून", "મેં અમે અને મળીને");
const BOXED = /^(box|galle|galla|gale|counter|गल्ले|गल्ला|गल्ल्यात|ગલ્લામાં|ગલ્લા|ગલ્લે)$/;

/** Which part of the money is asked about: "aaj cash kitna aaya", "aaj kitna udhaar diya". Not the whole sale, and not all that is owed. */
export function askedPart(toks: string[], dated: boolean): { part: "cash" | "lent" | "back" | "all"; box: boolean } | undefined {
  let how = false;
  let cash = false;
  let lent = false;
  let back = false;
  let box = false;
  for (const t of toks) {
    if (COIN.has(t)) cash = true;
    else if (ONLINE.has(t)) return undefined;
    else if (LENT.has(t)) lent = true;
    else if (HOW.has(t)) how = true;
    else if (BOXED.test(t)) box = true;
    else if (BACK.has(t) || (CAME.has(t) && !/^mila$/.test(t))) back = true;
    else if (!(HANDED_OVER.has(t) || SALE.test(t) || TRADE.test(t) || WHOLE.test(t) || SMALL.has(t) || BESIDE.has(t) || ASIDE.has(t) || LIGHT.has(t) || MONEY.has(t))) return undefined;
  }
  if (!how) return undefined;
  if (cash && lent) return { part: "all", box: false };
  if (cash) return { part: "cash", box };
  // Without a day, "kitna udhaar" is all of it.
  return lent && dated ? { part: back ? "back" : "lent", box: false } : undefined;
}

const REST = W("baaki baki baqi bakaya bacha bache bachi rest remaining balance", "बाकी बाक़ी बचा बचे बची बकाया उरलेले उरलेली उरले राहिलेले", "બાકી બાકીના વધેલા");
const PUT_DOWN = /^(likh|lihi|lakh|put|add|write|लिख|लिहि|लिहा|લખ)/;
const ITS = /^(ka|ke|ki|का|के|की|चा|चे|ची|चं|નો|ની|નું|ના|bill|total|rs|rupaye)$/;
const BILLED = /^(bill|total|kul|for|of|बिल|कुल|બિલ|કુલ)$/;
type Sum = { v: number; start: number; end: number };

/** "500 ka saamaan liya, 200 diye, baaki udhaar": what it all came to, and what was paid at once. The rest goes in
    the khata. `sums`: the figures that count money. Without a total, the goods named give it. */
export function partPaid(toks: string[], sums: Sum[], khata: RegExp, goods: boolean): { total?: number; paid: number } | undefined {
  const credit = toks.findIndex((t) => khata.test(t));
  const rest = toks.findIndex((t) => REST.has(t));
  // "Paid 200, rest on udhaar": the 200 beside "rest" is what was paid.
  const beside = (i: number) => (i < 0 ? undefined : sums.find((n) => (n.start === i + 1 || n.end === i) && !/^(paid|gave|given)$/.test(toks[n.start - 1] ?? "") && !HANDED_OVER.has(toks[n.end] ?? "")));
  const whole = (n: Sum) => ITS.test(toks[n.end] ?? "") || BILLED.test(toks[n.start - 1] ?? "");
  const order = [...sums].sort((a, b) => b.v - a.v);
  if (sums.length === 3) {
    const [big, x, y] = order;
    const owed = beside(credit) ?? beside(rest);
    if (!owed || owed === big || Math.abs(x.v + y.v - big.v) > 0.01) return undefined;
    return { total: big.v, paid: big.v - owed.v };
  }
  if (rest < 0 || !(credit >= 0 || toks.some((t) => PUT_DOWN.test(t)))) return undefined;
  const paid = toks.some((t) => HANDED_OVER.has(t) || CAME.has(t) || COIN.has(t) || ONLINE.has(t));
  if (sums.length === 2) {
    const [big, small] = order;
    if (big.v <= small.v || !(whole(big) || (big.start < small.start && !whole(small) && !HANDED_OVER.has(toks[big.end] ?? "")))) return undefined;
    // "500 ka saamaan, 300 baaki udhaar" tells the rest itself.
    if (beside(rest) === small || beside(credit) === small) return whole(big) ? { total: big.v, paid: big.v - small.v } : undefined;
    return paid && beside(rest) !== big ? { total: big.v, paid: small.v } : undefined;
  }
  return sums.length === 1 && goods && paid && !beside(rest) && !beside(credit) ? { paid: sums[0].v } : undefined;
}
