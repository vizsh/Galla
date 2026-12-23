/* What shop owners say, by intent, in English, Hinglish, Hindi, Marathi and Gujarati.
   Phrases are "|"-separated; words in a phrase must appear in order (small gaps allowed).
   A trailing * matches a word stem: "bech*" matches bechi, becha, bech diya. */
import { normalize } from "./text.ts";
import type { LangCode, UnitId } from "../data/types.ts";

export type Area =
  | "sales"
  | "stock"
  | "payments"
  | "customers"
  | "udhaar"
  | "price"
  | "order"
  | "briefing"
  | "why"
  | "help"
  | "greet"
  | "thanks"
  | "smalltalk"
  | "limits"
  | "language"
  | "speed"
  | "voice"
  | "season"
  | "close"
  | "undo"
  | "expense";

const P = (...parts: string[]) => parts.join("|").split("|").map((s) => s.trim()).filter(Boolean);
/** A word set in the same form as tokens: no nukta dots, one nasal sign. */
const S = (...parts: string[]) => new Set(P(...parts).map((w) => (w === "₹" ? w : normalize(w))));

export const AREA_CUES: Record<Area, string[]> = {
  sales: P(
    "sale|sales|sold|revenue|turnover|earning|earnings|income|takings|business|collection|how much did i make|how much did we make",
    "bikri|bikree|bika|biki|bike|bikaa|bikta|bikti|bikte|bik raha|bik rahi|bik rahe|bech*|dhanda|dhandha|galla|gala|kamai|kamaai|kamaya|aamdani|sale hui|sale hua|kitna kamaya|kitna bana|becha|dhandhe",
    "बिक्री|बिका|बिकी|बिके|बिकता|बिकती|बिक रहा|बिक रही|बिक रहे|बेच*|सेल|धंधा|धंधे|कमाई|कमाया|गल्ला|आमदनी|बिजनेस",
    "विक्री|विकल*|विकले|विकली|विकला|विकत|विकतं|विकते|विकतो|विकलं जातं|धंदा|वकरा|उत्पन्न|vikri|vikla|vikle|vikli|dhanda|vakra",
    "વેચાણ|વેચ*|વેચાયું|વેચાયા|ધંધો|ધંધા|કમાણી|વકરો|ગલ્લો|vechan|vechayu|vechaya|vechai|dhandho|kamani|vakro",
  ),
  stock: P(
    "stock|left|remaining|remain|inventory|shelf|in stock|out of stock|run out|ran out|running out|running low|finish*|restock|reorder|low stock|how many do i have|how much do i have|do we have|do i have|have we got|is there|are there|enough",
    "bacha|bache|bachi|bachaa|bacha hua|maal|saman|saamaan|khatam|khatm|khtm|khallas|stock me|stock mein|pada hai|pade hai|padi hai",
    "स्टॉक|बचा|बचे|बची|माल|सामान|खत्म|खतम|पड़ा है",
    "शिल्लक|संपला|संपली|संपले|संपलं|संपत|संपणार|उरला|उरले|उरली|उरलं|उरलाय|उरलेत|उरलंय|आहे का|साठा|shillak|sampla|sampli|sample|sampat|urla|urle|urli",
    "સ્ટોક|માલ|ખલાસ|ખતમ|ખૂટ*|વધ્યું|વધ્યા|વધી|બચ્યું|બચ્યા|બચી|ખૂટે|પૂરું|ઓછું|ઓછી|ઓછો|ઓછા|khalas|khatam|khute|vadhyu|bachyu|bachya|ochhu|ochhi",
  ),
  payments: P(
    "payment|payments|upi|gpay|google pay|phonepe|phone pe|paytm|bhim|online payment|transfer|transferred|transaction|transactions|credited|qr|scanner|sent me|someone sent|money come in|online",
    "paise aaye|paisa aaya|online aaya|online aaye|bheja|bheje|bheja hai",
    "पेमेंट|यूपीआई|ऑनलाइन|ट्रांजैक्शन|पैसे आए|पैसा आया|फोनपे|पेटीएम|गूगल पे|जीपे|भेजा|भेजे",
    "यूपीआय|ऑनलाईन|पैसे आले|व्यवहार|पाठवले|पाठवलेत",
    "પેમેન્ટ|યુપીઆઈ|ઓનલાઇન|પૈસા આવ્યા|ટ્રાન્ઝેક્શન|મોકલ્યા|મોકલ્યું",
  ),
  customers: P(
    "customer|customers|regular|regulars|household|households|buyer|buyers|visit|visits|visited|loyal|stopped coming|not coming|havent come|hasnt come|not been|come in a while|not seen",
    "grahak|graahak|nahi aaya|nahi aaye|nahi aayi|nahi aa rahe|nahi aa raha|aana band|aate nahi|aaye nahi|gayab|purane customer",
    "ग्राहक|कस्टमर|रेगुलर|आना बंद|आते नहीं|गायब",
    "गिऱ्हाईक*|ग्राहक|येणे बंद|येत नाही|येत नाहीत|यायचं बंद|यायची थांबली|ale nahi|yet nahi",
    "ગ્રાહક*|ઘરાક*|આવતા નથી|નથી આવતા|આવતા બંધ|aavya nathi|aavta nathi|nathi aavta",
  ),
  udhaar: P(
    "udhaar|udhar|udhari|udaar|udhaari|credit|owe|owes|owed|due|dues|outstanding|khata|khaata|tab|borrowed|lend|lent",
    "dena hai|dene hai|lena hai|lene hai|paise dene|khate me|khate mein|udhaari",
    "उधार|उधारी|खाता|खाते|देना है|देने हैं|लेना है",
    "थकबाकी|देणे|येणे बाकी|उधारीचे|उधारीवर|खात्यात|खात्यावर",
    "ઉધાર|ઉધારી|ખાતું|ખાતામાં|લેણું|લેણા|દેવું|udhaari|lenu",
  ),
  price: P(
    "price|prices|rate|rates|cost|costs|mrp|charge for|sell for|selling price",
    "bhav|bhaav|daam|kimat|keemat|kitne ka|kitne ki|kitne ke|kitne mein|kitne me|kitne rupaye|kaise diya|kaise di|kaise diye|kya lagaya",
    "दाम|भाव|कीमत|रेट|प्राइस|एमआरपी|कितने का|कितने की|कितने में|कैसे दिया|कैसे दी",
    "किंमत|दर|कितीला|कितीचा|कितीची|कितीचे|किती रुपये|kimmat|kitila",
    "ભાવ|કિંમત|રેટ|કેટલાનું|કેટલાના|કેટલાની|કેટલાનો|કેટલામાં|કેટલા રૂપિયા|ketlanu|ketla nu|ketlani|ketlano",
  ),
  order: P(
    "packing list|pack this|pack it|make the bill|make a bill|customer order|whatsapp order|new order|this order|order came|order aaya|got an order",
    "packing|pack karo|pack kar do|bill banao|bill bana do|bhej dena|bhej do|bhejna|de dena|dedena|chahiye|chaiye|order aaya|order hai",
    "ऑर्डर आया|पैक|पैकिंग|बिल बनाओ|भेज देना|भेज दो|चाहिए|दे देना",
    "ऑर्डर आली|ऑर्डर आला|पॅक|पॅकिंग|बिल बनवा|पाठवा|पाठवून द्या|पाहिजे|हवे|हवा|हवी|pahije|pathva",
    "ઓર્ડર આવ્યો|પેક|પેકિંગ|બિલ બનાવો|મોકલો|મોકલી દો|જોઈએ|જોઇએ|joie|joiye|moklo",
  ),
  briefing: P(
    "briefing|brief me|summary|daily report|morning report|report|todays plan|plan for today|what should i do|what needs me|what do i need to do|priorities|decisions|anything important|what is important|whats important|update me|anything i should|should i know|anything new|my attention|needs attention|needs my attention|what is urgent|whats urgent",
    "aaj kya karna|aaj kya kya karna|kya karna hai|aaj ka plan|aaj ke kaam|faisle|faisla|zaroori|jaruri|important kya|kya dhyan|subah ki report|aaj ki report",
    "आज क्या करना|आज क्या क्या करना|क्या करना है|आज के काम|ब्रीफिंग|रिपोर्ट|सारांश|ज़रूरी|जरूरी|फैसले|आज का प्लान",
    "आज काय करायचे|आज काय करायचं|काय करायचे|काय करायचं|काय काय करायचं|अहवाल|महत्त्वाचे|महत्वाचे|आजचे काम|aaj kay karaycha",
    "આજે શું કરવાનું|શું કરવાનું|શું શું કરવાનું|બ્રીફિંગ|રિપોર્ટ|અગત્યનું|મહત્વનું|આજનું કામ|aaje su karvanu",
  ),
  why: P(
    "why|reason|explain|how come|how do you know|how did you get|where did you get|kyun|kyu|kyon|kis wajah|wajah|kaise pata|kaise nikala|kahan se aaya ye|kem|karan",
    "क्यों|क्यूं|वजह|कारण|कैसे पता|कैसे निकाला|कशामुळे|कसं काढलं|कसे काढले|कसं कळलं|કેમ|શા માટે|કારણ|કેવી રીતે કાઢ્યું|કેવી રીતે ખબર",
  ),
  help: P(
    "help|what can you do|how to use|how do i use|features|what all can you do|guide me",
    "madad|sahayata|kya kar sakte|kya kya kar|kaise use|kya karte ho",
    "मदद|सहायता|क्या कर सकते|क्या-क्या कर",
    "मदत|काय करू शकता|काय करू शकतोस|काय करू शकतेस|काय काय करू|काय काय करता",
    "મદદ|શું કરી શકો|શું કરી શકે|શું શું કરી|madad karo",
  ),
  greet: P(
    "hello|hi|hey|hii|helo|namaste|namaskar|namaskaar|ram ram|jai shri krishna|jai shree krishna|jai jinendra|salaam|salam|assalamualaikum|good morning|good evening|good afternoon|kem cho|sat sri akal",
    "नमस्ते|नमस्कार|राम राम|जय श्री कृष्ण|सुप्रभात|शुभ प्रभात|નમસ્તે|કેમ છો|જય શ્રી કૃષ્ણ|શુભ સવાર",
  ),
  thanks: P(
    "thanks|thank you|thankyou|thank u|thx|dhanyavaad|dhanyawad|dhanyavad|shukriya|aabhar|abhar|badhiya|bahut badhiya|great|nice|awesome|mast|chhan",
    "धन्यवाद|शुक्रिया|आभार|बढ़िया|बढिया|मस्त|छान|ધન્યવાદ|આભાર|સરસ|મસ્ત",
  ),
  smalltalk: P(
    "how are you|who are you|what are you|your name|are you a robot|are you human|are you ai|tell me a joke|joke",
    "kaise ho|kaisa hai|kya haal|kaun ho|tum kaun|aap kaun|naam kya|kaun hai tu",
    "कैसे हो|क्या हाल|कौन हो|तुम्हारा नाम|आप कौन",
    "कसा आहेस|कसे आहात|तू कोण|कोण आहेस|तुमचे नाव",
    "તમે કોણ|તમારું નામ|કેમ છે|તું કોણ",
  ),
  limits: P(
    "loan|loans|interest rate|emi|tax|taxes|income tax|tax return|gst|itr|safe for a child|safe for my|safe for a|good for a baby|good for a child|good for my|for my baby|side effect|side effects|for fever|for a cough|which medicine|medicine for|what medicine|dose|prescription|doctor|lawyer|legal|court|police|invest|investment|share market|stock market|shares|mutual fund|crypto|bitcoin|lottery|betting|gambling",
    "karza|karz|karja|byaaj|byaj|kaunsi dawai|kaun si dawai|konsi dawai|dawai batao|dawai do|bukhar ki|kaunsi goli|gst kaise|tax kaise|vakil|satta|sharemarket",
    "लोन|कर्ज़|कर्ज|ब्याज|इनकम टैक्स|टैक्स|जीएसटी|कौन सी दवा|कौनसी दवा|दवाई बताओ|दवा दूं|बुखार की|डॉक्टर|वकील|कोर्ट|पुलिस|निवेश|शेयर|शेयर बाजार|म्युचुअल|क्रिप्टो|लॉटरी|सट्टा",
    "व्याज|कर्ज|कर्जा|गुंतवणूक|कोणते औषध|कोणतं औषध|कोणती गोळी|औषध सांगा|वकील|शेअर",
    "લોન|વ્યાજ|ટેક્સ|જીએસટી|કઈ દવા|દવા કહો|ડોક્ટર|વકીલ|રોકાણ|શેર|લોટરી|સટ્ટો",
  ),
  language: P(
    "language|speak in|talk in|reply in|answer in|switch to|in english|in hindi|in marathi|in gujarati|bhasha|mein bolo|me bolo|mein baat|me baat|mein jawab",
    "भाषा|में बोलो|में बात|में जवाब|मध्ये बोला|मध्ये बोल|भाषा बदला|મા બોલો|માં બોલો|ભાષા|ભાષા બદલો",
  ),
  speed: P(
    "slow|slower|slowly|speak slow|fast|faster|quickly|speed|dheere|dhire|aaram se|jaldi bolo|tez bolo|fatafat",
    "धीरे|आराम से|तेज़ बोलो|तेज बोलो|जल्दी बोलो|हळू|सावकाश|लवकर बोला|पटपट|ધીમે|ધીરે|ઝડપથી|જલદી બોલો",
  ),
  voice: P(
    "mute|unmute|voice|voice off|voice on|stop speaking|dont speak|don't speak|speak replies|awaaz|awaz|awaaz band|awaz band|chup|bolna band|awaaz chalu",
    "आवाज|आवाज बंद|बोलना बंद|चुप|आवाज़ चालू|बोलू नको|आवाज बंद करा|અવાજ બંધ|બોલવાનું બંધ|અવાજ|અવાજ ચાલુ",
  ),
  close: P(
    "close the day|close my day|closing note|day close|day end|end of day|closing cash|cash count|counted cash|cash counted|counted the cash|cash in the box|cash box|cash in hand|closing the shop|closing time",
    "dukaan band kar|cash gina|cash gine|cash ginaa|gine cash|cash hai galle|galle me|galle mein|dukaan band|dukan band|band kar raha|aaj ka cash|din band|hisaab band|closing",
    "कैश गिना|गल्ले में|दुकान बंद|आज का कैश|नकद गिना|हिसाब बंद|दिन बंद|दुकान बंद कर|क्लोजिंग",
    "रोख मोजली|रोख मोजून|गल्ल्यात|आजची रोख|दुकान बंद|दुकान बंद करतो*|हिशोब बंद|कॅश मोजली|gallyat|rokh",
    "રોકડ ગણી|ગલ્લામાં|આજની રોકડ|દુકાન બંધ|હિસાબ બંધ|કેશ ગણ્યા|gallama|rokad gani",
  ),
  undo: P(
    "undo|undo that|undo last|take it back|take that back|revert|delete last|delete that|delete it|remove last|remove that|remove it|last entry|that was wrong|that is wrong|wrong entry|my mistake",
    "hata do|hatao|hata de|mita do|mitao|mita de|galat likha|galat likh|galat entry|galat ho gaya|galti se likh|wapas lo|wapas le lo|cancel karo woh|last entry hatao|pichhli entry",
    "हटा दो|हटाओ|मिटा दो|मिटाओ|वापस लो|वापस ले लो|गलत लिखा|गलत लिख|गलत एंट्री|गलत हो गया|पिछली एंट्री",
    "काढून टाक*|पुसून टाक*|खोडून टाक*|चुकलं|चुकले|चूक झाली|शेवटची नोंद|चुकीची नोंद|चुकीचं लिहिलं|चुकीचे लिहिले|पुसून टाका|मागे घ्या",
    "કાઢી નાખો|રદ કરો|છેલ્લી નોંધ|છેલ્લી એન્ટ્રી|પાછી લો|ભૂલ થઈ|ખોટું લખ્યું|ખોટી નોંધ|પાછું લો|ભૂંસી નાખો",
  ),
  expense: P(
    "expense|expenses|spent|spend|spending|light bill|electricity bill|power bill|shop rent|rent paid|paid rent|salary|petrol|tempo|transport",
    "kharcha|kharche|kharch|bijli bill|bijli ka bill|kiraya|bhada|majdoori|mazdoori|hamali|tankhwah|pagaar",
    "खर्च|खर्चा|खर्चे|ख़र्च|ख़र्चा|बिजली का बिल|बिजली बिल|लाइट बिल|किराया|भाड़ा|मजदूरी|हमाली|तनख्वाह|पगार|पेट्रोल|टेम्पो",
    "भाडे|भाडं|वीज बिल|लाईट बिल|विजेचे बिल|मजुरी|खर्च झाला|kharch zala|bhade",
    "ખર્ચ|ખર્ચો|ખર્ચા|લાઇટ બિલ|લાઈટ બિલ|વીજળી બિલ|ભાડું|મજૂરી|પગાર|પેટ્રોલ|kharcho|bhadu",
  ),
  season: P(
    "festival|festivals|festive|season|seasonal|tyohar|tyohaar|त्योहार|त्यौहार|सण|सणा|सणाची|सणासाठी|सणासुदी|તહેવાર|તહેવારની|તહેવારો|મોસમ",
  ),
};

