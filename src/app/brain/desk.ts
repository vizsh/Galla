/* What an owner carries in the head besides sales and stock: things to remember, money owed to suppliers,
   broken and expiring goods, the helper, money taken home, and quick sums. Each has its own words, so the
   rules here are strict: when nothing fits plainly, the rest of the engine decides. */
import type { LossWhy, Note, ShopData } from "../data/types.ts";
import { later, noteFrom, type Later } from "./later.ts";
import { BACKREF, HONORIFICS, MONEY } from "./lexicon.ts";
import type { Context, Entities, IntentId, ItemRef, NumberRef } from "./nlu.ts";
import { ON_CREDIT, unjoin } from "./people.ts";
import { HOW_OR_WHEN, kindOf, PAID_OUT, STILL_TO_PAY, type About } from "./spending.ts";
import { sumOf, type Sum } from "./sums.ts";
import { normalize, phon, tokenize } from "./text.ts";
import type { LangCode } from "../data/types.ts";

export type Seen = {
  text: string;
  toks: string[];
  lang: LangCode;
  question: boolean;
  items: ItemRef[];
  numbers: NumberRef[];
  /** A known customer, and whether the sentence gives to them or takes from them. */
  cust?: { id: string; start: number; end: number };
  mark?: Entities["caseMark"];
  supplier?: { id: string; start: number; end: number };
  /** A person the shop doesn't know yet. */
  stranger: () => { name: string; mark?: Entities["caseMark"]; start: number } | undefined;
  /** The words of a name that only sounds like a known one. */
  maybe?: string;
  person: boolean;
  cashBack: boolean;
  /** Cues outside the names of goods and people. */
  says: (cues: string[]) => boolean;
  /** The same, for the words from one place up to another. */
  near: (from: number, to: number, cues: string[]) => boolean;
  s: ShopData;
  ctx: Context;
};

/** Who is to be paid: a supplier the shop has, one of several, or a new one. */
export type Payee = { id?: string; options?: string[]; name?: string };
export type Desk = Partial<Pick<Entities, "note" | "noteId" | "payee" | "due" | "why" | "sum" | "staff" | "pay" | "leave" | "home" | "back" | "money" | "top" | "wayUnsure" | "spentOn" | "about" | "expires" | "customer" | "newName" | "everyone" | "expected" | "cashGoods">>;

export const DESK_INTENTS = new Set<IntentId>([
  "note.add", "note.list", "note.done", "owe.add", "owe.pay", "owe.list", "sum", "profit", "loss.add", "loss.list", "expiry.add", "expiry.list",
  "staff.add", "staff.leave", "staff.list", "home.take", "shop.health", "shop.stuck", "shop.quiet", "shop.rivals",
]);

const said = new Map<string, string[]>();
/** A list of cues, made once however often it is asked for. */
const P = (...xs: string[]) => {
  const key = xs.length > 1 ? xs.join("|") : xs[0];
  let l = said.get(key);
  if (!l) said.set(key, (l = key.split("|")));
  return l;
};
const W = (s: string) => new Set(s.split("|").map((w) => normalize(w)));

/* ───────── words ───────── */

const NOTE_ASK = P(
  "kya kya karna tha|kya karna tha|kya kaam tha|kya kya kaam tha|kya kaam karna tha|supposed to do|kya yaad rakhna|kya yaad dilana|kya kya yaad|kya yaad rakhne|yaad rakhne wali|yaad rakhna tha|yaad dilana tha|mere reminder*|reminder dikha*|reminders dikha*|aaj ke reminder*|my reminders|show reminders|what did i ask you to remember|what should i remember|what do i have to remember|what do i need to remember|what am i forgetting|am i forgetting|did i forget|anything to remember|kuch bhool raha|kuch bhul raha|kuch bhool to|kuch bhul to|kya bhool raha|kya bhul raha|what have i noted|show my notes|mere note*|notes dikha*",
  "क्या क्या करना था|क्या करना था|क्या काम था|क्या काम करना था|क्या याद रखना|क्या याद दिलाना|याद रखना था|याद दिलाना था|मेरे रिमाइंडर|रिमाइंडर दिखा*|कुछ भूल रहा|कुछ भूल तो|क्या भूल रहा|नोट्स दिखा*",
  "काय करायचं होतं|काय करायचे होते|काय काम होतं|काय लक्षात ठेव*|काय आठवण|काय विसरतोय|काय विसरतेय|काही विसरतोय|काही विसरलो|माझे रिमाइंडर|kay lakshat|kay visarto*|kahi visarlo",
  "શું કરવાનું હતું|શું કામ હતું|શું યાદ રાખવાનું|શું યાદ કરાવવાનું|શું યાદ રાખ*|કંઈ ભૂલી તો|શું ભૂલી|મારા રિમાઇન્ડર|shu yaad",
);
const NOTE_KEPT = P("kaunse order rakhne|kiske order rakhne|kis ke liye kya rakhna|kiske liye kya rakhna|kal kiske order|kya alag rakhna|special order*|orders to keep|what do i have to keep|किसके लिए क्या रखना|कौनसे ऑर्डर रखने|कोणासाठी काय ठेव*|કોના માટે શું રાખ*");
const PAYS_LATER = P(
  "denge|dega|degi|dengi|dede ga|de denge|de dega|de degi|chukayenge|chuka denge|chukayega|chukaega|lautayenge|lauta denge|will pay|will give|will return|will clear|will settle|going to pay|promised|promise|promises|paying on|pays on|vaada|wada|waada",
  "देंगे|देगा|देगी|दे देंगे|चुकाएंगे|चुकाएगा|चुका देंगे|लौटाएंगे|लौटा देंगे|वादा",
  "देणार|देतील|देईल|देईन|फेडतील|फेडणार|denar|detil|deil|deel",
  "આપશે|આપી દેશે|ચૂકવશે|ચૂકવી દેશે|aapshe|apshe|chukavshe",
);
const PAYING_WORDS = P("paise|paisa|udhaar|udhar|baaki|baki|hisaab|hisab|payment|money|amount|khata|balance|rupaye|पैसे|पैसा|उधार|बाकी|हिसाब|रुपये|पेमेंट|हिशोब|પૈસા|ઉધાર|બાકી|રૂપિયા|હિસાબ|paisa");
const KEEP = P(
  "rakh*|alag|nikaal*|nikal ke|nikal kar|pack kar*|taiyar|taiyyar|tayyar|bhejna|bhejne|bhejni|pahunchana|pahuncha*|chahiye|chaiye|keep|set aside|put aside|ready|deliver|wants|needs|home delivery",
  "रख*|अलग|निकाल*|पैक|तैयार|भेजना|भेजने|भेजनी|पहुंचा*|चाहिए|चाहिये",
  "ठेव*|काढून ठेव*|पाठवायच*|पाठव*|हवे*|हवं*|हवी*|तयार|thev*|have aahe*|pathvaych*",
  "રાખ*|કાઢી|મોકલવ*|જોઈએ|જોઈશે|તૈયાર|joiye|joishe",
);
const KEEP_FOR = P("ke liye rakh*|ke liye alag|ke liye nikal*|ke liye pack|keep for|set aside for|keep aside|के लिए रख*|के लिए अलग|के लिए निकाल*|साठी ठेव*|साठी काढ*|માટે રાખ*|માટે કાઢ*|mate rakh*|sathi thev*");
/** "Kal ke liye 2 kilo paneer", "for Monday": goods wanted on a day to come, not goods taken today. */
const forThatDay = (x: Seen, when: Later | undefined) =>
  !!when?.on &&
  when.on > x.s.today &&
  when.spans.some(([a, b]) => x.toks[a - 1] === "for" || /(^| )((ke|के) (liye|lie|लिए|लिये)|sathi|साठी|mate|maate|માટે)( |$)/.test(x.toks.slice(a, b + 2).join(" ")) || /(साठी|sathi)$/.test(x.toks[a] ?? ""));
