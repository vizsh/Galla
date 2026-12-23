/* Questions that want one figure: how many bills, how many people came, what the goods are worth, how much lies
   outside with customers, the biggest payment, what one customer bought, when they last paid, and what so many
   of a thing come to. Every word has to be one we know; anything else is left to the rest of the reading. */
import { tokenize } from "./text.ts";

const W = (...xs: string[]) => new Set(xs.flatMap((x) => tokenize(x)));

const HOW = W("kitna kitne kitni kitnaa kiti ketla ketlu ketli ketlo how much many number count", "कितना कितने कितनी किती", "કેટલા કેટલું કેટલી કેટલો કેટલાં");
/** "Kitne bill" counts them. "Bill kitna" asks what one came to. */
const MANY = W("kitne many number count ketla", "कितने", "કેટલા કેટલાં");
const WHICHEVER = W("kiti", "किती");
const BILL = W("bill bills bil", "बिल बिलं बिले", "બિલ બિલો");
const PEOPLE = W("customer customers log grahak graahak girhaik people", "ग्राहक लोग लोक गिऱ्हाईक गिऱ्हाइक गिऱ्हाइकं", "ગ્રાહક ગ્રાહકો લોકો");
const GOODS = W("maal mal stock saamaan saman samaan goods inventory", "माल स्टॉक सामान", "માલ માલસામાન સ્ટોક સામાન");
const MADE = W(
  "bane bana bani banaye hue hua hui kate kata made cut zale zali jhale jhali banya banyu thaya thayu aaye aaya aayi came come visited aale aala avya",
  "बने बना बनी बनाए हुए हुआ हुई कटे कटा आए आया आई झाले झाली झालं आले आला आली बनले बनली",
  "બન્યા બન્યું બન્યાં થયા થયું આવ્યા આવ્યું આવ્યાં",
);
const WORTH = W("worth value keemat kimat rupaye rupay rupees rupaya ka ke ki che chi cha total kul poora pura sab saara mere mera paas dukaan dukan shop store", "क़ीमत कीमत रुपये रुपए रुपयांचा रुपयांचे का के की कुल एकूण पूरा सब मेरे पास दुकान दुकानात माझ्याकडे", "કિંમત રૂપિયા રૂપિયાનો રૂપિયાનું કુલ દુકાન દુકાનમાં મારી પાસે");
const OUTSIDE = W("bahar outside market out bazaar bazar", "बाहर बाज़ार बाजारात मार्केट लोकांकडून लोकांकडे लोगों", "બહાર બજારમાં");
const MONEY = W("paisa paise paisaa money rupaye rupees cash rakam", "पैसा पैसे रुपये रक़म रक्कम", "પૈસા રૂપિયા રકમ");
const TAKE = W("lena lene leni ghyayche yene", "लेना लेने घ्यायचे घ्यायचं येणं येणे", "લેવાના લેવાનું");
const BIG = W("bada bade badi biggest largest highest motha mothe mota motu", "बड़ा बड़ी मोठं मोठा मोठी मोठे", "મોટું મોટો મોટી");
const PAY = W("payment payments upi transaction", "पेमेंट यूपीआई यूपीआय", "પેમેન્ટ યુપીઆઈ");
const BUY = W("kharida kharidi kharide kharid kharidari kharedi kharidaari khareedi buy bought purchased spend spent shopping keli kari kiya", "ख़रीदा ख़रीदी ख़रीद ख़रीदारी खरीदा खरीदी खरेदी केली केलं", "ખરીદી ખરીદ્યું ખરીદ્યા કરી કર્યું");
export const TOOK = W("liya liye li le gaya gaye ghetla ghetle ghetli lidho lidhu lidha took take taken", "लिया लिये ली ले गया गए घेतला घेतलं घेतले घेतली", "લીધો લીધું લીધા લીધી");
const WHEN = W("kab when kadhi kyare", "कब कधी", "ક્યારે");
const PAID = W("diya diye di dia paid pay gave payment dile dila aapya apya", "दिया दिए दिये दी दिले दिला दिली", "આપ્યા આપ્યું આપ્યો");
const LAST = W("last lastly aakhri akhri aakhiri pichhli baar time shevatche shevti chhelle", "आख़िरी आखिरी पिछली बार शेवटचे शेवटी शेवटचं वेळी", "છેલ્લે છેલ્લી વાર");
const COMES = W("ka ke ki che chi cha for cost costs price rate hoga hogi honge hua hue hui hotil hoil thay thase thaya", "का के की चे ची चा होगा होगी होंगे हुआ हुए हुई होतील होईल झाले झाली", "ના ની નું નો થાય થશે થયા");
const FILL = W(
  "hai hain h tha the thi pada pade padi para mein me main pe par ne se ko to ka ke ki che chi cha is are was were what which the a an of in my i we do does did have has there will would be it its on from by all me kaun kaunsa konsa sa si sabse sab total kul ab tak bhi na mere mera mujhe mujhko hamare humare paas dukaan dukan shop store please bata batao bataiye tell uska",
  "है हैं था थे थी पड़ा पड़े पड़ी में पर ने से को का के की कौन सा सी सबसे कुल अब तक भी मेरे मेरा मुझे हमारे पास दुकान आहे आहेत होता होते होतं चा चे ची सगळ्यात सर्वात कोणतं कोणता कोणते एकूण माझ्याकडे नी यांनी बताओ बताइए",
  "છે હતું હતો હતા હતી માં પર એ થી ને નો ની નું ના સૌથી કયું કયો કઈ કુલ મારી પાસે દુકાન પડ્યા પડ્યો",
);

export type Tally = "bills" | "people" | "worth" | "outside" | "top" | "bought" | "last";

/** `toks` without the date and without the customer's name. `who`: a customer was named. */
export function askedTally(toks: string[], who: boolean, dated: boolean): Tally | undefined {
  const has = (set: Set<string>) => toks.some((t) => set.has(t));
  const all = (...sets: Set<string>[]) => toks.every((t) => FILL.has(t) || HOW.has(t) || sets.some((x) => x.has(t)));
  if (who) {
    if (has(WHEN) && has(PAID) && all(WHEN, PAID, LAST, MONEY)) return "last";
    if (has(HOW) && (has(BUY) || (has(GOODS) && has(TOOK))) && all(BUY, GOODS, TOOK, MONEY)) return "bought";
    return undefined;
  }
  const counted = (set: Set<string>) => has(set) && (has(MANY) || toks.some((t, i) => WHICHEVER.has(t) && set.has(toks[i + 1] ?? ""))) && (dated || has(MADE)) && all(set, MADE);
  if (counted(BILL)) return "bills";
  if (counted(PEOPLE)) return "people";
  if (has(BIG) && has(PAY) && all(BIG, PAY, MADE)) return "top";
  if (has(OUTSIDE) && has(HOW) && (has(MONEY) || has(TAKE)) && all(OUTSIDE, MONEY, TAKE)) return "outside";
  if (has(GOODS) && !has(MADE) && (has(HOW) || toks.some((t) => /^(worth|value|keemat|kimat|कीमत|क़ीमत|કિંમત)$/.test(t))) && has(WORTH) && all(GOODS, WORTH)) return "worth";
  return undefined;
}

/** "10 Maggi ka kitna hoga": what so many come to. `rest`: the words without the goods and the figure. */
export const asksTotal = (rest: string[]): boolean => rest.some((t) => HOW.has(t) || /^(cost|price|rate)$/.test(t)) && rest.every((t) => HOW.has(t) || COMES.has(t) || FILL.has(t));