/* Sub-intent cues, checked once the area is known. */
export const CUES = {
  reorder: P(
    "order|reorder|purchase|buy|restock|salesman|distributor|supplier|wholesaler|indent|what to order|what should i order|order list",
    "mangana|mangwana|mangvana|mangau|mangaun|mangwau|mangao|mangwao|manga*|mangwa*|kharidna|kharidu|kharid*|order list|kya laun|kya lau|kya lena hai|kya laana hai|kya lana hai|list bana*|list nikal*",
    "मंगा*|मंगवा*|ऑर्डर|खरीद*|सेल्समैन|डिस्ट्रीब्यूटर|क्या लाना है|क्या लेना है|लिस्ट बना*|लिस्ट निकाल*",
    "मागव*|मागवायचे|मागवू|ऑर्डर|काय घ्यायचं|काय घ्यायचे|यादी बनव*|यादी कर*|खरेदी|सेल्समन|magav*|magvaycha|kharedi",
    "મંગાવ*|ઓર્ડર|શું લેવાનું|યાદી બનાવ*|ખરીદ*|સેલ્સમેન|mangav*",
    "bake|make tomorrow|kitna banana|kitne banana|kya banana|kya banaye|kitna banau|kitne banau|kitne banaye|kitna banaye|kitne banayein|banana hai|बनाना|बनाऊ|बनाएं|बनवाना|बनवायचे|बनवायचं|बनवायचा|बनवू|બનાવવું|બનાવવાનું|બનાવું|banavanu",
  ),
  low: P(
    "low|running out|run out|about to run out|will finish|finishing|short|shortage|about to finish|out soon|going to finish|less stock|kam stock",
    "khatam hone|khatam hoga|khatam hogi|khatm hone|khatam hone wala|khatam hone ko|kam hai|kam ho|kam bacha|kami hai|kam pad|kami",
    "खत्म होने|खत्म होगा|कम है|कम हो|कम बचा|कमी है|कम पड़|कमी",
    "संपत आल*|संपणार|संपायला|कमी आहे|कमी आहेत|कमी झाल*|संपत आहे|sampnar|sampat aal*",
    "ખૂટવા|ખૂટશે|ઓછું|ઓછા|ઓછો|ઓછી|ખલાસ થવા*|ખલાસ થશે|ખતમ થવા*|ખતમ થશે|પૂરું થવા*|ochhu|khutse",
  ),
  soldout: P(
    "sold out|all sold|fully sold|out of stock|finished|is over|are over|ran out|run out of|got over|none left|nothing left|no more|all gone",
    "khatam ho gaya|khatam ho gayi|khatam ho gaye|khatam ho gya|khatm ho gaya|khatam hai|nahi bacha|nahi bachi|nahi bache|khatam|khatm|khallas",
    "खत्म हो गया|खत्म हो गई|खत्म हो गए|खत्म है|खत्म|खतम|नहीं बचा|नहीं बची|नहीं बचे|उरलं नाही|उरला नाही|उरली नाही|उरले नाही*",
    "संपला|संपली|संपले|संपलं|संपलंय|संपलाय|संपलीय|संपलेत|संपून गेल*|शिल्लक नाही|sampla|sampli|sample",
    "ખલાસ|ખતમ|પતી ગયું|પતી ગઈ|પૂરું થઈ ગયું|નથી બચ્યું|નથી બચી|નથી બચ્યા|નથી બચ્યો|નથી રહ્યું|khalas|khatam",
  ),
  purchase: P(
    "received|got|came in|came|delivered|delivery came|arrived|got delivered|bought|purchased|restocked|stock came|we got|to stock|to the stock|in stock now",
    "aaya|aayi|aaye|aa gaya|aa gaye|aa gayi|maal aaya|delivery aayi|kharida|kharide|mila|mile|liya supplier",
    "आया|आई|आए|आ गया|आ गए|आ गई|माल आया|मिला|मिले|खरीदा|खरीदे",
    "आला|आली|आले|माल आला|घेतला|घेतले|मिळाला|मिळाले",
    "આવ્યો|આવ્યા|આવી|આવ્યું|માલ આવ્યો|મળ્યું|મળ્યા|ખરીદ્યો|ખરીદ્યા|aavyo|aavya",
  ),
  count: P(
    "counted|count is|only|just|left|remaining|on the shelf|on shelf|in stock|set stock",
    "bacha hai|bache hain|bachi hai|bacha h|bache h|bacha|bache|bachi|gine|gina|ginti|sirf|bas|stock hai",
    "बचा है|बचे हैं|बची है|बचा|बचे|बची|गिने|गिना|गिनती|सिर्फ|केवल",
    "शिल्लक|उरले|उरला|उरली|उरलेत|उरलं|मोजले|मोजला|मोजली|फक्त|shillak|urle",
    "બચ્યા|બચ્યું|બચી|વધ્યા|વધ્યું|ગણ્યા|ગણ્યું|ફક્ત|માત્ર|bachya|vadhya",
  ),
  asked: P(
    "asked for|asking for|people wanted|customers wanted|wanted|demand for|came for",
    "maang rahe|mang rahe|maang raha|mang raha|maang rahi|mang rahi|maanga|manga tha|maangne aaya|mangne aaya|maangne aaye|pooch rahe|puch rahe|pooch raha|puch raha|pooch rahi|puch rahi|poocha|dimaand|demand",
    "माँगने आया|मांगने आया|माँगने आए|मांगने आए|माँगने आई|मांगने आई|पूछने आया|पूछने आए|पूछने आई|मांग रहे|माँग रहे|मांग रहा|माँग रहा|मांग रही|माँग रही|माँगा|मांगा|पूछ रहे|पूछ रहा|पूछ रही|पूछा|डिमांड",
    "मागत होते|मागत होता|मागत होती|मागत होतं|मागितले|मागितला|मागितलं|विचारत होते|विचारत होता|विचारत होतं|विचारले|magat hote|magat hota|vicharat",
    "માંગતા હતા|માગતા હતા|માંગતો હતો|માગતો હતો|માંગતી હતી|માંગતું હતું|માંગ્યું|માગ્યું|પૂછતા હતા|પૂછતો હતો|પૂછ્યું|mangta hata|mangto hato|puchhta",
  ),
  /** "Baaki": owed when a person is named, left on the shelf when an item is. */
  due: P("baaki|baki|bakaya|pending|unpaid|बाकी|बकाया|બાકી|बाकी आहे"),
  /** "Hisaab": a person's account, or the shop's takings. */
  account: P("hisaab|hisab|balance|account|हिसाब|हिशोब|हिशेब|खातं|હિસાબ|ખાતું|hishob"),
  got: P("got|received|collected|recovered|mile|mila|mil gaye|aaye|vasool|wasool|मिले|मिला|मिल गए|वसूल|मिळाले|मिळाला|मिळाली|મળ્યા|મળ્યું|વસૂલ|malya"),
  /** Clear wish to change something, even before the new value is said. */
  setHard: P("change|update|badal*|बदल*|બદલ*|new price|naya rate|नया रेट|नवीन दर|નવો ભાવ"),
  howMuchIs: P("how much is|how much are|how much for|how much does"),
  stillThere: P("left|there|remaining|in stock|on the shelf|available|bacha|bache|bachi"),
  /** Festivals a shop type may not have on its list. */
  festival: P(
    "holi|diwali|eid|ramzan|ramadan|rakhi|ganpati|ganesh|navratri|dussehra|christmas|sankranti|onam|pongal|lohri|baisakhi|ugadi|gudi padwa|karva chauth|chhath|janmashtami|new year",
    "होली|दिवाली|दिवाळी|ईद|रमजान|राखी|गणपति|गणपती|गणेश|नवरात्रि|नवरात्री|दशहरा|दसरा|क्रिसमस|संक्रांति|गुढीपाडवा|छठ|जन्माष्टमी|होळी",
    "હોળી|દિવાળી|ઈદ|રાખડી|ગણપતિ|નવરાત્રિ|દશેરા|ક્રિસમસ|ઉત્તરાયણ|જન્માષ્ટમી",
  ),
  prepare: P("ke liye|for the|for|taiyari|tayyari|prep|prepare|stock up|के लिए|तैयारी|साठी|तयारी|માટે|તૈયારી"),
  cash: P("cash|nakad|naqad|rokad|rokda|कैश|नकद|नक़द|रोकड़|रोख|कॅश|રોકડ|રોકડા|કેશ"),
  sold: P(
    "sold|sell|selling",
    "becha|bechi|beche|bech diya|bech diye|bech di|becha hai|bika|biki|bike|bikey|nikla|nikle|gaya|gaye",
    "बेचा|बेची|बेचे|बेच दिया|बेच दिए|बेच दी|बिका|बिकी|बिके",
    "विकला|विकली|विकले|विकून|vikla|vikli",
    "વેચ્યું|વેચ્યા|વેચી|વેચાયું|વેચાયા|vechyu|vechya",
  ),
  top: P(
    "top|best|most|best seller|best sellers|bestseller|fast moving|fastest|highest|selling the most|sells the most|sell the most|sold the most|biggest",
    "sabse zyada|sabse jyada|sabse jada|sabse acha|zyada bik*|jyada bik*|kya zyada|kaunsa zyada|top item",
    "सबसे ज्यादा|सबसे ज़्यादा|सबसे अधिक|ज्यादा बिक",
    "सर्वात जास्त|सगळ्यात जास्त|जास्त विक|sarvat jast",
    "સૌથી વધુ|સૌથી વધારે|વધુ વેચ|sauthi vadhu",
  ),
  slow: P(
    "slow moving|slow|just sit|sitting on|sit on the shelf|collecting dust|gathering dust|not selling|not moving|isnt selling|arent selling|isnt moving|arent moving|doesnt sell|dont sell|not sold|dead stock|slowest|least|lowest|stuck stock",
    "nahi bik*|bik nahi|kam bik*|sabse kam|pada hua|pade hue|pada rehta|dead stock",
    "नहीं बिक*|बिक नहीं|कम बिक*|सबसे कम|पड़ा हुआ|पड़े हुए",
    "विकत नाही|विकलं जात नाही|विकला जात नाही|विकले जात नाही|विकला नाही|सर्वात कमी|सगळ्यात कमी|पडून आहे|पडून",
    "વેચાતું નથી|વેચાતો નથી|વેચાતી નથી|વેચાતા નથી|નથી વેચાત*|સૌથી ઓછું|પડ્યું છે|પડી રહ્યું",
  ),
  compare: P(
    "compare|comparison|compared|doing better|doing worse|vs|versus|than last|than yesterday|better than|worse than|growth|grew|up or down|better or worse|difference",
    "pichhle hafte se|pichle hafte se|last week se|kal se|pehle se|mukable|muqable|mukabale|behtar|behter|mahine se|hafte se|badha|badhi|ghata|ghati|kam hua|zyada hua|farak|fark|tulna",
    "पिछले हफ्ते से|पिछले महीने से|महीने से|हफ्ते से|कल से|मुकाबले|बेहतर|तुलना|बढ़ा|बढ़ी|घटा|घटी|कम हुआ|ज्यादा हुआ|फर्क|फ़र्क",
    "तुलना|तुलनेत|वाढ|वाढली|घट|घटली|फरक|मागच्या आठवड्यापेक्षा|आठवड्यापेक्षा|कालपेक्षा|महिन्यापेक्षा|आठवड्याशी|तुलनेने",
    "કાલ કરતાં|કાલ કરતા|કાલથી સાર*|સરખામણી|સરખાવ*|તુલના|ઘટ્યું|ફરક|અઠવાડિયા કરતાં|અઠવાડિયા કરતા|ગઈકાલ કરતાં|મહિના કરતાં",
  ),
  check: P(
    "safe|fake|fraud|scam|genuine|real|check|verify|suspicious|doubt|trust|legit|sent by mistake|by mistake|mistake|cash back|return the money|refund|is it ok|is this ok|is it fine|ok or not|suspicion",
    "sahi hai|theek hai|thik hai|galat|gadbad|jhol|nakli|farzi|asli|nakli|dhokha|dhoka|galti se|galti|wapas|vapas|wapis|shak|bharosa|sach hai",
    "सुरक्षित|सही है|ठीक है|गलत|गड़बड़|असली|नकली|फर्जी|फ्रॉड|धोखा|गलती से|वापस|शक|भरोसा",
    "सुरक्षित|खरा|खरं|खरे|चुकीचं|चुकीचे|खोटा|खोटं|बनावट|फसवणूक|चुकून|परत|शंका|संशय*|बरोबर",
    "સુરક્ષિત|સાચું|સાચા|સાચો|ખોટું|ખોટા|નકલી|છેતરપિંડી|ફ્રોડ|ભૂલથી|પાછા|શંકા*|બરાબર|ગરબડ",
  ),
  cashBack: P(
    "cash back|cash in return|wants cash|return the money|give back|refund|sent by mistake|by mistake|send back",
    "wapas|vapas|wapis|galti se|lauta|lautao|cash do|cash de do|cash wapas",
    "वापस|गलती से|लौटा|कैश वापस",
    "परत|चुकून|परत द्या",
    "પાછા|ભૂલથી|પરત",
  ),
  lapsed: P(
    "stopped|stopped coming|missing|not coming|havent come|hasnt come|have not come|has not come|not been|havent seen|lost|slipping|away|inactive|quiet|gone quiet|absent|didnt come|come in a while",
    "nahi aaya|nahi aaye|nahi aayi|nahi aa rahe|nahi aa raha|nahi aa rahi|nahi aate|nahi aata|dikh nahi|nahi dikh*|aana band|aate nahi|gayab|chhod diya|chhod gaye|kho gaye|dikhe nahi|dikha nahi",
    "नहीं आया|नहीं आए|नहीं आई|नहीं आ रहे|नहीं आ रहा|नहीं आते|आना बंद|आते नहीं|गायब|छोड़ दिया|दिखे नहीं",
    "आले नाही*|आला नाही|आली नाही*|येणे बंद|येत नाही*|यायचं बंद|यायची बंद|यायची थांबल*|यायचे थांबल*|गायब|दिसले नाहीत",
    "આવ્યા નથી|આવ્યો નથી|આવી નથી|આવતા નથી|નથી આવતા|નથી આવતો|નથી આવતી|નથી આવતું|નથી આવ્યા|નથી આવ્યો|આવતા બંધ|આવવાનું બંધ|ગાયબ|દેખાયા નથી",
  ),
  info: P(
    "usually|usual|normally|pick up|buys|buy|history|last time|last visit|last come|come recently|been in|seen|visited|when did|details|profile|about|tell me about",
    "kya leta|kya leti|kya lete|kya kharid*|kab aaya|kab aaye|kab aayi|kab aaya tha|dikh nahi|nahi dikh*|kitni baar|ke baare|ke bare|details|kaisa grahak",
    "क्या लेते|क्या लेता|क्या लेती|कब आए|कब आया|कब आई|कब आईं|कब आती|आखिरी बार|कितनी बार|के बारे में",
    "काय घेतात|काय घेतो|काय घेते|कधी आले|कधी आला|कधी आली|कधी आल्या|किती वेळा|विषयी|बद्दल|यांच्याबद्दल|याच्याबद्दल|हिच्याबद्दल",
    "શું લે છે|ક્યારે આવ્યા|ક્યારે આવ્યો|ક્યારે આવી|કેટલી વાર|વિશે",
  ),
  topCustomers: P(
    "best customer|best customers|good customers|top customer|top customers|biggest customer|biggest customers|who buys the most|most loyal",
    "sabse bada grahak|sabse bade grahak|sabse acche grahak|sabse acche customer|sabse achhe customer|sabse achhe grahak|sabse bade customer|sabse zyada kharid*|top grahak",
    "सबसे बड़े ग्राहक|सबसे अच्छे ग्राहक|सबसे बड़ा ग्राहक|सबसे ज्यादा खरीद",
    "मोठे ग्राहक|चांगले ग्राहक|चांगली गिऱ्हाईक*|मोठं गिऱ्हाईक|सर्वात जास्त खरेदी",
    "સૌથી મોટા ગ્રાહક|સૌથી સારા ગ્રાહક|સૌથી વધુ ખરીદી",
  ),
  remind: P(
    "remind|reminder|message|send a message|write a message|draft|text him|text her|whatsapp him|whatsapp her|ask for the money|ask him to pay",
    "yaad dila*|yaad dilao|bolo paise|bol do paise|kaho paise|paise mangna|paise mang*|reminder bhejo|message bhejo|message likho|msg|tagada|takaza|bolo dene|paise maango|maang lo",
    "याद दिला*|याद दिलाओ|बोलो पैसे|कहो पैसे|रिमाइंडर|मैसेज|संदेश|तगादा|तकाज़ा|पैसे मांगो",
    "आठवण|आठवण करून|मेसेज|संदेश|पैसे मागा",
    "યાદ|યાદ કરાવો|રિમાઇન્ડર|મેસેજ|સંદેશ|ઉઘરાણી|પૈસા માગો",
  ),
  paid: P(
    "paid|paid back|returned|repaid|cleared|settled|gave back|deposited|has paid|have paid",
    "diye|de diye|de diya|de gaye|de gaya|jama|jama kiya|jama kar|chukaya|chuka diya|wapas kiya|lauta diya|cash diya|bhar diya",
    "दिए|दे दिए|दे दिया|दे गए|जमा|जमा किए|जमा कर|चुकाए|चुका दिए|लौटाए|लौटा दिए|भर दिए",
    "दिले|दिला|दिली|परत केले|जमा केले|भरले|फेडले|chukte",
    "આપ્યા|આપ્યાં|આપી ગયા|આપી દીધા|આપ્યું|જમા|જમા કર્યા|ચૂકવ્યા|ચૂકવી દીધા|પાછા આપ્યા|aapya|chukavya",
  ),
  add: P(
    "add|write|note|put|record|log|on credit|on his account|on her account|on the tab|took on credit|took|lent|loaned",
    "likho|likh do|likh lo|likhna|chadha do|chadhao|chadha|daal do|daalo|note karo|note kar|khate me|khate mein|le gaya|le gayi|le gaye|liya",
    "लिखो|लिख दो|लिख लो|चढ़ा दो|चढ़ाओ|डाल दो|नोट करो|खाते में|ले गया|ले गई|ले गए",
    "लिहा|लिहून ठेवा|टाका|नोंद|खात्यावर|घेऊन गेले|घेऊन गेला|liha",
    "લખો|લખી દો|ઉમેરો|નોંધ|ખાતામાં|લઈ ગયા|લઈ ગયો|lakho",
  ),
  set: P(
    "change|set|update|make it|make|increase|decrease|raise|lower|new price|change to",
    "badlo|badal*|badal do|kar do|kar de|kardo|karo|rakho|rakh do|badhao|badha do|ghatao|ghata do|naya rate",
    "बदलो|बदल*|कर दो|कर दे|करो|रखो|रख दो|बढ़ाओ|घटाओ|नया रेट",
    "बदला|बदल*|करा|कर|ठेवा|ठेव|वाढवा|कमी करा|नवीन दर",
    "બદલ*|કરો|કરી દો|રાખો|વધારો|ઘટાડો|નવો ભાવ",
  ),
  question: P(
    "how|what|which|who|when|where|why|whats|hows|how much|how many",
    "kya|kitna|kitni|kitne|kaun|kaunsa|kab|kahan|kyun|kaise|konsa|kon|kis",
    "क्या|कितना|कितनी|कितने|कौन|कौनसा|कब|कहाँ|कहां|क्यों|कैसे|किस",
    "काय|किती|कोण|कोणता|कोणते|कोणती|कोणाची|कधी|कुठे|कसे|कसा|आहे का",
    "શું|કેટલું|કેટલા|કેટલી|કેટલો|કોણ|કોનું|કયું|કયા|કયો|કઈ|ક્યારે|ક્યાં|કેમ|કેવી|કેવું",
  ),
  tomorrow: P("tomorrow|next visit|will come|coming|aayega|aaega|aayegi|aaenge|aayenge|kal aane|आएगा|आयेगा|आएगी|आएंगे|उद्या|येणार|येईल|આવતીકાલે|આવશે|kal subah|कल सुबह"),
  polite: P("polite|politely|gently|soft|softly|nicely|pyaar se|pyar se|narmi se|izzat se|प्यार से|नरमी से|इज्जत से|प्रेमाने|नम्रपणे|નમ્રતાથી|પ્રેમથી"),
  firm: P("firm|firmly|strict|strictly|strong|serious|stronger|harder|sakhti se|sakht|kadak|seriously|सख्ती से|सख्त|कड़क|कडक|ठामपणे|ठाम|કડક|મક્કમ|સખ્તાઈથી"),
  more: P("more|full list|show all|baaki sab|aur dikhao|sab dikhao|poori list|और दिखाओ|सब दिखाओ|पूरी लिस्ट|आणखी|सगळे दाखवा|બધું બતાવો|વધુ બતાવો"),
};