const OBLIGE = P(
  "karna hai|karni hai|karne hai|karne hain|karana hai|karwana hai|karwani hai|jana hai|jaana hai|bharna hai|bharne hai|bharne hain|bharni hai|milna hai|lana hai|laana hai|bulana hai|bulaana hai|bhejna hai|bhejni hai|dena hai|dene hai|dene hain|deni hai|lena hai|lene hai|lene hain|rakhna hai|rakhni hai|dikhana hai|banwana hai|nikalna hai|dhona hai|need to|have to|has to|must|got to|gotta|should",
  "करना है|करनी है|करने हैं|कराना है|करवाना है|जाना है|भरना है|भरने हैं|भरनी है|मिलना है|लाना है|बुलाना है|भेजना है|भेजनी है|देना है|देने हैं|देनी है|लेना है|लेने हैं|रखना है|रखनी है|दिखाना है|बनवाना है",
  "करायचं|करायचे|करायची|करायचा|जायचं|जायचे|भरायचं|भरायचे|भरायची|भेटायचं|आणायचं|आणायचे|बोलवायचं|पाठवायचं|द्यायचं|द्यायचे|द्यायची|घ्यायचं|घ्यायचे|ठेवायचं|ठेवायचे|करायचंय|जायचंय|भरायचंय|द्यायचंय|karaych*|jaych*|bharaych*|dyaych*|aanaych*",
  "કરવાનું|કરવાનો|કરવાની|કરવાના|જવાનું|ભરવાનું|ભરવાના|ભરવાની|મળવાનું|લાવવાનું|બોલાવવાનું|મોકલવાનું|આપવાનું|આપવાના|લેવાનું|લેવાના|રાખવાનું|રાખવાના|karvanu|karvano|javanu|bharvanu|aapvanu|apvanu|levanu",
);
const FINISHED = P(
  "ho gaya|ho gayi|ho gaye|ho gya|kar diya|kar di|kar diye|kar liya|kar li|de diya|de diye|bhar diya|bhar di|done|finished|completed|called|sorted|nipat gaya|nipta diya|rakh diya|bhej diya|ho chuka|ho chuki|ho chuke|kar chuka|kar chuki|de chuka|bhar chuka|already",
  "हो गया|हो गई|हो गए|कर दिया|कर दी|कर लिया|दे दिया|दे दिए|भर दिया|निपटा दिया|रख दिया|भेज दिया|हो चुका|हो चुकी|कर चुका|कर चुकी|भर चुका|दे चुका",
  "झालं|झाले|झाली|झाला|केलं|केला|केली|दिलं|दिले|भरलं|भरले|ठेवलं|पाठवलं|zala|zale|kela|kele|bharla|bharle",
  "થઈ ગયું|થઈ ગયો|થઈ ગઈ|કરી દીધું|કરી લીધું|આપી દીધા|આપી દીધું|ભરી દીધું|રાખી દીધું|thai gayu|kari didhu|bhari didhu|aapi didhu",
);

/** The same, said less plainly: enough when the rest of the sentence points the same way. */
const SEEN_TO = P(
  "paid|bhara|bhari|bhare|bhar aaya|bhar aayi|bhar aaye|kar aaya|kar aayi|de aaya|de aayi|chuka|chuki|chuke|taken care|over with|off the list|nipat*|nipta*|bharun aalo",
  "भरा|भरी|भर आया|भर आई|कर आया|दे आया|चुका|चुकी|निपट*|भरून आलो|भरून आले|करून आलो|संपलं",
  "ભર્યું|ભરી આવ્યો|કરી આવ્યો|આપી આવ્યો|પતી ગયું|પતાવ્યું|bharyu|pati gayu",
);

const BROKEN = P(
  "broke|broken|cracked|crack|smashed|leaked|leaking|spilled|spilt|dropped|toot*|tut gay*|tuta|tute|phoot*|phut gay*|phute|foot gay*|gir ke|gir gay*|gira diya|leak ho*|futla|futli|futle|tutla|tutli",
  "टूट*|फूट*|फुट*|तुट*|फोड*|गिर गया|गिर गए|गिर गई|लीक|सांडल*|पडल* फुट*|તૂટ*|ફૂટ*|ઢોળા*|પડી ગ*|futi gay*|tuti gay*|futya",
);
const SPOILT = P(
  "spoilt|spoiled|spoil|rotten|rotted|gone bad|went bad|stale|sour|waste|wasted|damaged|damage|thrown away|threw away|kharab|kharaab|sad gay*|sad gya|sada hua|sade hue|gal gay*|basi ho*|baasi|phat gay*|fat gay*|bekar ho*|bekaar|phenk*|fenk*|fek diy*|chuhe|chuha|chuhon|mice|rats|keede|kida lag*|fungus|bagdi gay*|sadi gay*",
  "खराब|सड़*|सड*|गल गया|गल गए|बासी|फट गया|फट गई|फट गए|बेकार|फेंक*|नासल*|फेकल*|फेकून|फेकले|चूहे|चूहों|उंदीर|उंदरां*|कीड़े|बिघड*|वाया गेल*",
  "ખરાબ|બગડ*|સડ*|ફેંકી|ફાટી ગ*|ઉંદર*|વાસી",
);
const EXPIRED = P(
  "expired|expire ho gay*|expire ho chuk*|expiry ho gay*|expiry nikal*|date nikal gay*|date nikal chuk*|date khatam|out of date|past its date|past expiry|date over|expire zal*|expire thai*|mudat samp*",
  "एक्सपायर हो ग*|एक्सपायर्ड|डेट निकल*|डेट खत्म|एक्सपायर झाल*|मुदत संपल*|तारीख संपल*|એક્સપાયર થઈ*|એક્સપાયર થઇ*|તારીખ નીકળી|મુદત પૂરી",
);
const STOLEN = P("chori|churaya|chura|stolen|stole|theft|shoplift*|चोरी|चुरा*|ચોરી|chorila");
const EXPIRY = P("expire|expires|expiring|expiry|expairy|expaire|best before|use by|exp date|date nikalne|date nikal rahi|date aa rahi|date paas|date najdeek|date nazdeek|डेट निकलने|डेट निकल रही|डेट पास|तारीख निकलने|तारीख संपत|मुदत संपत|તારીખ નીકળવા*|તારીખ નજીક|તારીખ પૂરી થવા*|મુદત પૂરી થવા*|एक्सपायर|एक्सपायरी|एक्स्पायरी|एक्स्पायर|मुदत|डेट निकलने|એક્સપાયર|એક્સપાયરી|મુદત");
const SOON = P("hone wala|hone wale|hone wali|hone ko|hoga|hogi|honge|paas|soon|near|nazdeek|list|dikha*|batao|check|kaunsa|kaunse|kis|kya|which|what|any|होने वाला|होने वाले|होने वाली|होगा|होगी|पास|दिखा*|बताओ|कौनसा|कौन से|क्या|होणार|जवळ|कोणत*|काय|થવાનું|થવાની|થશે|નજીક|શું|કયું|કઈ|બતાવો");
const LOST = P("did i lose|did we lose|have i lost|have we lost|stock lost|nuksan|nuksaan|nukshan|loss|losses|wastage|waste|नुकसान|लॉस|નુકસાન|નુકશાન|kharab hua|kharab hue|toota|toote|खराब हुआ|खराब हुए|टूटा|टूटे|खराब झाल*|ખરાબ થ*");
const LOSING = P("loss ho raha|loss chal raha|loss mein|loss me|nuksan ho raha|nuksan mein|nuksan me|making a loss|losing money|in loss|नुकसान हो रहा|नुकसान में|घाटा|घाटे|तोटा|तोट्यात|નુકસાનમાં|ખોટ|ghata ho*|ghate me*|tota");
const GIVE_BACK = P(
  "lautana|lautani|lautane|lauta du|lauta dun|wapas karna hai|wapas karne|wapas karni|wapas dena hai|wapas karne wala|return karna|return karne|return karni|return list|returns|to return|give back|send back|replace*|badalwana|badalna hai|badli karna|wapas kya|kya wapas",
  "लौटाना|लौटानी|लौटाने|वापस करना है|वापस करने|वापस देना है|रिटर्न कर*|रिटर्न लिस्ट|बदलवाना|क्या वापस|परत करायच*|परत द्यायच*|परत देण्या*|काय परत|પાછું આપવાનું|પાછો આપવાનો|પાછા આપવાના|પરત કરવાનું|પરત કરવાનો|શું પાછું",
);

