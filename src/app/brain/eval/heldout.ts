/* A second set, written after the parser was tuned on cases.ts and never used for tuning.
   Its score is the honest one. Same format: shop | text | intent | details. */
import type { LangCode } from "../../data/types.ts";
import { readCases } from "./cases.ts";

const RAW: [LangCode, string][] = [
  ["en", `
| give me todays total | sales.total | date=today
| how did we do yesterday | sales.total | date=yesterday
| what were my sales on friday | sales.total | date=weekday
| which product earns me the most | profit |
| things that just sit on the shelf | sales.top |
| are we doing better than last month | sales.compare |
| any goodknight left? | stock.level | item=goodknight
| how much basmati do i have | stock.level | item=basmati
| what will run out before the weekend | stock.low |
| what do i need to buy from amul | stock.reorder | sup=amul
| got 30 packets of bread today | stock.purchase | item=bread qty=30
| no more matchboxes | stock.soldout | item=match
| there are 9 vim bars on the shelf | stock.count | item=vim qty=9
| what's the rate for frooti | price.get | item=frooti
| make kurkure 12 rupees | price.set | item=kurkure amt=12
| how many people paid by upi today | pay.list | date=today
| a stranger sent 6000, should i trust it | pay.check | amt=6000
| has verma ji come recently | cust.info | cust=verma
| customers who used to come but don't anymore | cust.lapsed |
| what's pending from fernandes aunty | udhaar.get | cust=fernandes
| put 180 on rahul's tab | udhaar.add | cust=rahul amt=180
| iyer madam cleared 400 | udhaar.pay | cust=iyer amt=400
| ask gupta ji for the money nicely | udhaar.remind | cust=gupta
| need 3 dettol soap, 1 colgate and 2 rin | order.read | items=dettol,colgate,rin
| shop closed, 8800 cash in the box | day.close | amt=8800
| oops, take that back | undo.last |
| gave 500 for tempo | expense.add | amt=500
| how much did i spend last month | expense.list | date=last_month
| anything i should know today | briefing |
| can you give me tax advice | limits |
| reply in hindi please | settings.lang | lang=hi
stationery | is the calculator in stock | stock.level | item=calculator
medical | dettol antiseptic price | price.get | item=dettolliq
hardware | deepak electrician owes how much | udhaar.get | cust=deepak
mobile | neckband sales this week | sales.item | item=neckband date=this_week
fruitveg | 2 kg onions and 1 kg tomatoes please | order.read | items=onion,tomato
`],
  ["hinglish", `
| aaj total kitna aaya galle mein | sales.total | date=today
| kal ka hisaab batao | sales.total | date=yesterday
| shaniwar ko kitni bikri thi | sales.total | date=weekday
| aaj bread ke kitne packet gaye | sales.item | item=bread date=today
| sabse kam kya bikta hai | sales.top |
| pichle mahine se behtar hai kya | sales.compare |
| agarbatti hai na | stock.level | item=agarbatti
| namak ka stock kitna hai | stock.level | item=salt
| badam kitna pada hua hai | stock.level | item=badam
| kaunsi cheez jaldi khatam hogi | stock.low |
| itc wale ko kya order dena hai | stock.reorder | sup=itc
| subah wali list bana do kal ke liye | stock.reorder |
| 2 bori cheeni aayi hai | stock.purchase | item=sugar
| frooti khatam ho chuki hai | stock.soldout | item=frooti
| vim ke 6 hi bache hain | stock.count | item=vim qty=6
| paneer kaise diya | price.get | item=paneer
| butter ka daam badha ke 64 karo | price.set | item=butter amt=64
| aaj online kitna aaya | pay.list | date=today
| koi galat payment to nahi hai | pay.check |
| 3000 kisi ne bheja, asli hai kya | pay.check | amt=3000
| rahul aajkal dikh nahi raha | cust.info | cust=rahul
| kaun se log ab nahi aate | cust.lapsed |
| fernandes aunty kya leti hain | cust.info | cust=fernandes
| salim bhai se kitna lena hai | udhaar.get | cust=salim
| sabka udhaar batao | udhaar.list |
| iyer madam ke khate me sava sau daal do | udhaar.add | cust=iyer amt=125
| desai ben le gayi 2 surf udhaar mein | udhaar.add | cust=desai item=surf qty=2
| verma ji ne hazaar rupaye chuka diye | udhaar.pay | cust=verma amt=1000
| khan sahab ko bolo paise de dein | udhaar.remind | cust=khan
| ek kilo besan aadha kilo sooji aur do maggi dena | order.read | items=besan,sooji,maggi
| aaj 7800 cash aur maggi khatam | day.close | amt=7800 item=maggi
| abhi jo likha woh mita do | undo.last |
| 300 petrol mein gaye | expense.add | amt=300
| kitna kharcha ho raha hai mahine ka | expense.list | date=this_month
| subah ki report do | briefing |
| kaise ho | smalltalk |
| gujarati mein baat karo | settings.lang | lang=gu
| zara jaldi bolo | settings.speed |
| sankranti ke liye kitna til rakhu | stock.season |
stationery | exam ke time kya zyada rakhna chahiye | stock.season |
stationery | fevicol kitne ka hai | price.get | item=fevicol
stationery | sir ki coaching ka udhaar kitna | udhaar.get | cust=coaching
medical | priya ne 220 de diye | udhaar.pay | cust=priya amt=220
medical | horlicks aaya 10 | stock.purchase | item=horlicks qty=10
hardware | anil plumber ko 3 tap diye udhaar pe | udhaar.add | cust=anil item=tap qty=3
hardware | putty ki bori kitni bachi | stock.level | item=putty
mobile | imran ka khata dikhao | udhaar.get | cust=imran
bakery | aaj kitne pav bike | sales.item | item=pav
dairy | ghee ka bhav kya chal raha hai | price.get |
fruitveg | nimbu khatam | stock.soldout | item=lemon
`],
  ["hi", `
| आज गल्ले में कितना आया | sales.total | date=today
| परसों की बिक्री बताओ | sales.total | date=daybefore
| कल ब्रेड कितनी बिकी | sales.item | item=bread date=yesterday
| सबसे कम क्या बिकता है | sales.top |
| पिछले महीने से अच्छा चल रहा है क्या | sales.compare |
| नमक कितना पड़ा है | stock.level | item=salt
| काजू है क्या दुकान में | stock.level | item=kaju
| जल्दी क्या खत्म होगा | stock.low |
| अमूल वाले से क्या मंगाऊँ | stock.reorder | sup=amul
| तीस ब्रेड आई हैं | stock.purchase | item=bread qty=30
| माचिस खत्म हो गई | stock.soldout | item=match
| कोलगेट के 8 ही बचे हैं | stock.count | item=colgate qty=8
| बेसन का रेट क्या है | price.get | item=besan
| कुरकुरे का दाम 12 कर दो | price.set | item=kurkure amt=12
| तीन हज़ार किसी ने भेजे हैं, असली है क्या | pay.check | amt=3000
| राहुल आजकल क्यों नहीं आ रहा | cust.info | cust=rahul
| वर्मा जी से कितना लेना है | udhaar.get | cust=verma
| सबका उधार दिखाओ | udhaar.list |
| अय्यर मैडम के खाते में डेढ़ सौ डाल दो | udhaar.add | cust=iyer amt=150
| सलीम भाई ने हज़ार रुपये चुका दिए | udhaar.pay | cust=salim amt=1000
| देसाई बेन को प्यार से याद दिलाओ | udhaar.remind | cust=desai
| आधा किलो सूजी और एक पैकेट मैगी देना | order.read | items=sooji,maggi
| आज का कैश 9100, मैगी ख़त्म | day.close | amt=9100 item=maggi
| जो अभी लिखा वो मिटा दो | undo.last |
| पेट्रोल में 300 गए | expense.add | amt=300
| सुबह की रिपोर्ट | briefing |
| टैक्स कैसे भरूँ | limits |
| गुजराती में बोलो | settings.lang | lang=gu
stationery | अमन ने साठ रुपये दिए | udhaar.pay | cust=aman amt=60
medical | ओआरएस के कितने पैकेट हैं | stock.level | item=ors
hardware | अनिल प्लंबर का कितना बाकी है | udhaar.get | cust=anil
bakery | जलेबी ख़त्म | stock.soldout | item=jalebi
dairy | भैंस का दूध कितना बचा है | stock.level | item=buffalo
fruitveg | दो किलो आलू, एक किलो प्याज | order.read | items=potato,onion
`],
  ["mr", `
| आज गल्ल्यात किती आले | sales.total | date=today
| सोमवारी किती विक्री होती | sales.total | date=weekday
| काल ब्रेड किती विकले | sales.item | item=bread date=yesterday
| मीठ किती शिल्लक आहे | stock.level | item=salt
| काजू आहेत का | stock.level | item=kaju
| लवकर काय संपणार आहे | stock.low |
| अमूलवाल्याकडून काय घ्यायचं | stock.reorder | sup=amul
| 30 ब्रेड आले | stock.purchase | item=bread qty=30
| काडेपेटी संपली | stock.soldout | item=match
| कोलगेट 8 उरलेत | stock.count | item=colgate qty=8
| बेसनाचा भाव काय | price.get | item=besan
| कुरकुरेची किंमत 12 कर | price.set | item=kurkure amt=12
| कोणीतरी 3000 पाठवले, खरे आहेत का | pay.check | amt=3000
| राहुल हल्ली येत नाही का | cust.info | cust=rahul
| वर्मा जींकडून किती यायचे आहेत | udhaar.get | cust=verma
| अय्यर मॅडमच्या खात्यात 150 लिही | udhaar.add | cust=iyer amt=150
| सलीम भाईंनी हजार दिले | udhaar.pay | cust=salim amt=1000
| देसाई बेनना आठवण कर | udhaar.remind | cust=desai
| अर्धा किलो रवा आणि एक मॅगी द्या | order.read | items=sooji,maggi
| आजची रोख 9100, मॅगी संपली | day.close | amt=9100 item=maggi
| आत्ता लिहिलेलं पुसून टाक | undo.last |
| पेट्रोलला 300 गेले | expense.add | amt=300
| इंग्रजीत बोल | settings.lang | lang=en
stationery | रबर किती आहेत | stock.level | item=eraser
hardware | राजू पेंटरने हजार दिले | udhaar.pay | cust=raju amt=1000
dairy | तूप किती शिल्लक आहे | stock.level |
fruitveg | दोन किलो बटाटे, एक किलो कांदे | order.read | items=potato,onion
`],
  ["gu", `
| આજે ગલ્લામાં કેટલું આવ્યું | sales.total | date=today
| સોમવારે કેટલું વેચાણ હતું | sales.total | date=weekday
| કાલે બ્રેડ કેટલી વેચાઈ | sales.item | item=bread date=yesterday
| મીઠું કેટલું બાકી છે | stock.level | item=salt
| કાજુ છે | stock.level | item=kaju
| જલદી શું ખૂટશે | stock.low |
| અમૂલવાળા પાસેથી શું લેવાનું છે | stock.reorder | sup=amul
| 30 બ્રેડ આવી | stock.purchase | item=bread qty=30
| માચીસ ખલાસ થઈ ગઈ | stock.soldout | item=match
| કોલગેટ 8 જ બચ્યા છે | stock.count | item=colgate qty=8
| બેસનનો ભાવ શું છે | price.get | item=besan
| કુરકુરેનો ભાવ 12 કરી દો | price.set | item=kurkure amt=12
| કોઈએ 3000 મોકલ્યા, સાચા છે | pay.check | amt=3000
| રાહુલ હમણાં કેમ નથી આવતો | cust.info | cust=rahul
| વર્માજી પાસેથી કેટલા લેવાના છે | udhaar.get | cust=verma
| ઐયર મેડમના ખાતામાં 150 લખો | udhaar.add | cust=iyer amt=150
| સલીમ ભાઈએ હજાર આપ્યા | udhaar.pay | cust=salim amt=1000
| દેસાઈ બેનને પૈસા યાદ કરાવો | udhaar.remind | cust=desai
| અડધો કિલો રવો અને એક મેગી આપો | order.read | items=sooji,maggi
| આજની રોકડ 9100, મેગી ખલાસ | day.close | amt=9100 item=maggi
| હમણાં લખ્યું તે કાઢી નાખો | undo.last |
| પેટ્રોલના 300 ગયા | expense.add | amt=300
| અંગ્રેજીમાં બોલો | settings.lang | lang=en
stationery | રબર કેટલા છે | stock.level | item=eraser
dairy | ઘી કેટલું બાકી છે | stock.level |
fruitveg | બે કિલો બટાકા, એક કિલો ડુંગળી | order.read | items=potato,onion
`],
];

export const HELDOUT = readCases(RAW);
