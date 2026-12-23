/* Written after the parser was tuned on cases.ts and heldout.ts, and never used for tuning.
   Its score is the honest one. Same format: shop | text | intent | details. */
import type { LangCode } from "../../data/types.ts";
import { readCases } from "./cases.ts";

const RAW: [LangCode, string][] = [
  ["en", `
| what's my sale so far | sales.total | date=today
| total for the week please | sales.total | date=this_week
| did we sell a lot of milk yesterday | sales.item | date=yesterday
| which are my star products | sales.top |
| what is gathering dust | sales.top |
| how does today look against yesterday | sales.compare |
| how many eggs trays do we have | stock.level | item=eggs
| check stock of tata salt | stock.level | item=salt
| do i still have basmati | stock.level | item=basmati
| what do i need to refill | stock.low |
| prepare the order for the hul guy | stock.reorder | sup=hul
| what should i get from the wholesale market on thursday | stock.reorder |
| the milk van dropped 40 taaza | stock.purchase | item=milk qty=40
| kurkure is over | stock.soldout | item=kurkure
| 14 bisleri bottles remaining | stock.count | item=water qty=14
| tell me the mrp of dairy milk | price.get | item=dairymilk
| bread should be 48 now | price.set | item=bread amt=48
| list of gpay received today | pay.list | date=today
| got 7500 from an unknown number, looks odd | pay.check | amt=7500
| khan sahab history | cust.info | cust=khan
| who has disappeared lately | cust.lapsed |
| who spends the most here | cust.top |
| khan sahab's dues | udhaar.get | cust=khan
| everyone who has not paid | udhaar.list |
| mehta aunty took bread and milk on credit | udhaar.add | cust=mehta item=bread
| salim bhai settled 800 | udhaar.pay | cust=salim amt=800
| send patel bhai a reminder message | udhaar.remind | cust=patel
| pls pack 2 atta 1 sugar 1 surf | order.read | items=atta5,sugar,surf
| counted 9400 in cash, thums up got over | day.close | amt=9400 item=thumsup
| cancel the entry i just made | undo.last |
| shop rent 12000 paid | expense.add | amt=12000
| show my expenses | expense.list |
| what are the important things today | briefing |
| stop talking | settings.voice |
| can you talk in gujarati | settings.lang | lang=gu
stationery | kabir's notebook money 85 pending, write it | udhaar.add | cust=kabir amt=85
medical | volini left? | stock.level | item=volini
hardware | sold 3 led bulbs | sale.record | item=bulb qty=3
bakery | what sells the most on sundays | sales.top |
dairy | order from gokul | stock.reorder | sup=gokul
`],
  ["hinglish", `
| aaj ka collection | sales.total | date=today
| kal kitna kamaya humne | sales.total | date=yesterday
| budhwar ka total | sales.total | date=weekday
| aaj kitni maggi nikli | sales.item | item=maggi date=today
| best chalne wala item | sales.top |
| kaunsa saman padha padha kharab ho raha hai | sales.top |
| kal se zyada hua ya kam | sales.compare |
| surf ka kitna maal hai | stock.level | item=surf
| kya anda bacha hai | stock.level | item=eggs
| dukaan mein kya kya kam pad raha hai | stock.low |
| parson supplier aayega kya likhwau | stock.reorder |
| hul se kya kya chahiye | stock.reorder | sup=hul
| 5 peti parle g utri hai | stock.purchase | item=parleg
| doodh nahi bacha | stock.soldout |
| maine gina 23 lux hai | stock.count | item=lux qty=23
| fortune tel ki kimat | price.get | item=oil
| kal se ande 220 ke | price.set | item=eggs amt=220
| upi wala hisaab dikhao aaj ka | pay.list | date=today
| 9999 ka payment aaya hai kuch gadbad lag raha hai | pay.check | amt=9999
| sharma ji kitne din se nahi aaye | cust.info | cust=sharma
| regular log jo gayab hai | cust.lapsed |
| mera sabse bada customer | cust.top |
| rahul ka kitna hua | udhaar.get | cust=rahul
| udhaar ki list | udhaar.list |
| mehta aunty ka 90 likh lena | udhaar.add | cust=mehta amt=90
| joshi ji 700 de gaye | udhaar.pay | cust=joshi amt=700
| verma ji ko paise ka message bana do | udhaar.remind | cust=verma
| 1 kg chini, 500 gm besan, 1 rin sabun packet karo | order.read | items=sugar,besan,rin
| aaj ka cash 5600 rakh diya, doodh khatam ho gaya tha | day.close | amt=5600
| arre galat ho gaya | undo.last |
| kiraya diya 15000 | expense.add | amt=15000
| kharche dikhao | expense.list |
| aaj ke zaroori kaam | briefing |
| bolna band karo | settings.voice |
| english mein batao | settings.lang | lang=en
| kitna tax lagega | limits |
stationery | 172 page wali copy ka stock | stock.level | item=nb172
stationery | farhan ne 2 file li udhaar | udhaar.add | cust=farhan item=folder qty=2
medical | vicks 25 mila | stock.purchase | item=vicks qty=25
medical | sar dard ke liye kya du | limits |
hardware | 1.5 mm wire ka bhaav | price.get | item=wire
hardware | society ka bill baki kitna | udhaar.get | cust=society
mobile | earphone kaunse bache hain | stock.level |
mobile | sunil ne cover liya 150 udhaar | udhaar.add | cust=sunil amt=150
bakery | samosa kal kitne banane hai | stock.reorder |
dairy | nair madam ka mahine ka hisaab | udhaar.get | cust=nair
fruitveg | aaj mandi se kya uthana hai | stock.reorder | sup=mandi
fruitveg | dhaniya khatam ho gaya | stock.soldout | item=coriander
`],
  ["hi", `
| आज की कमाई | sales.total | date=today
| मंगलवार का टोटल बताओ | sales.total | date=weekday
| आज दूध कितना निकला | sales.item | date=today
| सबसे ज़्यादा चलने वाला सामान | sales.top |
| कल से ज़्यादा हुआ या कम | sales.compare |
| सर्फ़ का कितना माल है | stock.level | item=surf
| क्या क्या कम पड़ रहा है | stock.low |
| एचयूएल से क्या मंगाना है | stock.reorder | sup=hul
| पाँच पेटी पारले जी आई | stock.purchase | item=parleg
| दूध नहीं बचा | stock.soldout |
| मैंने गिना 23 लक्स हैं | stock.count | item=lux qty=23
| तेल की कीमत क्या है | price.get |
| अंडे अब से 220 के | price.set | item=eggs amt=220
| जीपे से कितने पैसे आए | pay.list |
| 9999 का पेमेंट आया है कुछ गड़बड़ लगता है | pay.check | amt=9999
| शर्मा जी कितने दिन से नहीं आए | cust.info | cust=sharma
| मेरा सबसे बड़ा ग्राहक कौन है | cust.top |
| राहुल का कितना हुआ | udhaar.get | cust=rahul
| उधार की लिस्ट | udhaar.list |
| मेहता आंटी का 90 लिख लेना | udhaar.add | cust=mehta amt=90
| जोशी जी 700 दे गए | udhaar.pay | cust=joshi amt=700
| वर्मा जी को पैसे का मैसेज बना दो | udhaar.remind | cust=verma
| एक किलो चीनी, आधा किलो बेसन, एक रिन | order.read | items=sugar,besan,rin
| अरे गलत हो गया | undo.last |
| किराया दिया 15000 | expense.add | amt=15000
| खर्चे दिखाओ | expense.list |
| आज के ज़रूरी काम | briefing |
| बोलना बंद करो | settings.voice |
medical | सर दर्द के लिए क्या दूँ | limits |
hardware | पुट्टी का रेट | price.get | item=putty
bakery | कल समोसे कितने बनाने हैं | stock.reorder |
fruitveg | धनिया ख़त्म हो गया | stock.soldout | item=coriander
`],
  ["mr", `
| आजची कमाई किती | sales.total | date=today
| काल किती कमावले | sales.total | date=yesterday
| आज दूध किती गेलं | sales.item | date=today
| सगळ्यात जास्त चालणारा माल | sales.top |
| कालपेक्षा जास्त झालं की कमी | sales.compare |
| सर्फ किती आहे | stock.level | item=surf
| काय काय कमी पडतंय | stock.low |
| पाच पेट्या पार्ले जी आल्या | stock.purchase | item=parleg
| दूध उरलं नाही | stock.soldout |
| मी मोजले 23 लक्स आहेत | stock.count | item=lux qty=23
| तेलाची किंमत काय | price.get |
| 9999 चं पेमेंट आलंय, काहीतरी गडबड वाटते | pay.check | amt=9999
| शर्मा जी किती दिवस आले नाहीत | cust.info | cust=sharma
| माझा सगळ्यात मोठा ग्राहक कोण | cust.top |
| राहुलचे किती झाले | udhaar.get | cust=rahul
| उधारीची यादी दाखव | udhaar.list |
| मेहता आंटींचे 90 लिहून ठेव | udhaar.add | cust=mehta amt=90
| जोशी जी 700 देऊन गेले | udhaar.pay | cust=joshi amt=700
| अरे चुकीचं झालं | undo.last |
| भाडं दिलं 15000 | expense.add | amt=15000
| खर्च दाखव | expense.list |
| आजची महत्त्वाची कामं | briefing |
| बोलणं बंद कर | settings.voice |
bakery | उद्या समोसे किती बनवायचे | stock.reorder |
fruitveg | कोथिंबीर संपली | stock.soldout | item=coriander
`],
  ["gu", `
| આજની કમાણી કેટલી | sales.total | date=today
| ગઈકાલે કેટલું કમાયા | sales.total | date=yesterday
| આજે દૂધ કેટલું ગયું | sales.item | date=today
| સૌથી વધારે ચાલતો માલ | sales.top |
| ગઈકાલ કરતાં વધારે થયું કે ઓછું | sales.compare |
| સર્ફ કેટલું છે | stock.level | item=surf
| શું શું ઓછું પડે છે | stock.low |
| પાંચ પેટી પારલે જી આવી | stock.purchase | item=parleg
| દૂધ નથી બચ્યું | stock.soldout |
| મેં ગણ્યા 23 લક્સ છે | stock.count | item=lux qty=23
| તેલની કિંમત શું છે | price.get |
| 9999 નું પેમેન્ટ આવ્યું છે, કંઈક ગરબડ લાગે છે | pay.check | amt=9999
| શર્માજી કેટલા દિવસથી નથી આવ્યા | cust.info | cust=sharma
| મારો સૌથી મોટો ગ્રાહક કોણ | cust.top |
| રાહુલનું કેટલું થયું | udhaar.get | cust=rahul
| ઉધારની યાદી બતાવો | udhaar.list |
| મહેતા આંટીના 90 લખી લો | udhaar.add | cust=mehta amt=90
| જોશીજી 700 આપી ગયા | udhaar.pay | cust=joshi amt=700
| અરે ભૂલ થઈ ગઈ | undo.last |
| ભાડું આપ્યું 15000 | expense.add | amt=15000
| ખર્ચા બતાવો | expense.list |
| આજના અગત્યના કામ | briefing |
| બોલવાનું બંધ કરો | settings.voice |
bakery | કાલે સમોસા કેટલા બનાવવાના | stock.reorder |
fruitveg | કોથમીર ખલાસ | stock.soldout | item=coriander
`],
];

export const UNSEEN = readCases(RAW);