export const YES = S(
    "haan|haa|ha|han|hanji|haanji|haan ji|ji haan|yes|yeah|yep|yup|ok|okay|okk|okey|k|theek hai|thik hai|theek|thik|sahi hai|sahi|kar do|kardo|likh do|done|sure|confirm|chalega|chalo|bilkul|correct|right|go ahead|do it",
    "हाँ|हां|हा|जी|जी हाँ|ठीक है|ठीक|सही है|कर दो|लिख दो|चलेगा|बिल्कुल|हो|होय|बरोबर|चालेल|ठीक आहे|करा|लिहा",
    "હા|હાં|બરાબર|ચાલશે|ઠીક છે|કરી દો|લખો|હો",
);
export const NO = S(
    "nahi|nahin|nai|na|no|nope|nah|mat|mat karo|cancel|rehne do|rahne do|rehne de|chhodo|chodo|galat|wrong|dont|stop|leave it|forget it",
    "नहीं|ना|मत|रहने दो|छोड़ो|गलत|नको|नाही|राहू द्या|चुकीचे|रद्द",
    "ના|નહીં|રહેવા દો|ખોટું|રદ",
);

/** What people say around a corrected figure or name: "arre nahi, 250 tha". Never part of a name. */
export const FIXING = S(
    "not|galti|galati|galtise|mistake|mistakenly|sorry|oops|arre|are|arey|areh|oh|ohh|actually|wait|ruko|ruk|rukiye|correction|change|make|made|it|its|to|was|should|be|only|sirf|bas|hi|just|please|bhai|bhaiya|yaar|boss|ji|second|sec|minute|asal|asli|matlab|i|mean|meant|hai|he|hain|tha|the|thi|hoga|ho|karo|kar|kardo|do|kijiye|dijiye|likho|likh|likhna|likhiye|likha|rakho|rakh|banao|badlo|badal|badalke|woh|wo|vo|ye|yeh|ka|ki|ke|ko|wala|sahi|instead|rather|put|write|set|say|that|for|of|is|let|us|lets|chalo|and|but|balki|jagah|nakko|nako|nahiye|chuk|chukla|chukle|aho|thamba|thamb|mhanje|mhanaje|aahe|ahe|aahet|hote|hota|hoti|kara|liha|lihi|theva|badla|fakt|bhau|navhe|khotu|bhul|bhool|thai|gai|raho|etle|che|chhe|hata|hatu|hati|lakho|lakh|barabar|sachu",
    "गलती|सॉरी|अरे|ओह|रुको|रुकिए|असल|असली|मतलब|है|हैं|था|थे|थी|होगा|हो|करो|कर|दो|कीजिए|दीजिए|लिखो|लिख|लिखना|लिखिए|रखो|रख|बनाओ|बदलो|बदल|वो|वह|ये|यह|का|की|के|को|सिर्फ|बस|ही|भाई|भैया|यार|जी|सेकंड|मिनट|सही|बल्कि|जगह|चूक|चुकले|चुकलं|चुकून|अहो|थांबा|थांब|म्हणजे|आहे|आहेत|होते|होता|होती|होतं|करा|लिहा|लिही|ठेवा|बदला|ते|तो|ती|हे|हा|चे|चा|ची|ला|ने|फक्त|च|भाऊ|नव्हे|खरं",
    "ભૂલ|થઈ|ગઈ|અરે|ઊભા|રહો|એટલે|છે|હતા|હતું|હતો|હતી|કરો|કર|દો|લખો|લખ|રાખો|બદલો|એ|આ|તે|નું|ના|ની|ને|નો|ફક્ત|જ|ભાઈ|યાર|સાચું|સાચુ|ખરેખર|માફ",
);
/** Words that stay on the subject of an open draft: "udhaar 250 likho", "rate 17 rakho". */
export const ON_DRAFT: Record<string, Set<string>> = {
  udhaar: S(
    "udhaar|udhar|udhari|udhaari|credit|khata|khate|khaate|account|mein|me|in|jama|diye|diya|de|dia|liye|liya|wapas|paid|pay|gave|took|back|returned|baaki|baki|kiya|kiye|chukaya|chukaye|deposit|ghetle|dile|aapya|lidha|paacha",
    "उधार|उधारी|खाते|खाता|में|जमा|दिए|दिये|दिया|लिए|लिये|लिया|किया|किए|वापस|बाकी|चुकाए|खात्यात|खात्यावर|दिले|घेतले|परत|केले",
    "ઉધાર|ઉધારી|ખાતામાં|ખાતે|જમા|આપ્યા|લીધા|પાછા|બાકી|કર્યા",
  ),
  price: S("rate|price|daam|dam|bhav|bhaav|kimat|keemat|cost|mrp", "रेट|दाम|भाव|कीमत|क़ीमत|किंमत|दर", "ભાવ|કિંમત|રેટ|દામ"),
  item: S("rate|price|daam|dam|bhav|bhaav|kimat|keemat|cost|mrp|mein|me|bechte|bikta", "रेट|दाम|भाव|कीमत|क़ीमत|किंमत|दर|में|बेचते|बिकता|विकतो", "ભાવ|કિંમત|રેટ|દામ|માં|વેચીએ"),
  stock: S("shelf|stock|count|bacha|bache|bachi|baki|baaki|aaya|aaye|aayi|came|left|par|pe|on", "शेल्फ|स्टॉक|बचा|बचे|बची|बाकी|आया|आए|पर|शिल्लक|आले|वर", "સ્ટોક|બચ્યા|બાકી|આવ્યા|પર"),
  sale: S("becha|beche|bechi|bika|bike|biki|sold|sale", "बेचा|बेचे|बेची|बिका|बिके|बिकी|विकले|विकला|विकली", "વેચ્યા|વેચ્યું|વેચાયા"),
  expense: S("kharcha|kharch|kharche|spent|expense|paid|diya|diye|bhara", "खर्च|खर्चा|दिया|दिए|भरा|झाला|दिले", "ખર્ચ|ખર્ચો|આપ્યા|ભર્યા|થયો"),
  owe: S("diye|diya|dena|dene|paid|pay|udhaar|udhar|credit|baaki|baki|due|bill|chukaye|chukaya", "दिए|दिया|देना|देने|उधार|बाकी|बिल|चुकाए|दिले|द्यायचे|द्यायचं", "આપ્યા|આપવાના|બાકી|ઉધાર|બિલ|ચૂકવ્યા"),
  staff: S("advance|salary|pagaar|pagar|diya|diye|paid|chutti|din", "एडवांस|पगार|तनख्वाह|दिया|दिए|छुट्टी|दिन|दिले|उचल", "એડવાન્સ|પગાર|આપ્યા|રજા|દિવસ"),
  home: S("ghar|liye|nikale|nikala|diye|diya|home", "घर|लिए|निकाले|दिए|घरी|नेले|काढले", "ઘર|માટે|લીધા|આપ્યા|ઘરે"),
  loss: S("toot|toote|tuta|tute|kharab|gaye|gaya|gayi|phoot|phute|expire|broken|spoilt", "टूटे|टूटा|खराब|गए|गया|गई|फूटे|फुटले|झाले|एक्सपायर", "તૂટ્યા|ખરાબ|ગયા|ગયું|ફૂટ્યા|થયા"),
  day: S("cash|galla|galle|mein|me", "कैश|नकद|गल्ला|गल्ले|में|रोख|रोकड|गल्ल्यात", "રોકડ|રોકડા|ગલ્લામાં|કેશ"),
};