const isHelper = (t: string) => HELPER.has(t) || /^(मदतनि|मदतनी|हेल्पर|હેલ્પર|helper|madatnis)/.test(t);
const HELPER = W("helper|helpers|staff|ladka|ladke|ladki|naukar|naukri|karigar|worker|workers|boy|employee|हेल्पर|स्टाफ|लड़का|लड़के|लड़की|नौकर|कारीगर|मुलगा|मुलाला|मुलाने|मुलाचा|कामगार|कामगाराला|नोकर|નોકર|હેલ્પર|સ્ટાફ|છોકરો|છોકરાને|છોકરાએ|કારીગર");
const ADVANCE = P("advance|adwance|edvance|peshgi|uchal|upad|aagau|agau|आगाऊ|आगावू|एडवांस|अॅडव्हान्स|ॲडव्हान्स|पेशगी|उचल|એડવાન્સ|ઉપાડ");
const SALARY = P("salary|pagaar|pagar|paghar|tankhwah|tankha|tankhwa|tankhah|wages|majdoori|mazdoori|तनख्वाह|सैलरी|पगार|मजदूरी|પગાર|મજૂરી");
const AWAY = P(
  "nahi aaya|nahi aayi|nahi aayega|nahi aayegi|nahi aa raha|nahi aa rahi|nahin aaya|chutti|chhutti|chhuti|chutti par|leave|on leave|absent|didnt come|did not come|not coming|wont come|off today|day off|nagha|gair hazir",
  "नहीं आया|नहीं आई|नहीं आएगा|नहीं आएगी|नहीं आ रहा|छुट्टी|नागा|आला नाही|आली नाही|येणार नाही|सुट्टी|रजा|गैरहजर|aala nahi|yenar nahi|sutti|raja var",
  "આવ્યો નથી|આવી નથી|નથી આવ્યો|નથી આવી|નહીં આવે|નહિ આવે|રજા|aavyo nathi|nathi aavyo|raja par",
);
const HOW_MUCH = P("kitna|kitni|kitne|hisaab|hisab|account|how much|how many|total|record|कितना|कितनी|कितने|हिसाब|किती|हिशोब|एकूण|કેટલું|કેટલા|કેટલી|કેટલો|હિસાબ|kiti|ketla|ketlu");

const HOME = P(
  "ghar ke liye|ghar kharch*|ghar ka kharch*|ghar kharcha|ghar ke kharch*|ghar le gay*|ghar le gya|ghar le ja*|ghar bheje|ghar bheja|ghar pe diye|ghar pe diya|ghar mein diye|ghar me diye|biwi ko|wife ko|bachchon ke liye|apne liye|khud ke liye|for home|for my home|for the house|for family|for my family|took home|taken home|did i take home|did we take home|i take home|take for home|home expense*|household expense*|personal|for myself|for my wife|gharkharch*",
  "घर के लिए|घर खर्च*|घर का खर्च*|घर ले*|घर भेजे|घर पे दिए|घर में दिए|बीवी को|पत्नी को|अपने लिए|बच्चों के लिए|घरासाठी|घरखर्च*|घरी नेले|घरी दिले|घरच्या खर्च*|बायकोला|स्वतःसाठी|gharasathi|ghari nele|ghari dile",
  "ઘર માટે|ઘર ખર્ચ*|ઘરખર્ચ*|ઘરે લઈ*|ઘરે આપ્યા|પોતાના માટે|પત્નીને|ghar mate|ghare lai|ghare aapya",
);

/** Money that comes in and is never seen again. */
const VANISHED = P(
  "where does|where did|where has|where is all|where is my|where is the|where all|kahan jaata|kahan jata|kahan jaate|kahan jate|kahan ja raha|kahan ja rahe|kahan gaya|kahan gaye|kahan chala|kidhar jata|kidhar jaata|kidhar gaya|dikhta nahi|dikhte nahi|nahi dikhta|nahi dikhte|nahi bachta|bachta nahi|nahi bachte|nahi tikta|tikta nahi|tikte nahi|nahi rehta|rehta nahi|nahi rehte|rehte nahi|haath mein nahi|hath mein nahi|haath me nahi|never have money|never have cash|always short",
  "कहां जाता|कहाँ जाता|कहां जाते|कहाँ जाते|कहां जा रहा|कहाँ जा रहा|कहां गया|कहाँ गया|कहां गए|कहाँ गए|दिखता नहीं|दिखते नहीं|नहीं दिखता|नहीं बचता|बचता नहीं|बचते नहीं|नहीं रहता|रहता नहीं|नहीं टिकता|टिकता नहीं|हाथ में नहीं",
  "कुठे जातात|कुठे जातो|कुठे गेले|कुठे गेला|दिसत नाही|दिसत नाहीत|उरत नाही|उरत नाहीत|राहत नाही|राहत नाहीत|टिकत नाही|टिकत नाहीत|kuthe jatat|kuthe jato|urat nahi",
  "ક્યાં જાય|ક્યાં જતા|ક્યાં ગયા|દેખાતા નથી|બચતા નથી|રહેતા નથી|ટકતા નથી|kya jay|bachta nathi|dekhata nathi",
);
/** Nobody, or almost nobody, in the shop. */
const NOBODY = P(
  "hardly anyone|hardly any|hardly anybody|nobody|no one|no customer*|not a single|koi nahi aa*|koi aa hi nahi|koi bhi nahi aa*|koi customer nahi|koi grahak nahi|ek bhi grahak|ek bhi customer|grahak nahi aa*|customer nahi aa*",
  "कोई नहीं आ*|कोई आ ही नहीं|कोई ग्राहक नहीं|एक भी ग्राहक|ग्राहक नहीं आ*|कोणी नाही आल*|कोणीच नाही|कोणीच आल*|कुणीच|गिऱ्हाईक नाही|गिऱ्हाईक येत नाही|kunich|girhaik nahi",
  "કોઈ નથી આવ*|કોઈ આવતું નથી|કોઈ આવ્યું નથી|ગ્રાહક નથી|ઘરાક નથી|ગ્રાહક આવતા નથી|koi nathi aav*|gharak nathi",
);

