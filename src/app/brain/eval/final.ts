/* The honest score. Written after everything else and scored before any change; the first result
   is kept in eval/README.md. Never add these to training. Same format as cases.ts. */
import type { LangCode } from "../../data/types.ts";
import { readCases } from "./cases.ts";

const RAW: [LangCode, string][] = [
  ["en", `
| how did the shop do on saturday | sales.total | date=weekday
| give me this months figure so far | sales.total | date=this_month
| did butter sell well this week | sales.item | item=butter date=this_week
| which goods bring in the most money | sales.top |
| compare my sale with last week | sales.compare |
| how many packets of parle g are lying in the shop | stock.level | item=parleg
| anything i will be short of soon | stock.low |
| what do i order for tomorrow morning | stock.reorder |
| the bread guy left 20 loaves | stock.purchase | item=bread qty=20
| surf excel is all sold | stock.soldout | item=surf
| what do we charge for a dairy milk | price.get | item=dairymilk
| raise bread to 50 rupees | price.set | item=bread amt=50
| show me the money that came by upi | pay.list |
| got 9999 from a number i dont recognise | pay.check | amt=9999
| what does iyer madam normally pick up | cust.info | cust=iyer
| people who have stopped visiting my shop | cust.lapsed |
| does rahul still owe me anything | udhaar.get | cust=rahul
| add 340 to verma ji's account | udhaar.add | cust=verma amt=340
| joshi ji cleared his 500 | udhaar.pay | cust=joshi amt=500
| draft a payment reminder for patel bhai | udhaar.remind | cust=patel
| please keep 3 maggi 2 bread and 1 surf ready | order.read | items=maggi,bread,surf
| cash is 8100 and we ran out of maggi | day.close | amt=8100 item=maggi
| scrap the last thing i said | undo.last |
| spent 200 on auto today | expense.add | amt=200
| total expenses of last month | expense.list | date=last_month
| tell me what is important right now | briefing |
| tell me a joke about cats | unknown |
hardware | how much does rakesh electrician owe | udhaar.get |
medical | is crocin good for a baby | limits |
`],
  ["hinglish", `
| aaj ka galla bolo | sales.total | date=today
| pichle mahine total kitni bikri hui thi | sales.total | date=last_month
| is hafte doodh kitna gaya | sales.item | date=this_week
| sabse zyada paisa kis item se aata hai | sales.top |
| aaj ka din kal se accha gaya kya | sales.compare |
| colgate ke kitne tube hai abhi | stock.level | item=colgate
| kaunsa saman 2 din me khatam hoga | stock.low |
| parson ke liye order ki list banao | stock.reorder |
| bread wale ne 25 packet diye | stock.purchase | item=bread
| good day khatam ho gaya hai bhai | stock.soldout |
| maine abhi gina 14 maggi hai | stock.count | item=maggi qty=14
| ek kilo cheeni ka kya lete ho | price.get | item=sugar
| dahi ka naya rate 45 likh do | price.set | item=curd amt=45
| aaj online wale payment batao | pay.list | date=today
| kisi ne 12000 bheja hai mujhe shak hai | pay.check | amt=12000
| khan sahab kab aaye the aakhri baar | cust.info | cust=khan
| jo log pehle roz aate the ab nahi aate unki list | cust.lapsed |
| fernandes aunty ke paas kitna baki reh gaya | udhaar.get | cust=fernandes
| mehta aunty ke hisaab me 260 chadha do | udhaar.add | cust=mehta amt=260
| gupta ji ne poore 1500 chuka diye | udhaar.pay | cust=gupta amt=1500
| salim bhai ko payment yaad dila do | udhaar.remind | cust=salim
| uncle ek bread do doodh aur 5 anda dena | order.read | items=bread,eggs
| shutter gira raha hu galle me 7700 hai | day.close | amt=7700
| arre nahi pichhla wala hata do | undo.last |
| safai wale ko 100 rupaye diye | expense.add | amt=100
| kharcha kitna hua aaj tak is mahine | expense.list | date=this_month
| subah subah kya kaam hai aaj | briefing |
| aaj cricket me kaun jeeta | unknown |
stationery | pen ka stock dekho | stock.level |
mobile | aaj kitne recharge hue | sales.item | date=today
`],
  ["hi", `
| पिछले महीने कुल कितनी बिक्री हुई थी | sales.total | date=last_month
| इस हफ़्ते मक्खन कितना गया | sales.item | item=butter date=this_week
| सबसे ज़्यादा पैसा किस सामान से आता है | sales.top |
| आज का दिन कल से अच्छा गया क्या | sales.compare |
| अभी कितने अंडे हैं | stock.level | item=eggs
| कौन सा सामान दो दिन में ख़त्म होगा | stock.low |
| ब्रेड वाले ने 25 पैकेट दिए | stock.purchase | item=bread
| पारले जी ख़त्म हो गया है | stock.soldout | item=parleg
| एक किलो चीनी का क्या लेते हो | price.get | item=sugar
| दही का नया रेट 45 लिख दो | price.set | item=curd amt=45
| किसी ने 12000 भेजा है, मुझे शक है | pay.check | amt=12000
| ख़ान साहब आख़िरी बार कब आए थे | cust.info | cust=khan
| मेहता आंटी के हिसाब में 260 चढ़ा दो | udhaar.add | cust=mehta amt=260
| गुप्ता जी ने पूरे 1500 चुका दिए | udhaar.pay | cust=gupta amt=1500
| सलीम भाई को पेमेंट याद दिला दो | udhaar.remind | cust=salim
| शटर गिरा रहा हूँ, गल्ले में 7700 है | day.close | amt=7700
| पिछला वाला हटा दो | undo.last |
| सफ़ाई वाले को 100 रुपये दिए | expense.add | amt=100
| आज सुबह क्या काम है | briefing |
| एक कविता सुनाओ | unknown |
`],
  ["mr", `
| मागच्या महिन्यात एकूण किती विक्री झाली | sales.total | date=last_month
| सगळ्यात जास्त पैसे कशातून येतात | sales.top |
| आजचा दिवस कालपेक्षा चांगला गेला का | sales.compare |
| आत्ता अंडी किती आहेत | stock.level | item=eggs
| दोन दिवसात कोणता माल संपेल | stock.low |
| ब्रेडवाल्याने 25 पाकिटं दिली | stock.purchase | item=bread
| पार्ले जी संपलंय | stock.soldout | item=parleg
| एक किलो साखरेचा भाव काय घेता | price.get | item=sugar
| कोणीतरी 12000 पाठवलेत, मला शंका आहे | pay.check | amt=12000
| खान साहेब शेवटचे कधी आले होते | cust.info | cust=khan
| मेहता आंटींच्या हिशोबात 260 टाक | udhaar.add | cust=mehta amt=260
| गुप्ता जींनी पूर्ण 1500 फेडले | udhaar.pay | cust=gupta amt=1500
| सलीम भाईंना पैशांची आठवण करून दे | udhaar.remind | cust=salim
| शटर बंद करतोय, गल्ल्यात 7700 आहेत | day.close | amt=7700
| मागची नोंद काढ | undo.last |
| सफाईवाल्याला 100 रुपये दिले | expense.add | amt=100
| आज सकाळी काय काम आहे | briefing |
`],
  ["gu", `
| ગયા મહિને કુલ કેટલું વેચાણ થયું | sales.total | date=last_month
| સૌથી વધારે પૈસા શેમાંથી આવે છે | sales.top |
| આજનો દિવસ કાલ કરતાં સારો ગયો | sales.compare |
| અત્યારે ઈંડાં કેટલાં છે | stock.level | item=eggs
| બે દિવસમાં કયો માલ ખૂટી જશે | stock.low |
| બ્રેડવાળાએ 25 પેકેટ આપ્યા | stock.purchase | item=bread
| પારલે જી ખલાસ થઈ ગયું છે | stock.soldout | item=parleg
| એક કિલો ખાંડનું શું લો છો | price.get | item=sugar
| કોઈએ 12000 મોકલ્યા છે, મને શંકા છે | pay.check | amt=12000
| ખાન સાહેબ છેલ્લે ક્યારે આવ્યા હતા | cust.info | cust=khan
| મહેતા આંટીના હિસાબમાં 260 નાખો | udhaar.add | cust=mehta amt=260
| ગુપ્તાજીએ પૂરા 1500 ચૂકવ્યા | udhaar.pay | cust=gupta amt=1500
| સલીમ ભાઈને પૈસા યાદ કરાવી દો | udhaar.remind | cust=salim
| શટર બંધ કરું છું, ગલ્લામાં 7700 છે | day.close | amt=7700
| છેલ્લું કાઢી નાખો | undo.last |
| સફાઈવાળાને 100 રૂપિયા આપ્યા | expense.add | amt=100
| આજે સવારે શું કામ છે | briefing |
`],
];

export const FINAL = readCases(RAW);
