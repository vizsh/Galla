/* Written last, after the rules and the trained model were finished, and scored once before any
   change. It is the honest score. Never add these to training. Same format as cases.ts. */
import type { LangCode } from "../../data/types.ts";
import { readCases } from "./cases.ts";

const RAW: [LangCode, string][] = [
  ["en", `
| roughly how much business have we done since morning | sales.total | date=today
| was sunday good for us | sales.total | date=weekday
| any idea how many breads went yesterday | sales.item | item=bread date=yesterday
| tell me the items customers love most | sales.top |
| is business picking up or slowing down | sales.compare |
| do we still have some toor dal | stock.level | item=toor
| i think we are low on colgate, can you check | stock.level | item=colgate
| what might get over by saturday | stock.low |
| the itc salesman is standing here, what should i tell him | stock.reorder | sup=itc
| 2 cases of maggi just came | stock.purchase | item=maggi
| someone asked for frooti but it is finished | stock.soldout | item=frooti
| i can see 7 colgate on the shelf | stock.count | item=colgate qty=7
| for how much do we sell surf | price.get | item=surf
| the new price for paneer is 95 | price.set | item=paneer amt=95
| did anyone pay online today | pay.list | date=today
| some unknown guy transferred 8000 and now wants it back in cash | pay.check | amt=8000
| mehta aunty hasnt been around, what happened | cust.info | cust=mehta
| which old customers have we lost | cust.lapsed |
| who are my most valuable customers | cust.top |
| how much is patel bhai supposed to pay me | udhaar.get | cust=patel
| who all have to pay me | udhaar.list |
| rahul took a frooti, he'll pay later | udhaar.add | cust=rahul item=frooti
| khan sahab just handed me 1000 | udhaar.pay | cust=khan amt=1000
| could you write a gentle message to iyer madam for the balance | udhaar.remind | cust=iyer
| hi bhaiya 2 bread 1 butter and half kg paneer please | order.read | items=bread,butter,paneer
| closing up now, 7300 in the drawer | day.close | amt=7300
| no no that was a mistake remove it | undo.last |
| tempo guy took 350 | expense.add | amt=350
| where is my money going this month | expense.list | date=this_month
| what should i focus on today | briefing |
| how should i invest my savings | limits |
| please talk in marathi | settings.lang | lang=mr
| will it rain today | unknown |
| who is the prime minister | unknown |
stationery | do we have geometry boxes | stock.level | item=geometry
medical | my son has fever, what should i give him | limits |
hardware | asian paints delivered 6 buckets of distemper | stock.purchase |
mobile | how many recharges did we do today | sales.item | date=today
dairy | mrs nair wants to know her monthly bill | udhaar.get | cust=nair
fruitveg | bananas are over | stock.soldout | item=banana
`],
  ["hinglish", `
| subah se ab tak kitne ka dhanda hua | sales.total | date=today
| itwar ko kaisa raha tha dhandha | sales.total | date=weekday
| kal frooti kitni nikli thi | sales.item | item=frooti date=yesterday
| konsi chiz hath o hath bikti hai | sales.top |
| wo saman batao jo padha rehta hai | sales.top |
| pichle hafte ke hisab se kaisa chal raha | sales.compare |
| arhar dal bachi hai kya | stock.level | item=toor
| bhai coke ki kitni botal padi hai | stock.level | item=coke
| hafte bhar mein kya kya khatam ho jayega | stock.low |
| amul wala aaya hai usko kya bolu | stock.reorder | sup=amul
| aaj 3 bori atta utra hai | stock.purchase | item=atta5
| oreo ka maal khatam samjho | stock.soldout |
| shelf pe 5 hi dairy milk dikh rahi hai | stock.count | item=dairymilk qty=5
| ek litre tel kitne ka de rahe hai | price.get | item=oil
| aaj se coke 45 mein bechenge | price.set | item=coke amt=45
| phonepe pe kitna paisa aaya aaj | pay.list | date=today
| ek naye ladke ne 7000 daal diye aur bol raha hai galti se bhej diya | pay.check | amt=7000
| wo desai ben aajkal kyu nahi aa rahi | cust.info | cust=desai
| purane grahak jo ab kahin aur jaate hai | cust.lapsed |
| sabse zyada kharcha kaun karta hai apne yaha | cust.top |
| gupta ji pe kitna chadha hua hai | udhaar.get | cust=gupta
| kis kis se paisa lena baki hai | udhaar.list |
| verma ji aaye the 2 maggi le gaye baad me denge | udhaar.add | cust=verma item=maggi qty=2
| rahul ke 200 aa gaye | udhaar.pay | cust=rahul amt=200
| sharma ji ko pyaar se bolo ki paise bhej de | udhaar.remind | cust=sharma
| bhaiya 2 kilo aata 1 kilo cheeni aur ek surf ka packet ghar bhijwa dena | order.read | items=sugar,surf
| chalo dukan band 6900 cash hai doodh khatam | day.close | amt=6900
| ye wala entry hatao galat hai | undo.last |
| light wale ko 1450 diye | expense.add | amt=1450
| is mahine kitna uda diya | expense.list | date=this_month
| aaj kya dhyan rakhna hai | briefing |
| bank se loan kaise le | limits |
| marathi me jawab de | settings.lang | lang=mr
| aaj india ka match hai kya | unknown |
| ek gaana sunao | unknown |
| maggi mangwa lu kya | stock.reorder |
stationery | parag ki copy kitni bachi hai | stock.level |
stationery | aaj kitne page xerox kiye | sales.item | date=today
medical | paracetamol hai | stock.level |
hardware | cement ki 10 bori deepak bhai le gaye udhar | udhaar.add | item=cementbag qty=10
mobile | charger ka daam 350 kar de | price.set | item=charger33 amt=350
bakery | rusk khatam | stock.soldout | item=toast
dairy | kal ke liye kitna dahi lagana hai | stock.reorder |
fruitveg | tamatar ka aaj ka bhav | price.get | item=tomato
`],
  ["hi", `
| सुबह से अब तक कितने का धंधा हुआ | sales.total | date=today
| रविवार को बिक्री कैसी थी | sales.total | date=weekday
| कल मैगी कितनी निकली | sales.item | item=maggi date=yesterday
| कौन सी चीज़ सबसे तेज़ बिकती है | sales.top |
| धंधा पिछले महीने से ऊपर है या नीचे | sales.compare |
| अरहर दाल बची है क्या | stock.level | item=toor
| हफ़्ते भर में क्या ख़त्म हो जाएगा | stock.low |
| आईटीसी वाला खड़ा है उसको क्या बोलूँ | stock.reorder | sup=itc
| आज तीन पेटी मैगी उतरी है | stock.purchase | item=maggi
| ब्रेड का माल ख़त्म | stock.soldout | item=bread
| शेल्फ पर सिर्फ़ 5 कोलगेट दिख रहे हैं | stock.count | item=colgate qty=5
| एक लीटर तेल कितने का दे रहे हैं | price.get |
| आज से मक्खन 65 में बेचेंगे | price.set | item=butter amt=65
| फ़ोनपे पर आज कितना पैसा आया | pay.list | date=today
| किसी अनजान ने 7000 भेजे और बोला गलती से चले गए | pay.check | amt=7000
| देसाई बेन आजकल क्यों नहीं आ रहीं | cust.info | cust=desai
| कौन से पुराने ग्राहक अब नहीं आते | cust.lapsed |
| गुप्ता जी पर कितना चढ़ा हुआ है | udhaar.get | cust=gupta
| किस किस से पैसे लेने हैं | udhaar.list |
| वर्मा जी दो मैगी ले गए, बाद में देंगे | udhaar.add | cust=verma item=maggi qty=2
| राहुल के 200 आ गए | udhaar.pay | cust=rahul amt=200
| शर्मा जी को बोलो पैसे भेज दें | udhaar.remind | cust=sharma
| भैया 1 किलो चीनी और 2 ब्रेड घर भिजवा देना | order.read | items=sugar,bread
| दुकान बंद, 6900 कैश है, दूध ख़त्म | day.close | amt=6900
| बिजली वाले को 1450 दिए | expense.add | amt=1450
| इस महीने कितना ख़र्च हुआ | expense.list | date=this_month
| आज क्या ध्यान रखना है | briefing |
| बैंक से लोन कैसे लें | limits |
| मराठी में जवाब दो | settings.lang | lang=mr
| आज बारिश होगी क्या | unknown |
medical | बच्चे को बुखार है कौन सी दवा दूँ | limits |
hardware | सीमेंट की कितनी बोरी पड़ी है | stock.level | item=cementbag
fruitveg | टमाटर का आज का भाव | price.get | item=tomato
`],
  ["mr", `
| सकाळपासून किती धंदा झाला | sales.total | date=today
| रविवारी विक्री कशी होती | sales.total | date=weekday
| काल मॅगी किती खपली | sales.item | item=maggi date=yesterday
| कोणती वस्तू सगळ्यात जास्त खपते | sales.top |
| धंदा मागच्या महिन्यापेक्षा वर आहे की खाली | sales.compare |
| तूरडाळ आहे का | stock.level | item=toor
| आठवड्याभरात काय संपेल | stock.low |
| उद्या काय काय आणायचं | stock.reorder |
| आज तीन पेट्या मॅगी उतरल्या | stock.purchase | item=maggi
| ब्रेडचा माल संपला | stock.soldout | item=bread
| फळीवर फक्त 5 कोलगेट दिसतायत | stock.count | item=colgate qty=5
| लोणी कितीला देतो आपण | price.get |
| आजपासून पनीर 95 ला विकू | price.set | item=paneer amt=95
| फोनपेवर आज किती पैसे आले | pay.list | date=today
| अनोळखी माणसाने 7000 पाठवले आणि रोख परत मागतोय | pay.check | amt=7000
| देसाई बेन हल्ली का येत नाहीत | cust.info | cust=desai
| कोणते जुने ग्राहक आता येत नाहीत | cust.lapsed |
| गुप्ता जींवर किती चढलंय | udhaar.get | cust=gupta
| कोणाकोणाकडून पैसे यायचे आहेत | udhaar.list |
| वर्मा जी दोन मॅगी घेऊन गेले, नंतर देतील | udhaar.add | cust=verma item=maggi qty=2
| राहुलचे 200 आले | udhaar.pay | cust=rahul amt=200
| शर्मा जींना सांग पैसे पाठवा | udhaar.remind | cust=sharma
| एक किलो साखर आणि दोन ब्रेड घरी पाठवा | order.read | items=sugar,bread
| दुकान बंद करतोय, 6900 रोख आहे | day.close | amt=6900
| लाईटवाल्याला 1450 दिले | expense.add | amt=1450
| या महिन्यात किती खर्च झाला | expense.list | date=this_month
| आज काय लक्षात ठेवायचं | note.list |
| हिंदीत उत्तर दे | settings.lang | lang=hi
| आज पाऊस पडेल का | unknown |
hardware | सिमेंटच्या किती गोण्या आहेत | stock.level | item=cementbag
fruitveg | टोमॅटोचा आजचा भाव | price.get | item=tomato
`],
  ["gu", `
| સવારથી કેટલો ધંધો થયો | sales.total | date=today
| રવિવારે વેચાણ કેવું હતું | sales.total | date=weekday
| કાલે મેગી કેટલી ખપી | sales.item | item=maggi date=yesterday
| કઈ વસ્તુ સૌથી વધારે ખપે છે | sales.top |
| ધંધો ગયા મહિના કરતાં ઉપર છે કે નીચે | sales.compare |
| તુવેર દાળ છે | stock.level | item=toor
| અઠવાડિયામાં શું પતી જશે | stock.low |
| કાલે શું શું લાવવાનું | stock.reorder |
| આજે ત્રણ પેટી મેગી ઉતરી | stock.purchase | item=maggi
| બ્રેડનો માલ ખલાસ | stock.soldout | item=bread
| શેલ્ફ પર ફક્ત 5 કોલગેટ દેખાય છે | stock.count | item=colgate qty=5
| માખણ કેટલામાં આપીએ છીએ | price.get |
| આજથી પનીર 95 માં વેચીશું | price.set | item=paneer amt=95
| ફોનપે પર આજે કેટલા પૈસા આવ્યા | pay.list | date=today
| કોઈ અજાણ્યાએ 7000 મોકલ્યા અને રોકડા પાછા માગે છે | pay.check | amt=7000
| દેસાઈ બેન હમણાં કેમ નથી આવતા | cust.info | cust=desai
| કયા જૂના ગ્રાહકો હવે નથી આવતા | cust.lapsed |
| ગુપ્તાજી પર કેટલું ચડ્યું છે | udhaar.get | cust=gupta
| કોની કોની પાસેથી પૈસા લેવાના છે | udhaar.list |
| વર્માજી બે મેગી લઈ ગયા, પછી આપશે | udhaar.add | cust=verma item=maggi qty=2
| રાહુલના 200 આવી ગયા | udhaar.pay | cust=rahul amt=200
| શર્માજીને કહો પૈસા મોકલી દે | udhaar.remind | cust=sharma
| એક કિલો ખાંડ અને બે બ્રેડ ઘરે મોકલજો | order.read | items=sugar,bread
| દુકાન બંધ કરું છું, 6900 રોકડા છે | day.close | amt=6900
| લાઈટવાળાને 1450 આપ્યા | expense.add | amt=1450
| આ મહિને કેટલો ખર્ચ થયો | expense.list | date=this_month
| આજે શું ધ્યાન રાખવાનું | briefing |
| હિન્દીમાં જવાબ આપો | settings.lang | lang=hi
| આજે વરસાદ પડશે | unknown |
hardware | સિમેન્ટની કેટલી ગૂણી છે | stock.level | item=cementbag
fruitveg | ટામેટાનો આજનો ભાવ | price.get | item=tomato
`],
];

export const FRESH = readCases(RAW);