const MY_DUES = P(
  "how much do i owe|how much do we owe|how much i owe|who do i owe|whom do i owe|what do i owe|what do we owe|do i owe|do we owe|i owe|we owe|supplier dues|stockist dues|bills to pay|bills due|due bills|payments due|payable|payables|outstanding to suppliers|pay the suppliers|supplier payment*|payment pending",
  "kisko kitna dena|kisko kitne dene|kis ko kitna dena|kis kis ko dena|kis kis ko kitna|kisko dena hai|kisko paise dene|kis ko paise dene|kisko kya dena|kisko payment|kitna payment karna|mujhe kitna dena|mujhe kitne dene|mujhe kisko|maine kisko dena|humein kitna dena|humko kitna dena|mera udhaar kitna|mere upar kitna|mere sir kitna|apna kitna dena|kya dena baaki|kya kya dena|kitna dena baki|kitna dena baaki|kaunsa bill baaki|kaun sa bill baaki|kaunse bill baaki|kaunsa bill dena|len den|lena dena",
  "किसको कितना देना|किसको कितने देने|किस किस को देना|किसको देना है|किसको पैसे देने|मुझे कितना देना|मुझे कितने देने|मुझे किसको|मेरा उधार कितना|मेरे ऊपर कितना|कितना देना बाकी|कौनसा बिल बाकी|कौन सा बिल बाकी|लेना देना|कितना पेमेंट करना",
  "कोणाला किती द्यायच*|कोणाला द्यायच*|कोणाकोणाला द्यायच*|मला किती द्यायच*|माझ्यावर किती|किती द्यायचे बाकी|कोणतं बिल बाकी|konala kiti dyaych*|konala dyaych*",
  "કોને કેટલા આપવાના|કોને આપવાના|કોને કેટલા ચૂકવ*|મારે કેટલા આપવાના|મારે કેટલા ચૂકવ*|મારે કોને|કેટલા આપવાના બાકી|કયું બિલ બાકી|kone ketla aapvana|kone aapvana|mare ketla aapvana",
);
const TO_GIVE = P(
  "to be paid|due on|due by|pay by|payable by|pay later|pay him later|pay them later|i will pay|we will pay|will pay later|yet to pay|not paid yet|on credit|baad mein dunga|baad mein denge|baad mein dena|baad me dunga|udhaari pe|udhaar pe|dena hai|dene hai|dene hain|dena baki|dena baaki|dene baaki|dene baki|dena he|dene he|baaki hai|baki hai|baaki hain|bakaya|udhaar|udhar|udhari|credit|khate pe|khate me|khate mein|owe|due|pending|unpaid|payable|kitna dena|kitne dene|to pay|balance|baaki|baki|dyaych*|aapvana|apvana",
  "उधारीवर|उधारीने|नंतर देणार|नंतर देईन|बाद में दूंगा|बाद में दूँगा|बाद में देना|देना है|देने हैं|देने है|देना बाकी|देने बाकी|बाकी है|बाकी हैं|बकाया|उधार|उधारी|बाकी|द्यायच*|द्यायचं|देणे|देणं|देय",
  "પછી આપીશ|પછી આપવાના|આપવાના|આપવાનું|ચૂકવવાના|ચૂકવવાનું|બાકી|ઉધાર|ઉધારી",
);
/** "To be paid by the 5th" has not been paid. */
const UNPAID = P("to be paid|not paid|not yet paid|yet to be paid");
const PAID_TO = P(
  "diye|diya|de diye|de diya|diye the|chukaye|chuka diye|chukaya|bhej diye|bheje|transfer|paid|gave|cleared|settled|payment kiya|payment kar diya|payment ki|pay kiya|pay kar diya|cash diya",
  "दिए|दिये|दिया|दे दिए|दे दिया|चुकाए|चुका दिए|चुकाया|भेज दिए|पेमेंट किया|पेमेंट कर दिया|दिले|दिला|भरले|फेडले|पाठवले|dile|bharle",
  "આપ્યા|આપી દીધા|ચૂકવ્યા|ચૂકવી દીધા|મોકલ્યા|aapya|apya|aapi didha|chukavya",
);
const GOODS_CAME = P("maal liya|maal aaya|maal aa gaya|ka maal|ka saman|ka saaman|maal|saman|goods|stock worth|worth of|bill|माल|सामान|बिल|માલ|સામાન|બિલ|kharida|liya|aaya|लिया|आया|घेतला|आला|લીધો|આવ્યો");
/** Goods or a bill that came in, with no word of who sent them. */
const CAME_IN = P(
  "maal aaya|maal aya|maal aa gaya|maal mila|maal utha*|maal kharida|saman aaya|saaman aaya|saman kharida|stock aaya|bill aaya|bill aya|bill aa gaya|bill mila|goods came|goods arrived|goods worth|stock came|stock worth|stock arrived|bill came|got a bill|bill of",
  "माल आया|माल आ गया|माल मिला|माल खरीदा|माल उठाया|सामान आया|बिल आया|बिल आ गया|बिल मिला|माल आला|माल घेतला|माल मिळाला|बिल आलं|बिल आले|बिल मिळालं|maal aala|bill aala",
  "માલ આવ્યો|માલ આવી ગયો|માલ મળ્યો|માલ ખરીદ્યો|સામાન આવ્યો|બિલ આવ્યું|બિલ મળ્યું|maal aavyo|maal avyo|bill aavyu|bill avyu",
);
const ITS_BILL = P("bill|बिल|બિલ");
const SOLD = P("bech*|bik*|sold|sale|sell*|बेच*|बिक*|विक*|વેચ*");
const WALA = /^(wale|wala|wali|walo|vala|vale|vali|waale|waala|वाले|वाला|वाली|वालों|वाल्या|वाल्याला|વાળા|વાળો|વાળી|વાળાને|walya|walyala|vada|vala)$/;
/** After the name of goods, the person who brings them: "bread vendor", "milk man". */
const SELLER = /^(vendor|vender|man|guy|agent|supplier|distributor|stockist|company|salesman|dealer|van|एजेंट|सप्लायर|कंपनी|સપ્લાયર|એજન્ટ|કંપની)$/;
const TRADER = W("stockist|distributor|supplier|dealer|wholesaler|agent|salesman|agency|company|vendor|party|maal|स्टॉकिस्ट|डिस्ट्रीब्यूटर|सप्लायर|डीलर|होलसेलर|एजेंट|सेल्समैन|एजेंसी|कंपनी|व्यापारी|सेल्समन|સ્ટોકિસ્ટ|ડિસ્ટ્રિબ્યુટર|સપ્લાયર|ડીલર|હોલસેલર|એજન્ટ|કંપની|વેપારી");
const FIRM_NAME = W("traders|trader|trading|agency|agencies|enterprise|enterprises|distributors|suppliers|stores|store|mart|brothers|bros|sons|industries|foods|ट्रेडर्स|एजेंसी|एजन्सी|एंटरप्राइज|डिस्ट्रीब्यूटर्स|स्टोर|स्टोर्स|ब्रदर्स|ટ્રેડર્સ|એજન્સી|એન્ટરપ્રાઇઝ|સ્ટોર્સ|બ્રધર્સ");

const EARNED = P(
  "earns me|earn the most|earns the most|earns most|earn most|makes the most money|make the most money|zyada kamai|jyada kamai|kamai zyada|zyada kamata|profit|profits|munafa|munaafa|munafe|munafaa|faayda|fayda|faida|nafa|naffa|net earning*|net income|take home|really earn|actually earn|actually make|really make|make after|left after|bachat|kitna bachta|haath mein kitna|jeb mein kitna|nafo|faydo|mila kitna",
  "ज्यादा कमाई|जास्त कमाई|मुनाफा|फायदा|नफा|निव्वळ|बचत|हाथ में कितना|कितना बचता|जेब में कितना|हातात किती|किती उरले|किती उरतात",
  "વધુ કમાણી|વધારે કમાણી|નફો|નફા|ફાયદો|ચોખ્ખો|હાથમાં કેટલા|કેટલા બચ્યા|કેટલું બચે",
);
const PURSE = W(
  "kitna|kitne|kitni|bacha|bache|bachi|bachaa|hai|hain|h|to|toh|aakhir|akhir|total|kul|sab|kuch|mujhe|mujhko|mera|mere|mereko|paas|haath|hath|mein|me|ko|ka|ke|ki|se|aaj|kal|din|hafte|mahine|mahina|saal|is|iss|us|pichhle|pichle|ab|abhi|tak|paisa|paise|rupaye|rupees|kharcha|kharche|kaat|kaatke|kaatkar|nikal|nikaal|kar|karke|baad|saara|sara|dukaan|dukan|business|dhanda|dhande|" +
    "कितना|कितने|कितनी|बचा|बचे|बची|है|हैं|तो|आखिर|कुल|सब|कुछ|मुझे|मेरा|मेरे|पास|हाथ|में|को|का|के|की|से|आज|कल|दिन|हफ्ते|महीने|महीना|साल|इस|पिछले|अब|अभी|तक|पैसा|पैसे|खर्च|खर्चा|ख़र्च|ख़र्चा|काट|काटकर|काटके|निकाल|निकालकर|कर|करके|बाद|दुकान|धंधे|" +
    "kiti|urle|urla|aahe|ahe|maza|majha|mala|aaj|ya|mahinyat|ketla|ketlu|bachya|bachyu|che|chhe|mane|mare|aa|how|much|is|left|with|me|for|what|after|all|expenses|this|month|week|today|in|the|end",
);
const LEFT_OVER = P("kitna bacha|kitne bache|kitna bachaa|kitna bacha hai|कितना बचा|कितने बचे|kiti urle|ketla bachya|how much is left with me|what is left for me");
const MOST = P("sabse zyada|sabse jyada|kis mein|kis me|kis cheez|kis item|kisme|most|which item|which items|best margin|सबसे ज्यादा|किस में|किसमें|किस चीज|सर्वात जास्त|कशात|कोणत्या|સૌથી વધુ|સૌથી વધારે|શેમાં|કઈ વસ્તુ|sarvat jast|sauthi vadhu|shema");