/** Words to skip when looking for item and customer names. */
export const STOP = S(
    // "મોટું" is big, and no kind of salt (મીઠું).
    "bahar|outside|बाहर|બહાર|મોટું|મોટો|મોટી|મોટા|નાનું|નાનો|નાની|નાના|मोठं|मोठा|मोठी|मोठे|लहान|छोटा|छोटी|छोटे",
    "bachcha|bachha|baccha|bacchi|bacche|bachche|aurat|ladka|ladki|ladke|kid|boy|girl|lady|guy|बच्चा|बच्चे|बच्ची|औरत|लड़का|लड़की|लड़के|मुलगा|मुलगी|मुलं|माणूस|છોકરો|છોકરી|માણસ|" +
    "the|a|an|of|to|in|on|for|is|are|was|were|be|been|how|what|which|who|whom|when|where|why|much|many|left|me|my|i|we|our|you|your|it|its|this|that|these|those|and|or|but|today|yesterday|tomorrow|week|month|please|tell|show|give|get|got|do|did|does|have|has|had|can|could|should|would|will|good|more|any|all|some|there|here|from|with|by|at|as|so|than|then|now|just|also|out|up|down|off|over|day|days|time|list|new|old|sale|sales|stock|price|rate|order|payment|payments|customer|customers|credit|udhaar|cash|upi|total|bill|bills|only|last|got|gives|paid|write|add|make|see|look|check|someone|somebody|anyone|everyone|everybody|stranger|recently|people|person|man|money|safe|items|item|things|thing|name|account|wants|want|need|needs|did|done|been|while|each|per|account|his|her",
    "hai|hain|h|he|ka|ki|ke|ko|ne|pe|par|tak|se|me|mein|mai|main|aaj|kal|parso|kya|kitna|kitni|kitne|aur|bhi|to|toh|ye|yeh|wo|woh|vo|is|us|iska|uska|unka|inka|ji|bhai|sab|abhi|wala|wali|wale|de|do|dena|bata|batao|bolo|karo|kar|hua|hui|huye|tha|thi|the|kuch|koi|ek|baar|din|hafte|mahine|bacha|bache|bachi|maal|saman|apna|apni|mera|meri|hamara|aap|tum|kaun|kab|kahan|kyun|kaise|sabka|sabki|sabke|sabko|kisi|aajkal|ajkal|kiska|kiski|kiske|kisko|kisne|kis|kul|aadmi|banda|log|naam|paisa|paise|purana|purani|purane|naya|nayi|sirf|bas|mujhe|mujhko|mere|hum|humein|hamein|humko|hamari|mala|maza|mazha|mane|maru|maro|kaunsa|kaunsi|kaunse|konsa|konsi|lagbhag|thoda|zara|jara|yaar|bhaiya|bhaiyya|acha|accha|dukaan|dukan|galle|bheja|gina|nikle|nikla|hisaab|hisab|khate|khata",
    "है|हैं|का|की|के|को|से|में|आज|कल|परसों|क्या|कितना|कितनी|कितने|और|भी|तो|ये|यह|वो|वह|इस|उस|जी|भाई|सब|अभी|वाला|वाली|वाले|दो|दे|बताओ|बोलो|करो|हुआ|हुई|था|थी|थे|कुछ|कोई|बार|दिन|हफ्ते|महीने|बचा|बचे|बची|माल|सामान|आहे|आहेत|काय|किती|कोण|आणि|पण|मला|चा|ची|चे|च्या|ला|ना|ने|मध्ये|काल|उद्या|शिल्लक|छे|છે|શું|કેટલું|કેટલા|અને|પણ|નું|ની|ના|ને|માં|થી|આજે|કાલે|મને|તમે|કોણ|બાકી|માલ|જી|ભાઈ|કોની|કોનું|કોઈ|કઈ|કયા|કયો|કુલ|પાસે|પૈસા|ફક્ત|જૂનું|નામ|બધાનું|બધાનો|બધાની|કોઈએ|હમણાં|સાચા",
    "सबका|सबकी|सबके|सबको|किसी|आजकल|सर्वांची|सर्वांचे|सगळ्यांची|सगळ्यांचे|कोणीतरी|कोणी|हल्ली|आत्ता|किसका|किसकी|किसके|किसको|किसने|किस|कुल|नाम|पैसा|पैसे|आदमी|लोग|सिर्फ|पुराना|पुरानी|पुराने|कौन|कौनसा|ग्राहक|कोणाची|कोणाचे|कोणाचा|कोणाला|कोणाकडे|कोणती|कोणते|कोणता|एकूण|जुनी|जुने|जुना|जुनं|फक्त|सगळ्यात|सर्वात|पैसा|पैशाची|पैशांची|नाव",
);

