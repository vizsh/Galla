/* What the shop's own money goes on, by kind. The light bill has a dozen names, and so does the rent,
   so "bijli ka bill kitna aaya tha?" and "kiraya diya kya?" find the right entries whatever they were
   written as, and "kiraya dena hai" stays a job to do, never money spent. */

const list = (...xs: string[]) => xs.join("|").split("|");

const KINDS = {
  power: list(
    "light bill|light ka bill|light ka kitna|light ka paisa|lite bill|bijli|bijlee|electricity|electric bill|power bill|current bill|vij bill|veej bill|vijli bill|vijli nu bill",
    "लाइट बिल|लाइट का बिल|लाईट बिल|लाईटचं बिल|लाईटचे बिल|बिजली|वीज बिल|विजेचं बिल|विजेचे बिल|वीजबिल|લાઇટ બિલ|લાઈટ બિલ|લાઇટનું બિલ|વીજળી|વીજબિલ",
  ),
  rent: list("rent|kiraya|kiraaya|kiraye|bhada|bhaada|bhade|bhadu|bhaadu|किराया|किराये|किराए|भाडं|भाडे|भाडा|भाड्याचे|भाड्याचं|भाडयाचे|ભાડું|ભાડુ|ભાડા|ભાડાનું|landlord|makan malik|makaan malik|ghar malik|dukan malik|dukaan malik|मकान मालिक|घर मालिक|दुकान मालिक|घरमालक*|जागेचा मालक|મકાનમાલિક*|મકાન માલિક*"),
  water: list("pani bill|pani ka bill|water bill|pani nu bill|panyacha bill|पानी बिल|पानी का बिल|पाणी बिल|पाण्याचं बिल|पाण्याचे बिल|પાણી બિલ|પાણીનું બિલ"),
  gas: list("gas bill|gas ka bill|gas cylinder|gas wala|gas wale|gas|गैस|गॅस|ગેસ|गैस बिल|गैस का बिल|गैस सिलेंडर|गैस वाले|गॅस बिल|गॅस सिलेंडर|गॅसवाल्या|ગેસ બિલ|ગેસનું બિલ|ગેસ સિલિન્ડર|ગેસવાળા"),
  phone: list("phone bill|phone ka bill|mobile bill|mobile ka bill|telephone bill|internet|wifi|broadband|net ka bill|net bill|फोन बिल|फोन का बिल|मोबाइल बिल|इंटरनेट|वाईफाई|वायफाय|ફોન બિલ|મોબાઇલ બિલ|ઇન્ટરનેટ|વાઇફાઇ"),
  tempo: list("tempo*|transport*|rickshaw|riksha|rikshaw|auto ka kiraya|gaadi bhada|gadi bhada|टेम्पो*|ट्रांसपोर्ट|रिक्शा|रिक्षा|गाड़ी भाड़ा|गाडीभाडं|ટેમ્પો*|ટ્રાન્સપોર્ટ|રિક્ષા"),
  petrol: list("petrol|diesel|पेट्रोल|डीजल|डीज़ल|डिझेल|પેટ્રોલ|ડીઝલ"),
  tea: list("chai pani|chai paani|chai nashta|chai nashte|chai nasta|chai naste|chaha pani|nashta|nashte|nasta|naste|refreshment*|chai and snacks|tea and snacks|snacks|चाय पानी|चाय नाश्ता|नाश्ता|चहा पाणी|चहापाणी|चहा नाश्ता|ચા પાણી|ચા-પાણી|ચા નાસ્તો|નાસ્તો"),
  labour: list("majdoori|mazdoori|majuri|hamali|labour|labor|coolie|मजदूरी|मज़दूरी|मजुरी|हमाली|મજૂરી|હમાલી"),
  repair: list("repair|repairs|repairing|marammat|maramat|durusti|रिपेयर|रिपेयरिंग|मरम्मत|दुरुस्ती|રિપેર|રિપેરિંગ|સમારકામ|મરામત"),
  clean: list("safai*|cleaning|cleaner|kachra|kachre*|सफाई*|कचरा|कचरे*|સફાઈ*|કચરો|કચરા*"),
  packing: list("packing|carry bag*|thaili*|पैकिंग|पॅकिंग|कैरी बैग|થેલી*|પેકિંગ"),
  licence: list("license|licence|licence fee|license fee|nagar palika*|nagarpalika*|municipal*|bmc|property tax|gumasta|shop act|नगर पालिका*|नगरपालिका*|महानगरपालिका*|गुमास्ता|નગરપાલિકા*|लाइसेंस|लायसन्स|परवाना|લાઇસન્સ"),
} as const;

export type SpendKind = keyof typeof KINDS;
/** One kind of expense asked about: a usual one, or one this shop named itself. */
export type About = { kind?: SpendKind; name?: string; /** "Diya kya?": was it paid at all. */ whether?: boolean; /** "Baaki hai kya?": asked the other way round, so no yes or no. */ due?: boolean };

type Says = (cues: string[]) => boolean;