const SHOP = P("dukaan|dukan|dukaandari|dukandari|shop|store|business|kaarobaar|karobar|दुकान|दुकानदारी|कारोबार|बिजनेस|व्यवसाय|દુકાન|ધંધો");
const HOW_GOING = P(
  "kya haal|haal kya|haal kaisa|kaisa haal|haal chaal|haal hai|kaisi chal*|kaisa chal*|kaise chal*|kaisi hai|haalat|halat|report|report card|how is|hows|how are|doing|going|health|theek chal*|sahi chal*",
  "क्या हाल|हाल क्या|हाल कैसा|हाल चाल|काय हाल|शी हाल|શું હાલ|કેવા હાલ|कैसी चल*|कैसा चल*|कैसे चल*|कैसी है|हालत|ठीक चल*|कशी चाल*|कसं चाल*|कसे चाल*|कसा चाल*|કેવી ચાલ*|કેવો ચાલ*|કેવું ચાલ*|kashi chal*|kasa chal*|kasa chal*|kevi chal*|kevo chal*",
);
const STUCK = P("phans*|fans*|phas*|fasa*|atka*|atak*|stuck|blocked|locked up|tied up|tied|ruka hua|फंस*|फस*|अटक*|अडक*|रुका हुआ|ફસા*|અટક*|રોકા*|adak*");
const CASH_WORDS = P("paisa|paise|money|cash|capital|punji|poonji|rupaye|rakam|पैसा|पैसे|पूंजी|रकम|रुपये|પૈસા|મૂડી|રૂપિયા");
const FEWER = P("kam|slow|mandi|manda|thanda|thandi|down|low|less|dull|fewer|gir gaya|gir gayi|gire|poor|bad|quiet|khaali|khali|कम|मंदी|मंदा|ठंडा|ठंडी|गिर गया|गिर गई|खाली|कमी|मंद|थंड|ઓછ*|મંદી|ઠંડો|મંદ|ખાલી|ochh*|kami");
const REASON = P("kya baat hai|what happened|what is going on|kya ho gaya|क्या बात है|क्या हो गया|काय झालं|શું થયું|kyun|kyu|kyon|kyo|why|kaise|kya hua|reason|wajah|kis wajah|how come|क्यों|क्यूं|वजह|कारण|का|कशामुळे|का बरं|કેમ|શા માટે|કારણ|kem|ka");
const TRADE = P("dhandha|dhanda|dhandho|bikri|sale|sales|grahak|customer|customers|business|galla|footfall|vikri|vechan|girhaik|धंधा|धंदा|बिक्री|ग्राहक|सेल|गल्ला|विक्री|गिऱ्हाईक|ધંધો|વેચાણ|ગ્રાહક|ઘરાક|ઘરાકી");
const RIVALS = P(
  "blinkit|blinkeet|zepto|jepto|instamart|swiggy|zomato|dunzo|dmart|d mart|bigbasket|big basket|jiomart|jio mart|flipkart|amazon fresh|online wale|online walo|online app*|online order*|online delivery|online se|supermarket*|super market*|mall wale|mall mein|quick commerce|10 minute|ten minute|naya dukaan khul*|nayi dukaan khul*|new shop opened|competition|competitor*",
  "ब्लिंकिट*|ज़ेप्टो*|झेप्टो*|जेप्टो*|स्विगी*|इंस्टामार्ट*|डीमार्ट*|डी मार्ट|बिगबास्केट*|जियोमार्ट*|ऑनलाइन वाले|ऑनलाइन वालों|ऑनलाइन से|ऑनलाइन ऐप|ऑनलाईन|सुपरमार्केट|मॉल वाले|दस मिनट",
  "બ્લિંકિટ*|ઝેપ્ટો*|સ્વિગી*|ઇન્સ્ટામાર્ટ*|ડીમાર્ટ*|ડી માર્ટ|બિગબાસ્કેટ|જિયોમાર્ટ|ઓનલાઈન વાળા|ઓનલાઇન વાળા|ઓનલાઈન|સુપરમાર્કેટ|દસ મિનિટ",
);
const COMPANY_PAID = P("aaya|aaye|mila|mile|bheja|paid|received|sent|आया|आए|मिला|मिले|आले|मिळाले|આવ્યા|મળ્યા");

/* ───────── who and what ───────── */

const TO = W("ko|को|ला|ને|to|kade|na");
const BY = W("ne|ने|नी|એ|se|से|from|कडून|પાસેથી");
/** An amount: a number that isn't a day of the month, a clock time or a count of goods. */
/** "5 ko denge", "10 tak dena hai": where a day is said without the word "tarikh", near the end of what is still to be paid. */
function shortDay(x: Seen): number {
  if (!x.says(PAYS_LATER) && !x.says(OBLIGE)) return -1;
  const k = x.toks.findIndex((t, i) => /^\d{1,2}$/.test(t) && Number(t) >= 1 && Number(t) <= 31 && /^(ko|tak|को|तक|ला|पर्यंत|ને|સુધી)$/.test(x.toks[i + 1] ?? ""));
  return k >= 0 && x.toks.length - k <= 5 ? k : -1;
}

function amountIn(x: Seen): number | undefined {
  const to = x.items.length ? payeeOf(x) : undefined;
  const when = later(x.toks, x.s.today, false);
  const day = when?.on ? -1 : shortDay(x);
  const dated = (n: NumberRef) => n.start === day || when?.spans.some(([a, b]) => n.start >= a && n.start < b);
  const counts = (n: NumberRef) => !!n.unit || x.items.some((r) => !(to && r.start >= to.start && r.start < to.end) && r.qty === n.v && Math.min(Math.abs(r.start - n.end), Math.abs(n.start - r.end)) <= 1);
  const free = x.numbers.filter((n) => !dated(n));
  return (free.find((n) => n.money) ?? free.filter((n) => !counts(n)).sort((a, b) => b.v - a.v)[0])?.v;
}

export function payeeOf(x: Seen): (Payee & { end: number; start: number }) | undefined {
  const { s, toks } = x;
  if (x.supplier) return { id: x.supplier.id, start: x.supplier.start, end: x.supplier.end + (WALA.test(toks[x.supplier.end] ?? "") ? 1 : 0) };
  for (const r of x.items) {
    if (!WALA.test(toks[r.end] ?? "") && !SELLER.test(toks[r.end] ?? "")) continue;
    const id = s.byId[r.ids[0]]?.supplier;
    if (s.suppliers.some((v) => v.id === id)) return { id, start: r.start, end: r.end + 1 };
  }
  const firm = toks.findIndex((t, i) => i > 0 && FIRM_NAME.has(t));
  if (firm > 0) {
    let a = firm;
    while (a > 0 && firm - a < 2 && !TO.has(toks[a - 1]) && !BY.has(toks[a - 1]) && !/^\d/.test(toks[a - 1]) && !/^(paid|gave|owe|the|kal|aaj)$/.test(toks[a - 1])) a--;
    const raw = x.text.split(/\s+/);
    const name = toks.slice(a, firm + 1).map((t) => raw.find((w) => normalize(w) === t)?.replace(/[^\p{L}\p{M}\p{N}]/gu, "") ?? t).join(" ");
    return { name: name.replace(/\b\p{Ll}/gu, (m) => m.toUpperCase()), start: a, end: firm + 1 };
  }
  const g = toks.findIndex((t) => TRADER.has(t));
  if (g >= 0) {
    const pool = s.suppliers.filter((v) => v.kind !== "kitchen");
    const end = g + (WALA.test(toks[g + 1] ?? "") ? 2 : 1);
    if (pool.length === 1) return { id: pool[0].id, start: g, end };
    const owed = new Map<string, number>();
    for (const d of s.dues) owed.set(d.supplierId, (owed.get(d.supplierId) ?? 0) + d.amount);
    return { options: pool.sort((a, b) => (owed.get(b.id) ?? 0) - (owed.get(a.id) ?? 0)).slice(0, 6).map((v) => v.id), start: g, end };
  }
  return undefined;
}

/** A supplier and an amount, and no word of what became of it. */
const onlySum = (x: Seen, to: { start: number; end: number }) =>
  x.toks.every((t, i) => (i >= to.start && i < to.end) || x.numbers.some((n) => i >= n.start && i < n.end) || MONEY.has(t) || HONORIFICS.has(t) || /^(ka|ke|ki|ko|का|के|की|को|चे|चा|ला|નું|ના|નો|ને)$/.test(t));

/** Somebody who works here: named in earlier entries, or simply "the helper". */
function staffIn(x: Seen): string | undefined {
  const names = [...new Set(x.s.staff.map((e) => e.name))];
  for (const n of names) {
    const [w] = normalize(n).split(" ");
    if (x.toks.some((t) => t === w || (w.length > 3 && phon(t).startsWith(phon(w)) && phon(t).length - phon(w).length <= 2))) return n;
  }
  return undefined;
}
/** Is anybody who works here meant at all? "Ramesh ko 100 diye" is not about a helper. */
export const aboutStaff = (x: Seen, orAway = false) => staffIn(x) !== undefined || x.toks.some(isHelper) || x.says(ADVANCE) || x.says(SALARY) || (orAway && x.says(AWAY));
const personName = (x: Seen): string | undefined => {
  // "राजूला" may only sound like Rahul: a helper's entry must not go to somebody else's name.
  if (x.maybe) return x.maybe.replace(/(.{3,})(ला|ने|ना|नी|ને|એ)$/u, "$1");
  if (x.cust) {
    const c = x.s.customers.find((k) => k.id === x.cust!.id);
    return c?.name;
  }
  return x.stranger()?.name;
};
/** "Raju la 500 advance": the little word after a name is not part of it. */
const AFTER_NAME = W("la|ko|ne|na|ni");
const bareName = (n: string) => n.split(/\s+/).filter((w, i) => !HONORIFICS.has(normalize(w)) && !(i > 0 && AFTER_NAME.has(normalize(w)))).join(" ") || n;