/** Honorifics that follow a customer's name. */
export const HONORIFICS = S(
    "ji|jee|sahab|saheb|sahib|bhai|bhaiya|bhau|ben|behen|bahen|didi|aunty|auntie|uncle|madam|mam|maam|sir|kaka|kaku|kaki|aaji|aaja|tai|seth|sethji|anna|amma|dada|dadi|mr|mrs|ms|shri|smt",
    "जी|साहब|साहेब|भाई|भैया|भाऊ|बेन|बहन|दीदी|आंटी|अंकल|मैडम|सर|काका|काकू|काकी|आजी|ताई|सेठ|दादा|श्री|श्रीमती",
    "જી|સાહેબ|ભાઈ|બેન|બહેન|દીદી|આંટી|અંકલ|મેડમ|સર|કાકા|કાકી|શેઠ|શ્રી",
);

/** Words that name a kind of customer rather than a person. */
export const GENERIC_NAME = S("home|ghar|house|office|school|college|class|classes|family|group|hotel|canteen|stall|mess|hostel|pg|home|trust|cafe|centre|center|salon|shop|temple|society|contractor|painter|plumber|electrician|carpenter|teacher|rider|tiffins|tiffin|juice|chai|tapri");

/* ───────── numbers ───────── */

/** Number words. `mult` words multiply what came before ("do sau" = 200). */
export const NUMBER_WORDS: Record<string, { v: number; mult?: boolean }> = {};
const num = (words: string, v: number, mult = false) => {
  for (const w of P(words)) NUMBER_WORDS[normalize(w)] = { v, mult };
};
num("zero|shunya|शून्य", 0);
num("one|ek|एक|એક", 1);
num("two|दो|दोन|don|બે", 2);
num("three|teen|tin|तीन|ત્રણ|tran", 3);
num("four|char|chaar|चार|ચાર", 4);
num("five|paanch|panch|paach|पांच|पाँच|पाच|પાંચ", 5);
num("six|chhe|chah|chhah|छह|छः|छे|सहा|saha|છ", 6);
num("seven|saat|सात|સાત", 7);
num("eight|aath|आठ|આઠ", 8);
num("nine|nau|नौ|नऊ|નવ", 9);
num("ten|das|दस|दहा|daha|દસ", 10);
num("eleven|gyarah|ग्यारह|अकरा|અગિયાર", 11);
num("twelve|barah|baarah|बारह|बारा|બાર", 12);
num("fifteen|pandrah|पंद्रह|पंधरा|પંદર", 15);
num("twenty|bees|बीस|वीस|vees|વીસ", 20);
num("twenty five|pachees|pachchis|पच्चीस|पंचवीस|પચીસ", 25);
num("thirty|tees|तीस|ત્રીસ", 30);
num("forty|chalees|chaalis|चालीस|चाळीस|ચાલીસ", 40);
num("fifty|pachaas|pachas|पचास|पन्नास|pannas|પચાસ", 50);
num("sixty|saath|साठ|સાઠ", 60);
num("seventy|sattar|सत्तर|સિત્તેર", 70);
num("eighty|assi|अस्सी|ऐंशी|એંસી", 80);
num("ninety|nabbe|नब्बे|नव्वद|નેવું", 90);
num("hundred|sau|सौ|शंभर|shambhar|સો", 100, true);
num("thousand|hazaar|hazar|hajar|हज़ार|हजार|હજાર|hajaar", 1000, true);
num("lakh|lac|lakhs|लाख|લાખ", 100000, true);
/* The rest of 1 to 99, as said in Hindi. Tens and the common ones above win. */
const HI_LATIN =
  "gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachchis chhabbis sattais atthais untis tees ikatis battis taintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chavalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chausath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satattar athattar unyasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi satasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve";