/* "Tempo ka bhada" is the tempo, "gas ka bill" the gas: the plainer words come last. */
const ORDER: SpendKind[] = ["tempo", "gas", "water", "phone", "petrol", "tea", "labour", "repair", "clean", "packing", "licence", "power", "rent"];

export const kindOf = (says: Says): SpendKind | undefined => ORDER.find((k) => says(KINDS[k] as unknown as string[]));

/** Still to be paid, by the shop. */
export const STILL_TO_PAY = list(
  "pay karna hai|pay karne hai|pay karna he|jama karna hai|dena hai|dene hai|dene hain|deni hai|dena he|dene he|dena h|dena padega|dena baki|dena baaki|dena baaqi|dena bacha hai|bharna hai|bharne hai|bharne hain|bharna he|bharna h|bharna padega|bharna baki|bharna baaki|bharna bacha hai|chukana hai|baki hai|baaki hai|nahi diya|nahi bhara|nahi bhara hai",
  "have to pay|has to be paid|need to pay|needs paying|must pay|got to pay|to be paid|is due|are due|due hai|pending|not paid|unpaid|havent paid|have not paid",
  "bharaycha|bharaycha aahe|bharayche|bharaychay|dyaycha|dyayche|dyaychay|dyaycha aahe|bharvanu|bharvanu che|aapvanu|aapvanu che|chukavvanu",
  "देना है|देने है|देने हैं|देनी है|देना पड़ेगा|देना बाकी|भरना है|भरने है|भरने हैं|भरना पड़ेगा|भरना बाकी|चुकाना है|बाकी है|नहीं दिया|नहीं भरा",
  "भरायचं|भरायचा|भरायची|भरायचे|द्यायचं|द्यायचा|द्यायची|द्यायचे|बाकी आहे|दिलं नाही|भरलं नाही",
  "ભરવાનું|ભરવાનો|ભરવાના|આપવાનું|આપવાનો|આપવાના|ચૂકવવાનું|ચૂકવવાનો|ચૂકવવાના|બાકી છે|નથી આપ્યું|નથી ભર્યું",
);

/** Paid, or bought and paid: "petrol bharwaya", "gas cylinder 1900 ka aaya". */
export const PAID_OUT = list(
  "diya|diye|de diya|de diye|bhara|bhare|bhar diya|chukaya|chukaye|paid|gave|spent|gaya|gaye|laga|lage|kharcha|kharch|aaya|liya|laya|bharwaya|bharvaya|mangwaya|mangaya|karwaya|karvaya|lagaya|cost|costs",
  "दिया|दिए|दे दिया|दे दिए|भरा|भरे|भर दिया|चुकाया|गया|गए|लगा|लगे|खर्च|खर्चा|आया|लिया|भरवाया|मंगवाया|करवाया|दिलं|दिले|दिला|भरलं|भरले|भरला|गेले|लागले|आलं|आणलं|केलं",
  "આપ્યું|આપ્યા|આપી દીધા|ભર્યું|ભર્યા|ભરી દીધું|ચૂકવ્યું|ચૂકવ્યા|ગયા|લાગ્યા|ખર્ચ|આવ્યો|આવ્યું|લીધું|કરાવ્યું|aapya|apya|bharyu|bharya",
);
export const MALIK = /^(malik|maalik|मालिक|मालक\S*|માલિક\S*)$/;
export const MAKAN = /^(makan|makaan|ghar|dukan|dukaan|shop|मकान|घर|दुकान|જગ્યાના|મકાન|દુકાન)$/;

/** Asks how much or when, not only whether. */
export const HOW_OR_WHEN = list(
  "kitna|kitne|kitni|kab|kab kab|how much|how many|when|what|last|total|hisab|hisaab|kharcha|kharch|dikhao|batao|show",
  "कितना|कितने|कितनी|कब|कुल|हिसाब|खर्चा|खर्च|दिखाओ|बताओ|किती|कधी|केव्हा|एकूण|हिशोब|दाखवा|सांगा|કેટલું|કેટલા|કેટલો|કેટલી|ક્યારે|કુલ|હિસાબ|ખર્ચ|ખર્ચો|બતાવો|કહો",
  "kiti|kadhi|kevha|ketla|ketlu|ketlo|kyare",
);

/** Words that make "chai pani" money gone, not tea and water on a shelf. */
export const MONEY_WENT = /^(bhar\w*|diya|diye|भर\S*|दिया|दिए|दिले|ભર\S*|આપ્યા|kharch\w*|gaya|gaye|gya|laga|lage|spent|expense|expenses|खर्च\S*|गया|गए|गये|लगा|लगे|गेले|गेला|ખર્ચ\S*|ગયા|ગયો|લાગ્યા)$/;
export const CHAI = /^(chai|chaha|tea|चाय|चहा|ચા)$/;
export const PANI = /^(pani|paani|nashta|nashte|nasta|naste|नाश्ते|पानी|पाणी|नाश्ता|પાણી|નાસ્તો|નાસ્તા)$/;

/** The same kind of expense, whatever words it was written in. */
export function about(what: string, a: About, says: (text: string) => Says): boolean {
  return a.kind ? kindOf(says(what)) === a.kind : what.toLowerCase() === a.name?.toLowerCase();
}