const contentOf = (t: string) => new Set(normalize(t).split(" ").filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => phon(w)));
const SMALL = W("hai|hain|tha|the|ka|ki|ke|ko|se|ne|mein|gaya|gaye|gayi|diya|diye|kar|kiya|liya|karna|karni|karne|bharna|dena|lena|rakhna|the|and|was|has|have|for|with|done|है|हैं|था|का|की|के|को|से|ने|में|गया|गए|गई|दिया|दिए|कर|किया|लिया|करना|भरना|देना|लेना|रखना|आहे|होतं|झालं|केलं|दिलं|करायचं|भरायचं|द्यायचं|છે|હતું|ગયું|દીધું|કરવાનું|ભરવાનું|આપવાનું|ho|bhar|kal|aaj");
/** Does the sentence say that something is over? "Bijli ka bill" alone doesn't. */
export const finished = (x: Seen) => x.says(FINISHED) || x.says(SEEN_TO);
/** The open note a sentence is about: "bijli ka bill bhar diya". */
export function noteLike(s: ShopData, text: string, floor = 0.5): Note | undefined {
  const said = contentOf(text);
  let best: { n: Note; v: number } | undefined;
  for (const n of s.notes) {
    if (n.done) continue;
    const words = contentOf(n.text);
    if (!words.size) continue;
    const v = [...words].filter((w) => said.has(w)).length / words.size;
    if (v >= floor && (!best || v > best.v)) best = { n, v };
  }
  return best?.n;
}

const ME = W("mujhe|mujhko|mereko|me|i|mala|mane|humein|hamein|मुझे|मुझको|हमें|मला|आम्हाला|મને|અમને");
/** Words of a message to somebody, rather than of a job to remember. */
const MESSAGE = W(
  "message|msg|draft|send|bhej|bhejo|bhejna|bhejdo|likh|likho|likhna|text|sms|whatsapp|gently|gentle|politely|polite|nicely|firm|firmly|strict|strictly|pyaar|pyar|sakht|sakhti|narmi|write|payment|payments|paise|paisa|udhaar|udhar|baaki|baki|hisaab|balance|dues|due|money|karo|karva|karavo|please|about|zara|thoda|him|her|them|liye|baare|baaremein|message|" +
    "मैसेज|मेसेज|संदेश|भेज|भेजो|भेजना|लिख|लिखो|लिखना|प्यार|सख्ती|नरमी|पेमेंट|पैसे|पैसों|पैशांची|पैशाची|पैशांसाठी|पैशांबद्दल|उधार|उधारी|उधारीची|बाकी|हिसाब|ज़रा|जरा|थोड़ा|लिए|बारे|पाठव|पाठवा|लिहा|लिही|करून|करा|द्या|प्रेमाने|दे|दो|कर|" +
    "મેસેજ|મોકલ|મોકલો|લખ|લખો|પૈસાની|પૈસા|પૈસાનું|પેમેન્ટ|ઉધાર|ઉધારની|બાકી|કરાવો|કરો|આપો|પ્રેમથી|જરા",
);
const them = (x: Seen) => {
  const c = x.s.customers.find((k) => k.id === x.cust?.id);
  return `${c?.name ?? ""} ${c?.deva ?? ""}`;
};
/** "Remind Patel bhai" is a message to them. "Remind me to call Patel bhai" is a job for the owner. */
function remindsThem(x: Seen, n: ReturnType<typeof noteFrom>): boolean {
  const back = !x.cust && !!x.ctx.lastCustomer && x.toks.some((t) => BACKREF.has(t));
  const goods = x.items.some((r) => !x.cust || r.start < x.cust.start || r.start >= x.cust.end + 1);
  if ((!x.cust && !back) || n.when || goods || x.toks.some((t) => ME.has(t))) return false;
  const name = x.cust ? [...x.toks.slice(x.cust.start, x.cust.end), ...tokenize(them(x))] : [];
  return tokenize(n.text)
    .every((w) => w.length <= 2 || name.some((k) => k.length > 1 && w.startsWith(k)) || HONORIFICS.has(w) || BACKREF.has(w) || SMALL.has(w) || MESSAGE.has(w) || x.numbers.some((k) => x.toks[k.start] === w));
}

/* What people ask for that Galla doesn't do, or can only estimate. */
const EVERYONE = P(
  "sabko|sab ko|sabhi ko|sab grahak*|saare grahak*|sare grahak*|sab customer*|saare customer*|sare customer*|everyone|everybody|all customers|all my customers|all of them|saglyanna|sarvanna|badhane|badha grahak*",
  "सबको|सब को|सभी को|सब ग्राहक*|सारे ग्राहक*|सगळ्यांना|सर्वांना|सगळ्या ग्राहक*|બધાને|બધા ગ્રાહક*",
);
const NUDGE = P("reminder*|remind|yaad dila*|yaad kara*|tagad*|taqad*|रिमाइंडर*|याद दिला*|तगाद*|तक़ाज़*|आठवण*|રિમાઇન્ડર*|યાદ કરાવ*|ઉઘરાણી*");
const SEND = /^(bhej\S*|send|sending|likh\S*|write|draft|भेज\S*|लिख\S*|पाठव\S*|लिहा\S*|મોકલ\S*|લખ\S*)$/;
const NUDGED = /^(reminders?|remind|yaad|dila\S*|tagad\S*|taqad\S*|रिमाइंडर\S*|याद|दिला\S*|तगाद\S*|आठवण\S*|રિમાઇન્ડર\S*|યાદ|ઉઘરા\S*)$/;
const SMALL_WORD = /^(hai|he|hain|do|de|dena|dijiye|karo|kar|karna|please|galla|ek|a|an|the|to|ka|ke|ki|ko|udhaar|udhar|wale|walon|paise|abhi|aaj|है|हैं|दो|देना|करना|एक|का|के|की|को|उधार|वाले|वालों|पैसे|अभी|आहे|द्या|दे|છે|દો|એક|ઉધાર|વાળા|વાળાને|પૈસા)$/;
const TELL = P("message*|msg|whatsapp|bhej*|send|मैसेज*|मेसेज*|व्हाट्सएप|व्हॉट्सअॅप|भेज*|पाठव*|મેસેજ*|મોકલ*|વોટ્સએપ");
const FROZEN = P(
  "freeze*|frozen|froze|unfreeze|defreeze|account block*|account lock*|account band|account hold|account pe hold|bank ne band|bank ne rok*|lien",
  "फ्रीज*|फ़्रीज़*|फ्रिज किया|अनफ्रीज*|अकाउंट बंद|अकाउंट ब्लॉक|बैंक ने रोक*|बैंक ने बंद|गोठव*|અકાઉન્ટ બંધ|એકાઉન્ટ બંધ|ફ્રીઝ*",
);
const TAX = P("gst|income tax|tax|itr|जीएसटी|टैक्स|टॅक्स|इन्कम टॅक्स|इनकम टैक्स|જીએસટી|ટેક્સ|ઇન્કમ ટેક્સ");
const FILE_IT = P("file|filing|bhar do|bhardo|fill|return bhar*|भर दो|भरून द्या|भरून दे|ભરી દો|ભરી આપો");
const SALE = P("sale|sales|sell|bikri|dhanda|business|kamai|collection|बिक्री|सेल|धंधा|कमाई|विक्री|वेचाण|વેચાણ|ધંધો|વકરો");
const WILL_BE = P(
  "hogi|hoga|honge|ho sakti|ho sakta|hone wali|hone wala|will|expect*|forecast|predict*|andaza|andaaza|andaz|hoil|honar|thashe",
  "होगी|होगा|होंगे|हो सकती|हो सकता|होने वाली|होने वाला|अंदाज़ा|अंदाजा|अंदाज़|अंदाज|होईल|होणार|થશે|અંદાજ*",
);
const TOMORROW = P("tomorrow|kal|kaal|udya|aavti kale|कल|उद्या|કાલે|આવતીકાલે");
const IN_CASH = P("cash|naqad|nakad|cash me|नकद|कैश|रोख|રોકડ|રોકડા");
const WHICH = P("kya|kya kya|kaunsa|kaunse|kaunsi|konsa|konse|which|what|kay|kayo|क्या|कौनसा|कौन सा|कौनसे|कौन से|काय|कोणता|कोणते|શું|કયો|કયા");
const WENT = P("bika|bike|biki|becha|beche|sold|sell|vikla|vikle|बिका|बिके|बिकी|बेचा|बेचे|विकलं|विकले|વેચાયું|વેચાયા|વેચ્યું");

const PUT_DOWN = P("likho|likh do|likhna|likh lo|note karo|note kar do|add karo|write|लिखो|लिख दो|लिखना|लिहा|लिहून|लिही|લખો|લખી દો|લખજો");
const NOT_SPENT = P("sale|sales|bikri|bika|bike|biki|becha|stock|bacha hai|bache hai|bachi hai|bacha|left|price|rate|daam|bhav|बिक्री|बिका|बिके|स्टॉक|बचा|बची|बचे|दाम|भाव|रेट|किंमत|उरलं|उरले|વેચાણ|વેચાયું|સ્ટોક|બચ્યું|ભાવ");