const HI_DEVA =
  "ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे";
const EN_TEENS = "eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen";
const MR_TEENS = "अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस";
const GU_TEENS = "અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ";
for (const list of [HI_LATIN, HI_DEVA, EN_TEENS, MR_TEENS, GU_TEENS])
  list.split(" ").forEach((w, i) => {
    const k = normalize(w);
    if (!NUMBER_WORDS[k]) NUMBER_WORDS[k] = { v: i + 11 };
  });
num("શત|શતક", 100);
num("દોઢસો|dodhso", 150);
num("બસો|બસ્સો|baso|basso", 200);
num("અઢીસો|adhiso", 250);
num("ત્રણસો|transo", 300);
num("ચારસો|charso", 400);
num("પાંચસો|panchso", 500);
num("છસો|chhaso", 600);
num("સાતસો|satso", 700);
num("આઠસો|aathso", 800);
num("નવસો|navso", 900);
num("दीडशे|deedshe", 150);
num("अडीचशे|adichshe", 250);
num("शे", 100, true);
num("दोनशे|donshe", 200);
num("तीनशे|tinshe", 300);
num("चारशे|charshe", 400);
num("पाचशे|pachshe", 500);
num("सहाशे|sahashe", 600);
num("सातशे|satshe", 700);
num("आठशे|aathshe", 800);
num("नऊशे|navshe|naushe", 900);
num("half|aadha|adha|aadhi|adhi|आधा|आधी|अर्धा|अर्धी|ardha|અડધો|અડધી|અડધું", 0.5);
num("quarter|paav|pav kilo|पाव|પા", 0.25);
num("dedh|dedhh|डेढ़|डेढ|दीड|deedh|દોઢ|dodh", 1.5);
num("dhai|dhaai|ढाई|अडीच|adich|અઢી", 2.5);