/** The one expense a sentence is about: a usual kind, or one this shop has written before. */
function aboutOf(x: Seen): About | undefined {
  if (x.items.length || x.cust) return undefined;
  const kind = kindOf(x.says);
  const whether = x.question && !x.says(HOW_OR_WHEN);
  const due = whether && x.says(STILL_TO_PAY);
  if (kind) return { kind, whether, due };
  for (let i = x.s.expenses.length - 1, seen = new Set<string>(); i >= 0; i--) {
    const { what, home } = x.s.expenses[i];
    if (home || seen.has(what)) continue;
    seen.add(what);
    const words = tokenize(what).filter((w) => w.length > 2 && !/^(ka|ki|ke|ko|का|की|के|चा|ची|चे|નું|ની|નો)$/.test(w));
    if (words.length && words.every((w) => x.toks.includes(w)) && !/^(kharcha|other|expense|खर्च|खर्चा|ખર્ચ)$/i.test(what)) return { name: what, whether, due };
  }
  return undefined;
}

/* ───────── which of these is it ───────── */

function what(x: Seen): IntentId | undefined {
  const { says, question, items, s } = x;
  const amount = amountIn(x);
  const when = later(x.toks, s.today, false);
  const withQty = items.some((r) => r.qty !== undefined);

  if (says(NOTE_ASK) || (says(NOTE_KEPT) && question)) return "note.list";

  /* "Sabko reminder bhej do": it writes them, one person at a time, and never sends. */
  // "Yaad dilana kal sabko paise dene hain" is a job for the owner.
  const forMe = (when?.on || x.toks.some((t) => ME.has(t))) && says(P("yaad dila*|yaad kara*|remind me|याद दिला*|आठवण कर*|યાદ કરાવ*"));
  if (says(EVERYONE) && !items.length && !forMe && (says(NUDGE) || (says(TELL) && says(PAYING_WORDS)))) return "udhaar.remind";
  // "Reminder bhejna hai", and not a word of whom: Galla asks.
  if (!forMe && !question && !items.length && !x.person && !x.cust && amount === undefined && says(NUDGE) && x.toks.some((w) => SEND.test(w)) && x.toks.every((w) => SEND.test(w) || NUDGED.test(w) || SMALL_WORD.test(w))) return "udhaar.remind";
  /* The light bill, the rent, the tempo: asked about, or still to be paid. */
  if (aboutOf(x)) {
    if (!question && says(STILL_TO_PAY)) return "note.add";
    if (!question && amount !== undefined && says(PAID_OUT) && !x.toks.some((w) => ON_CREDIT.test(w))) return "expense.add";
    if (amount === undefined && (question || says(HOW_OR_WHEN)) && !says(NOT_SPENT) && !says(PUT_DOWN)) return "expense.list";
  }

  // "How much GST do I have to pay" is not about a supplier.
  if (says(TAX) && !items.length && !x.person && amount === undefined && (question || says(HOW_MUCH) || says(FILE_IT))) return "limits";
  if (says(FROZEN) && !items.length && !says(P("ice cream|fridge|freezer|फ्रिज में"))) return "limits";
  if (!items.length && !x.person && amount === undefined) {
    if (says(SALE) && says(WILL_BE) && (says(TOMORROW) || (when?.on && when.on > s.today))) return "sales.total";
    if (says(IN_CASH) && says(WHICH) && says(WENT)) return "sales.total";
  }

  /* "Yaad dilana…", unless a customer is the one to be reminded of money. */
  const n = noteFrom(x.text, s.today);
  if (n.asked && !question && !remindsThem(x, n)) return "note.add";

  /* Goods that will never be sold. Broken eggs are not a sale. */
  if (items.length && !question) {
    if (says(EXPIRY) && !says(EXPIRED) && when?.on) return "expiry.add";
    // "The milk van dropped 40 packets" is a delivery.
    const brought = !!x.supplier || says(P("van|truck|tempo|gaadi|delivery|supplier|वैन|गाड़ी|टेम्पो|गाडी|ગાડી"));
    if ((says(BROKEN) || says(SPOILT) || says(EXPIRED) || says(STOLEN)) && !brought && !says(P("rate|bhav|daam|price|भाव|दाम|दर|ભાવ"))) return "loss.add";
    if (withQty && says(HOME) && !x.person) return "loss.add";
  }
  if (says(EXPIRY) && !amount && (question || says(SOON) || !items.length)) return "expiry.list";
  if (says(LOSING) && !items.length) return "profit";
  if (says(GIVE_BACK) && !x.person && amount === undefined && (question || says(LOST) || says(EXPIRED) || !!payeeOf(x) || says(P("maal|saman|list|kya|माल|सामान|क्या|काय|માલ|શું|expired|damaged")))) return "loss.list";
  const buyers = says(P("customer|customers|regular|regulars|grahak|girhaik|people|ग्राहक|गिऱ्हाईक|ગ્રાહક|ઘરાક"));
  if (says(LOST) && !withQty && !buyers && (question || !!when || says(HOW_MUCH) || x.toks.length <= 3) && !says(EARNED)) return "loss.list";

  /* The helper: an advance isn't udhaar, and a day off isn't a lost customer. */
  const known = staffIn(x);
  const helper = known !== undefined || x.toks.some(isHelper);
  const wages = says(ADVANCE) || says(SALARY);
  const boy = x.toks.findIndex(isHelper);
  // "Raju ne 340 diye", "राजूने 340 दिले", "Raju gave 340": the money came from the helper. "Raju ne 500 advance liya" is an advance.
  const own = known && !wages && says(PAID_TO) ? x.toks.findIndex((t) => phon(t).startsWith(phon(normalize(known).split(" ")[0]))) : -1;
  const theyGave = own >= 0 && (x.lang === "en" ? /^(gave|paid|returned)$/.test(x.toks[own + 1] ?? "") : x.mark === "by" || unjoin(x.toks[own])?.mark === "by" || (x.lang !== "gu" && BY.has(x.toks[own + 1] ?? "")));
  const gaveUs = (boy >= 0 && BY.has(x.toks[boy + 1] ?? "")) || theyGave || x.cashBack;
  if (!x.supplier && (helper || wages) && !gaveUs) {
    if (amount !== undefined && !question && x.mark !== "by" && x.mark !== "from" && (wages || (helper && says(PAID_TO)))) return says(OBLIGE) && !says(PAID_TO) ? "note.add" : "staff.add";
    if (!says(AWAY) && (question || says(HOW_MUCH)) && (helper || wages)) return "staff.list";
  }
  if (says(AWAY) && !items.length && amount === undefined) {
    if (helper && question) return "staff.list";
    const named = !x.cust && x.stranger();
    if (!question && (helper || (named && (says(P("aaj|kal|today|yesterday|chutti|chhutti|leave|absent|आज|कल|छुट्टी|काल|सुट्टी|रजा|આજે|કાલે|રજા|aala|raja")))))) return "staff.leave";
  }

  /* Money for the family is kept apart from the shop's costs. */
  if (says(HOME) && !items.length) return amount !== undefined && !question ? "home.take" : question || says(HOW_MUCH) ? "expense.list" : undefined;

  /* What the shop owes. */
  const to = x.cust ? undefined : payeeOf(x);
  const boughtQty = items.some((r) => r.qty !== undefined && !(to && r.start >= to.start && r.start < to.end));
  const ordering = says(P("order|orders|mangana|mangwana|mangau|mangaun|ऑर्डर|मंगाना|मंगवाना|मागवायचं|मागवू|ઓર્ડર|મંગાવવાનું"));
  if (says(MY_DUES) && !x.cust && amount === undefined && !ordering) return "owe.list";
  // "8400 ka maal aaya": goods in, never a sale. Who sent them is asked, and whether they are paid for.
  if (amount !== undefined && !question && !x.cust && !x.person && !items.length && !to?.id && !to?.name && says(CAME_IN) && !says(SOLD) && !aboutOf(x)) return "owe.add";
  // "HUL 8400" could be a bill or money handed over.
  if (to && amount !== undefined && !question && !boughtQty && (onlySum(x, to) || (says(CAME_IN) && !says(SOLD) && !says(PAID_TO)))) return "owe.add";
  if (to && !boughtQty) {
    const mark = x.toks[to.end] ?? "";
    if (amount === undefined) {
      if (says(TO_GIVE) && !ordering && (question || says(HOW_MUCH) || x.toks.length <= 5)) return "owe.list";
    } else if (!question && !(BY.has(mark) && !says(TO_GIVE) && !says(GOODS_CAME))) {
      const paid = says(PAID_TO) && !says(UNPAID) && !BY.has(mark);
      if (paid && (TO.has(mark) || x.lang === "en" || !says(TO_GIVE))) return "owe.pay";
      if (says(TO_GIVE) || (BY.has(mark) && says(GOODS_CAME)) || says(P("bill|बिल|બિલ"))) return "owe.add";
    }
  }
  // "Chai wale ko 50 diye": somebody paid who neither buys nor supplies.
  const man = x.toks.findIndex((t, i) => i > 0 && WALA.test(t));
  if (man > 0 && !to && !x.cust && !items.length && amount !== undefined && !question && says(PAID_TO) && !BY.has(x.toks[man + 1] ?? "") && !x.toks.some((w) => ON_CREDIT.test(w))) return "expense.add";

  /* A customer's word: "5 tarikh ko denge". */
  const loose = later(x.toks, s.today, true);
  const someone = x.cust || (x.ctx.lastCustomer && x.toks.some((t) => BACKREF.has(t))) || x.stranger();
  if (someone && !question && says(PAYS_LATER) && !items.length && (loose?.on || says(PAYING_WORDS) || amount !== undefined)) return "note.add";
  /* Goods kept for somebody. */
  if (someone && items.length && !question && !says(PAID_TO) && ((forThatDay(x, when) && !says(P("likh*|udhaar|udhar|लिख*|उधार|उधारी|ઉધાર"))) || (when?.on && when.on >= s.today && says(KEEP) && !says(P("likh*|udhaar|udhar|लिख*|उधार|ઉધાર"))) || says(KEEP_FOR))) return "note.add";

  /* How the shop is doing. */
  if (says(RIVALS) && amount === undefined && !says(COMPANY_PAID) && !says(P("payment|payments|upi|gpay|phonepe|paytm|पेमेंट|यूपीआई|પેમેન્ટ"))) return "shop.rivals";
  if (says(STUCK) && says(CASH_WORDS)) return "shop.stuck";
  // "Bikri to hoti hai par paisa dikhta nahi".
  if (!items.length && !x.person && amount === undefined && says(CASH_WORDS) && says(VANISHED) && !says(P("this month|last month|this week|today|is mahine|pichhle mahine|is hafte|aaj|इस महीने|पिछले महीने|आज|या महिन्यात|આ મહિને|આજે")) && !says(P("upi|gpay|phonepe|paytm|payment|transfer|bank|यूपीआई|पेमेंट|બેંક|પેમેન્ટ"))) return "shop.stuck";
  if (!items.length && !x.person) {
    if (says(NOBODY) && (says(REASON) || question) && !says(P("kaun|kaun se|kaunse|konse|kis|which|who|कौन|कौनसे|कोण|कोणते|કોણ|કયા"))) return "shop.quiet";
    if (says(REASON) && says(FEWER) && (says(TRADE) || says(P("today|day|aaj|din|आज|दिन|दिवस|આજે|દિવસ")))) return "shop.quiet";
    if (says(EARNED)) return "profit";
    // "Kitna bacha?" is about money. "Cough syrup kitna bacha hai?" is about goods, even goods this shop doesn't keep.
    if (says(LEFT_OVER) && amount === undefined && x.toks.every((t) => PURSE.has(t))) return "profit";
    if (says(SHOP) && says(HOW_GOING) && !says(P("band|khul*|बंद|खुल*|open|close|closed"))) return "shop.health";
  }

  /* "Somvar ko gas wale ko phone karna hai": a job with a day on it. */
  const asking = says(P("anything|something|what|which|kuch|kya|know|कुछ|क्या|काय|काही|શું|કંઈ"));
  // "Sharma ji ko phone karna hai 5 ko": a day, not five rupees.
  const day = when ?? (shortDay(x) >= 0 ? loose : undefined);
  if (!someone && !items.length && !question && day?.on && says(PAYS_LATER)) return "note.add";
  if (day && (day.on || day.at) && !question && !asking && says(OBLIGE) && !(items.length && !someone)) return "note.add";
  /* "Bijli ka bill bhar diya": something on the list is done. */
  if (!question && amount === undefined && !says(BROKEN) && finished(x)) {
    const n = noteLike(s, x.text, 0.6);
    // "Gupta ji ne bhara" is about their money, "bijli ka bill bhar aaya" about the job.
    if (n && (says(FINISHED) || n.kind === "todo")) return "note.done";
  }
  return undefined;
}