/** Prefix words that adjust the next number: sava (+¼), saade (+½), paune (−¼). */
export const NUMBER_MODS: Record<string, number> = {};
for (const w of S("sava|sawa|सवा|સવા")) NUMBER_MODS[w] = 0.25;
for (const w of S("saade|sadhe|साढ़े|साडे|સાડા")) NUMBER_MODS[w] = 0.5;
for (const w of S("paune|पौने|पावणे|પોણા")) NUMBER_MODS[w] = -0.25;

/** Words that mark a number as money. */
export const MONEY = S("₹|rs|rs.|inr|rupee|rupees|rupaye|rupaiye|rupay|rupiya|rupiye|rupya|bucks|रुपये|रुपए|रुपया|रुपयांचे|रुपयाचे|रुपयांचा|रुपयाचा|रुपयांची|रुपयाची|रुपयांना|रुपयाला|रुपय|रुपयांत|रु|રૂપિયા|રૂપિયાનો|રૂપિયાની|રૂપિયાનું|રૂપિયાના|રૂપિયામાં|રૂ|rupiyaa");

/** Unit words → unit, with how many of that unit make one ("dozen" = 12 pieces, "gram" = 0.001 kg). */
export const UNIT_WORDS: Record<string, { unit: UnitId | "case" | "g" | "ml"; factor: number }> = {};
const unit = (words: string, u: UnitId | "case" | "g" | "ml", factor = 1) => {
  for (const w of P(words)) UNIT_WORDS[normalize(w)] = { unit: u, factor };
};
unit("kg|kgs|kilo|kilos|kilogram|kilograms|किलो|केजी|કિલો", "kg");
unit("g|gm|gms|gram|grams|ग्राम|ગ્રામ", "g", 0.001);
unit("l|ltr|litre|litres|liter|liters|लीटर|लिटर|લિટર", "l");
unit("ml|मिली", "ml", 0.001);
unit("packet|packets|pkt|pkts|pack|packs|पैकेट|पाकीट|पाकिटे|पॅकेट|પેકેટ|પડીકા", "pack");
unit("piece|pieces|pc|pcs|nag|नग|पीस|नंग|નંગ|પીસ", "pc");
unit("dozen|darjan|darzan|दर्जन|डझन|ડઝન", "dozen");
unit("bag|bags|bori|boriyan|bora|gunny|बोरी|बोरियां|बैग|बॅग|गोणी|गोण्या|पोतं|पोती|ગુણી|થેલી|થેલીઓ|બેગ", "bag");
unit("dabba|dabbe|डिब्बा|डिब्बे|खोका|ડબ્બો", "box");
unit("bottle|bottles|botal|बोतल|बाटली|બોટલ", "bottle");
unit("strip|strips|patta|patte|पत्ता|पत्ते|स्ट्रिप|સ્ટ્રીપ|પત્તા", "strip");
unit("tray|trays|ट्रे|ટ્રે", "tray");
unit("bunch|bunches|gaddi|judi|जुडी|गड्डी|ઝૂડી", "bunch");
unit("tube|tubes|ट्यूब", "tube");
unit("meter|metre|mtr|मीटर|મીટર", "m");
unit("ream|reams|rim|रिम", "ream");
unit("coil|coils|bundle|बंडल", "coil");
unit("carton|cartons|cartoon|peti|petiyan|पेटी|पेटियां|case|cases|box|boxes|बॉक्स|બોક્સ|कार्टन|પેટી", "case");

/* ───────── dates ───────── */

export type DateCue = "today" | "yesterday" | "daybefore" | "this_week" | "last_week" | "this_month" | "last_month" | "this_year" | "last_year" | "tomorrow";

export const DATE_CUES: [DateCue, string[]][] = [
  ["daybefore", P("day before yesterday|parso|parson|परसों|परवा|परवाच|પરમ દિવસે|parmdivse")],
  ["last_week", P("last week|previous week|pichhle hafte|pichle hafte|pichhle hafta|pichla hafta|pichhle week|last hafte|पिछले हफ्ते|पिछले हफ़्ते|पिछले सप्ताह|गेल्या आठवड्यात|मागच्या आठवड्यात|मागच्या आठवड्या*|गेल्या आठवड्या*|मागील आठवड्यात|ગયા અઠવાડિયે|ગયા અઠવાડિયા*|gaya athvadiye")],
  ["this_week", P("this week|is hafte|iss hafte|is hafta|is week|week|hafte|हफ्ते|इस हफ्ते|इस हफ़्ते|इस सप्ताह|या आठवड्यात|आठवड्यात|આ અઠવાડિયે|અઠવાડિયે|aa athvadiye")],
  ["last_year", P("last year|previous year|pichhle saal|pichle saal|pichhle sal|pichle sal|pichla saal|gaye saal|पिछले साल|पिछला साल|गए साल|गेल्या वर्षी|मागच्या वर्षी|मागील वर्षी|गेल्या वर्षा*|मागच्या वर्षा*|ગયા વર્ષે|ગયા વર્ષ*|gaya varshe|gelya varshi")],
  ["this_year", P("this year|this years|is saal|iss saal|is sal|saal bhar|poore saal|इस साल|साल भर|सालभर|पूरे साल|या वर्षी|या वर्षा*|यंदा|આ વર્ષે|આ વર્ષ*|વર્ષભર|aa varshe|yanda")],
  ["last_month", P("last month|previous month|pichhle mahine|pichle mahine|पिछले महीने|गेल्या महिन्यात|मागच्या महिन्यात|मागच्या महिन्या*|ગયા મહિને|ગયા મહિના*|gaya mahine")],
  ["this_month", P("this months|this month|is mahine|iss mahine|mahine|month|इस महीने|महीने|या महिन्यात|या महिन्याचा|महिन्यात|આ મહિને|આ મહિનાનો|મહિને|aa mahine")],
  ["tomorrow", P("tomorrow|tomorrows|udya|उद्या|उद्याची|उद्याचा|આવતીકાલે|આવતી કાલે|aavti kale")],
  ["yesterday", P("yesterday|yesterdays|kal|kaal|kalka|kal ka|kal ki|कल|काल|कालचा|कालची|कालचे|કાલે|કાલ|ગઈકાલે|ગઇકાલે|ગઈકાલ|ગઈકાલનું|કાલનું|gai kale|kale")],
  ["today", P("today|todays|aaj|aj|aajka|aaj ka|abhi tak|so far|आज|आजचा|आजची|आजचे|આજે|આજ|આજનું|આજના|aaje")],
];

export const WEEKDAYS: string[][] = [
  P("sunday|ravivar|itvaar|itwar|रविवार|इतवार|રવિવાર"),
  P("monday|somvar|somwar|सोमवार|સોમવાર"),
  P("tuesday|mangalvar|mangalwar|मंगलवार|मंगळवार|મંગળવાર"),
  P("wednesday|budhvar|budhwar|बुधवार|બુધવાર"),
  P("thursday|guruvar|guruwar|गुरुवार|ગુરુવાર"),
  P("friday|shukravar|shukrawar|शुक्रवार|શુક્રવાર"),
  P("saturday|shanivar|shaniwar|शनिवार|શનિવાર"),
];
const DAY_WORDS = WEEKDAYS.map((d) => d.map((w) => normalize(w)));
/** 0 for Sunday, or -1. "Mondays" and "सोमवारी" carry an ending. */
export const weekdayOf = (t: string) => (t.length < 5 ? -1 : DAY_WORDS.findIndex((d) => d.some((w) => t.startsWith(w))));

/** Pronouns that point back at the last customer or item. */
export const BACKREF = S("uska|uski|uske|unka|unki|unke|iska|iski|iske|inka|inki|his|her|their|him|them|it|its|usko|unko|isko|usne|unhone|isne|usse|unse|he|she|they|उसको|उनको|उसने|उन्होंने|इसको|उसे|उन्हें|त्याला|त्यांना|त्याने|त्यांनी|तिला|तिने|ह्याचा|याची|याचा|એને|એમને|એણે|એમણે|તેમને|તેને|એના|उसका|उसकी|उसके|उनका|उनकी|उनके|इसका|इसकी|त्याचा|त्याची|त्याचे|त्यांचा|त्यांची|त्यांचे|तिचा|तिची|एनું|એનું|એમનું|તેનું|તેમનું|એની|એના"
);
export const FOLLOW = S("aur|and|or|also|what about|how about|और|आणि|અને|ane|ani");

/* ───────── languages by name ───────── */

export const LANG_NAMES: [LangCode, string[]][] = [
  ["hinglish", P("hinglish|हिंग्लिश")],
  ["en", P("english|angrezi|angreji|अंग्रेज़ी|अंग्रेजी|इंग्लिश|इंग्रजी|इंग्रजीत|અંગ્રેજી|અંગ્રેજીમાં")],
  ["hi", P("hindi|हिंदी|हिन्दी|हिंदीत|हिंदी में|હિન્દી|હિન્દીમાં")],
  ["mr", P("marathi|मराठी|मराठीत|मराठी में|મરાઠી|મરાઠીમાં")],
  ["gu", P("gujarati|gujrati|गुजराती|गुजरातीत|ગુજરાતી|ગુજરાતીમાં")],
  ["ta", P("tamil|तमिल|தமிழ்|તમિલ")],
  ["te", P("telugu|तेलुगु|తెలుగు")],
  ["bn", P("bengali|bangla|बंगाली|বাংলা")],
  ["kn", P("kannada|कन्नड़|कन्नड|ಕನ್ನಡ")],
  ["ml", P("malayalam|मलयालम|മലയാളം")],
  ["pa", P("punjabi|पंजाबी|ਪੰਜਾਬੀ")],
];

/* ───────── which language a message is in ───────── */

export const MARKERS = {
  hinglish: S("ek|gaana|gana|sunao|ne|chukaye|chukaya|chuka|chukayi|hai|hain|kya|kitna|kitni|kitne|kaun|kaise|mujhe|aap|tum|bata|batao|bolo|karo|diya|diye|liya|hua|hui|aaj|kal|parso|aur|lekin|bacha|bache|bachi|becha|bechi|bika|biki|bikri|udhaar|udhar|baaki|khatam|mangana|mangwana|aaya|aayi|aaye|wala|wali|ka|ki|ke|ko|mein|se|sab|sabse|zyada|jyada|kam|chahiye|hafte|mahine|nahi|nahin|haan|theek|thik|accha|acha|yaar|abhi|kab|kahan|kyun|kyu|paisa|paise|rupaye|maal|saman|dukan|dukaan|grahak|likho|likh|bhejo|dikhao|samjhao|bhai|tha|thi|kitna|dena|lena|kar|ho|gaya|gayi|gaye|wapas|galti|daam|bhav|kimat|dhanda|dhandha|hisaab|hisab|banao|bana|gina|gine|nikle|nikla|namaste|shukriya|sirf|bas|bech|bheja|bhej|batana|dikhana|hatao|rakho|badlo|lagta|mangao|bolna|suno|achha|bilkul|chalega|theek|baat|wapas|liye|baare|bare|naam|bijli|kiraya|doodh|dudh|cheeni|chini|aata|chawal|chaawal|namak|tel|aloo|aaloo|pyaz|pyaaz|tamatar|sabzi|anda|ande|dahi|kela|mirchi|haldi|adrak|lehsun|daal|sabun|kapda|kitaab|dawai|dawa|goli|aadha|paav|kilo|bori|peti|shaam|subah|mila|mile|kharcha|likhna|jama|karna|kya|kaisa|kaisi|raha|rahi|rahe|hu|hoon|hun|me|to|bhi"),
  en: S("broke|broken|spoilt|spoiled|expired|raise|increase|reduce|lower|rupees|to|the|is|are|was|were|be|been|settled|that|this|it|remove|mistake|wrong|not|dont|can|you|cleared|returned|gave|took|by|an|a|im|ive|got|came|paid|write|draft|compare|which|spend|spent|buy|bought|sell|only|just|at|in|his|her|he|she|they|we|our|yes|no|undo|close|switch|speak|turn|good|morning|evening|thank|thanks|hello|counted|received|finished|people|someone|how|what|which|who|much|many|left|today|yesterday|show|tell|give|my|please|sales|stock|sold|did|does|last|week|month|of|for|any|all|top|best|payment|payments|customer|customers|owe|owes|order|price|change|set|add|remind|reminder|can|you|need|should|will|running|low|about|from|with|have|has|there|this|that|it|when|where|why|and|or|out|i"),
  mrLatn: S("ahe|aahe|kiti|kay|kaay|zala|zali|zale|jhala|jhali|dya|sanga|sang|vikri|udhari|shillak|sampla|sampli|magvaycha|kuthe|kaal|udya|ani|mala|tumhi|kara|theva|liha|sagle|jast|kami|pahije|aathvada|mahinyat|kadhi|kona|kunala|gela|geli|gele"),
  guLatn: S("che|chhe|su|shu|ketlu|ketla|ketli|kem|ma|maa|mate|nathi|hatu|hati|aaje|kale|aapo|aapyu|aapya|joie|joiye|vechayu|vechan|baki|khalas|puru|mangavu|lakho|saru|tame|mane|thayu|thai|ane|pan|nu"),
  mrDeva: S("वस्तू|नवीन|यादीत|यांच्या|यांना|यांनी|यांचं|यांचे|यांची|यांचा|खात्यात|खात्यावर|उचल|पाकिटं|पाकीटं|फुटले|फुटला|फुटली|फुटलं|तुटले|सांडले|संपलं|आहे|आहेत|दाखव|दाखवा|येत|हल्ली|पेट्या|गोण्या|नाही|नाहीत|काय|किती|कोण|कसा|कशी|कसे|मला|आम्हाला|तुम्ही|द्या|सांगा|सांग|झाला|झाली|झाले|होता|होती|उद्या|आणि|पण|म्हणून|शिल्लक|विक्री|उधारी|किंमत|संपला|संपली|संपले|संपणार|मागवायचे|मागवा|आला|आले|आली|दिले|घेतले|करा|ठेवा|लिहा|सगळे|सगळ्यात|सर्वात|जास्त|पाहिजे|हवे|हवा|आठवडा|आठवड्यात|महिन्यात|साठी|चा|ची|चे|च्या|ला|मध्ये|पासून|बोला|हळू|बरोबर|होय|नको|काल|कधी|गेला|गेली|गेले|किंवा|आजचे|आजची|आजचा|त्याचा|त्यांचा|विकले|विकला|विकली|उरले|आलेत|विकलं|विकत|संपलं|उरलाय|संपत|आलंय|कोणती|कोणते|कोणता|कोणाची|कितीला|कितीची|यादी|मागवू|मागवायचं|पाठवा|पाठव|नमस्कार|मिळेल|मिळाले|मिळाला|भरलं|भरले|चुकलं|काढून|टाक|टाका|लिही|दे|करून|करतोय|करतोस|चाललं|चालू|हिशोब|बोल|शकतोस|शकता|दोन|दहा|वीस|पाचशे|दोनशे|आठवण|पैशाची|संशयास्पद|कर्ज|महिन्याचा|आठवड्याशी|आठवड्यापेक्षा|यांना|यांनी|यांचे|यांची|यांचा|साखर|कांदा|बटाटा|अंडी|डाळ|तांदूळ|दुध|चार|सण|सणाची|तयारी|गिऱ्हाईक|गिऱ्हाईकं"),
  hiDeva: S("है|हैं|था|थी|थे|नहीं|क्या|कितना|कितनी|कितने|कौन|कैसे|मुझे|हमें|आप|बताओ|बताइए|बता|हुआ|हुई|हुए|कल|परसों|और|लेकिन|बचा|बची|बचे|बिक्री|उधार|कीमत|खत्म|मंगाना|मंगवाना|आया|आए|आई|दिया|दिए|लिया|करो|रखो|लिखो|सब|सबसे|ज्यादा|ज़्यादा|चाहिए|हफ्ते|महीने|के|का|की|को|में|से|बोलो|धीरे|हाँ|हां|गया|गई|गए|वाला|वाली|इस|उस|कब|किसने|किसका|बिका|बिकी|बेचा|बिक|रहा|रही|रहे|दे|दो|लो|दिखाओ|बनाओ|भेजो|भेज|हटाओ|पिछले|पिछली|लिख|जमा|मुझे|कैसा|भैया|चीनी|दूध|आलू|प्याज|अंडे|चावल|खर्चा|हूं|हूँ|चाहिए|सिर्फ|किस|वापस|पाँच|पांच|दाम|भाव|कितनी|आपको|बनाना"),
};