/* ───────── the details each one needs ───────── */

export function details(intent: IntentId, x: Seen): Desk {
  const { s, says } = x;
  switch (intent) {
    case "sum": {
      const sum = sumOf(x);
      return sum ? { sum } : {};
    }
    case "note.add": {
      const n = noteFrom(x.text, s.today, true);
      const items = x.items.filter((r) => r.qty !== undefined || x.items.length === 1);
      const who = x.cust?.id ?? (x.ctx.lastCustomer && x.toks.some((t) => BACKREF.has(t)) ? x.ctx.lastCustomer : undefined);
      const fresh = who ? undefined : x.stranger()?.name;
      const promise = (who || fresh) && says(PAYS_LATER) && !items.length;
      const keep = !promise && (who || fresh) && items.length > 0 && (says(KEEP) || says(KEEP_FOR) || forThatDay(x, n.when));
      const kind: Note["kind"] = promise ? "promise" : keep ? "keep" : "todo";
      const amount = kind === "keep" ? undefined : amountIn(x);
      return { note: { kind, text: n.text, on: n.when?.on, at: n.when?.at }, money: amount, ...(kind === "todo" && !who ? { newName: undefined } : {}) };
    }
    case "udhaar.remind":
      return { everyone: true };
    case "sales.total":
      return says(IN_CASH) ? { cashGoods: true } : { expected: true };
    case "note.done":
      return { noteId: noteLike(s, x.text, 0.34)?.id };
    case "note.list":
      return { back: says(NOTE_KEPT) };
    case "owe.add":
    case "owe.pay":
    case "owe.list": {
      const p = payeeOf(x);
      const nobody = !p?.id && !p?.name && says(CAME_IN) && !says(ITS_BILL);
      const came = intent === "owe.add" && !says(TO_GIVE) && (nobody || (!!p && (BY.has(x.toks[p.end] ?? "") || onlySum(x, p) || (says(CAME_IN) && !says(ITS_BILL) && !says(PAID_TO)))));
      return { payee: p && { id: p.id, options: p.options, name: p.name }, money: intent === "owe.list" ? undefined : amountIn(x), due: intent === "owe.add" ? later(x.toks, s.today, true)?.on : undefined, wayUnsure: came || undefined };
    }
    case "loss.add":
      return { why: says(EXPIRED) ? "expired" : says(STOLEN) ? "stolen" : says(HOME) ? "home" : says(BROKEN) ? "broken" : "spoilt" };
    case "loss.list": {
      const p = payeeOf(x);
      return { back: says(GIVE_BACK), payee: p && { id: p.id } };
    }
    case "expiry.add":
      return { expires: later(x.toks, s.today, true)?.on };
    case "staff.add":
    case "staff.leave":
    case "staff.list": {
      const said = staffIn(x) ?? personName(x);
      // "मुलाला 500 आगाऊ": the helper, not somebody called Mul.
      const n = said && !staffIn(x) && x.toks.some((t) => isHelper(t) && normalize(t).startsWith(normalize(said).split(" ")[0])) ? undefined : said;
      const days = /(\d+(?:\.\d+)?) (?:din|day|days|दिन|दिवस|દિવસ)/.exec(x.toks.join(" "));
      const half = says(P("half day|aadha din|adha din|half|आधा दिन|अर्धा दिवस|અડધો દિવસ"));
      return {
        staff: n && bareName(n),
        money: intent === "staff.add" ? amountIn(x) : undefined,
        pay: says(SALARY) && !says(ADVANCE) ? "salary" : "advance",
        leave: intent === "staff.leave" ? (half ? 0.5 : days ? Number(days[1]) : 1) : undefined,
      };
    }
    case "home.take":
      return { money: amountIn(x), home: true };
    case "expense.list":
      return says(HOME) ? { home: true } : { about: aboutOf(x) };
    case "expense.add": {
      const i = x.toks.findIndex((t, k) => k > 0 && WALA.test(t));
      const raw = x.text.split(/\s+/);
      const show = (t: string) => raw.find((w) => normalize(w) === t) ?? t;
      return { money: amountIn(x), ...(i > 0 && { spentOn: `${show(x.toks[i - 1])} ${show(x.toks[i])}` }) };
    }
    case "profit":
      return { top: says(MOST) };
    default:
      return {};
  }
}

/** The new kinds of question, when one of them is plainly meant. */
export function desk(x: Seen): { intent: IntentId; ent: Desk } | undefined {
  const sum = sumOf(x);
  if (sum) return { intent: "sum", ent: { sum } };
  const intent = what(x);
  return intent && { intent, ent: details(intent, x) };
}

export type { Sum };
export type Why = LossWhy;
