/* Questions the way shop owners type and say them: short, misspelt, mixed scripts, number words.
   One per line: shop | text | intent | expected details. A blank shop means kirana.
   Details: item, items, cust, amt, qty, date, sup, lang, new, unknown, season, what (all optional). */
import type { LangCode, ShopTypeId } from "../../data/types.ts";
import type { IntentId } from "../nlu.ts";

export type Case = { lang: LangCode; shop: ShopTypeId; text: string; intent: IntentId; want: Record<string, string> };

const RAW: [LangCode, string][] = [
  ["en", `
| when did gupta ji last pay | udhaar.get | cust=gupta
| how much has gupta ji paid so far | udhaar.get | cust=gupta
| how much gst do i have to pay | limits |
| Write ₹900 as an expense | expense.add | amt=900
| what was written today | log.list |
| is maggi finished? | stock.level | item=maggi
| last month's sales | sales.total | date=last_month
| how were last week's sales | sales.total | date=last_week
| what did raju write today | log.list |
| show me today's entries | log.list |
| what have you saved so far today | log.list |
| stock came in 10 maggi 5 bread | stock.purchase | items=maggi,bread
| send a reminder to everyone who owes me | udhaar.remind |
| my bank account is frozen what do i do | limits |
| what did i sell for cash today | sales.total | date=today
| how much will i sell tomorrow | sales.total |
| how much did we sell today | sales.total | date=today
| Today's sales? | sales.total | date=today
| what was yesterdays sale | sales.total | date=yesterday
| total business this week | sales.total | date=this_week
| sales last month | sales.total | date=last_month
| how was monday | sales.total | date=weekday
| how much cash came in today | sales.total | date=today
| how much maggi did i sell yesterday | sales.item | item=maggi date=yesterday
| How many bread packets sold today | sales.item | item=bread date=today
| best selling items this month | sales.top | date=this_month
| what sold the most yesterday | sales.top | date=yesterday
| which items are not moving | sales.top |
| slow moving stock | sales.top |
| is this week better than last week | sales.compare |
| compare today with yesterday | sales.compare |
| sold 2 bisleri for 40 cash | sale.record | item=water qty=2 amt=40
| how many maggi packets left | stock.level | item=maggi
| magi stock? | stock.level | item=maggi
| do we have enough sugar | stock.level | item=sugar
| is there any paneer left | stock.level | item=paneer
| aashirwad atta how much is there | stock.level | item=atta5
| tata salt remaining | stock.level | item=salt
| what's about to run out | stock.low |
| which items are low | stock.low |
| what should i order tomorrow | stock.reorder |
| make my order list | stock.reorder |
| what to buy from the HUL distributor | stock.reorder | sup=hul
| 5 boxes of parle g came in | stock.purchase | item=parleg
| received 20 kg sugar | stock.purchase | item=sugar qty=20
| add 48 maggi to stock | stock.purchase | item=maggi qty=48
| bread is finished | stock.soldout | item=bread
| we ran out of eggs | stock.soldout | item=eggs
| only 6 dettol soap left | stock.count | item=dettol qty=6
| counted 32 lifebuoy | stock.count | item=lifebuoy qty=32
| price of surf excel | price.get | item=surf
| how much is taj mahal tea | price.get | item=taj
| what do i sell colgate for | price.get | item=colgate
| set amul butter price to 62 | price.set | item=butter amt=62
| change the price of eggs to 210 | price.set | item=eggs amt=210
| show todays upi payments | pay.list | date=today
| did any money come in on gpay today | pay.list | date=today
| is any payment suspicious | pay.check |
| Is any payment suspicious? | pay.check |
| is the 5000 payment safe | pay.check | amt=5000
| someone sent 4800 and wants cash back | pay.check | amt=4800
| which regulars have stopped coming | cust.lapsed |
| who hasn't come in a while | cust.lapsed |
| who are my best customers | cust.top |
| tell me about mehta aunty | cust.info | cust=mehta
| when did iyer madam last visit | cust.info | cust=iyer
| how much does gupta ji owe | udhaar.get | cust=gupta
| sharma ji balance | udhaar.get | cust=sharma
| who owes me money | udhaar.list |
| total credit outstanding | udhaar.list |
| add 250 credit for salim bhai | udhaar.add | cust=salim amt=250
| write 1200 on verma ji's account | udhaar.add | cust=verma amt=1200
| joshi ji paid 500 | udhaar.pay | cust=joshi amt=500
| got 300 from patel bhai for his udhaar | udhaar.pay | cust=patel amt=300
| write a payment reminder for khan sahab | udhaar.remind | cust=khan
| remind desai ben politely | udhaar.remind | cust=desai
| 2 kg sugar, 1 litre oil, 4 maggi, 1 parle g | order.read | items=sugar,oil,maggi,parleg
| Hi, please send 1 bread, 2 milk, 6 eggs and 500g sugar | order.read | items=bread,milk,eggs,sugar
| close the day | day.close |
| cash today 7600, bread finished | day.close | amt=7600 item=bread
| undo the last entry | undo.last |
| that was wrong, remove it | undo.last |
| paid 1500 electricity bill | expense.add | amt=1500
| spent 200 on auto | expense.add | amt=200
| what did i spend this month | expense.list | date=this_month
| what needs my attention today | briefing |
| good morning | greet |
| thank you | thanks |
| what can you do | help |
| who are you | smalltalk |
| can i take a loan | limits |
| how do i file my gst return | limits |
| speak in marathi | settings.lang | lang=mr
| switch to english | settings.lang | lang=en
| speak slower | settings.speed |
| turn off the voice | settings.voice |
| what should i stock for the festival | stock.season |
stationery | how many classmate notebooks left | stock.level |
stationery | geometry box price | price.get | item=geometry
stationery | sold 12 photocopies | sale.record | item=xerox qty=12
stationery | what does the school office owe | udhaar.get | cust=school
stationery | 5 pens, 2 pencils, 1 eraser, 1 a4 rim | order.read | items=eraser,a4
medical | how many strips of digene left | stock.level | item=digene
medical | is this medicine safe for a child | limits |
medical | what dose should i give for fever | limits |
medical | ors sachet stock | stock.level | item=ors
hardware | 2 bags cement for salim contractor on credit | udhaar.add | cust=salim
hardware | asian paints apex price | price.get | item=apex
hardware | havells wire left? | stock.level | item=wire
mobile | tempered glass left | stock.level | item=glass
mobile | how many type c cables did we sell this week | sales.item | item=typec date=this_week
bakery | pav finished | stock.soldout | item=pav
bakery | how many samosa sold today | sales.item | item=samosa
bakery | what should we bake tomorrow | stock.reorder |
dairy | paneer stock | stock.level |
dairy | annapurna hotel balance | udhaar.get | cust=hotel
fruitveg | tomato price | price.get | item=tomato
fruitveg | change onion price to 38 | price.set | item=onion amt=38
fruitveg | what should i buy from the mandi tomorrow | stock.reorder | sup=mandi
`],
  ["hinglish", `
| sting 20 ka bika | sale.record | amt=20
| maggi 30 ka bika | sale.record | item=maggi amt=30
| 2 sting bike 20 ke | sale.record | amt=20
| 500 wale 2 recharge bike aaj | sale.record | amt=1000
| gupta ji ne kitna diya | udhaar.get | cust=gupta
| gupta ji ne kab diya tha | udhaar.get | cust=gupta
| gupta ji ne is mahine kitna diya | udhaar.get | cust=gupta
| gst file kar do | limits |
| wo wala hisaab | udhaar.get |
| uska hisaab | udhaar.get |
| wo wala | unknown |
| woh wala bill | unknown |
| bijli ka bill | expense.list |
| petrol ka kharcha likho | expense.add |
| cough syrup kitna bacha hai | stock.level |
| aaj kya kya likha gaya | log.list |
| maggi khatam ho gaya kya | stock.level | item=maggi
| maggi khatam hai kya | stock.level | item=maggi
| pani ka bill 300 bhara | expense.add | amt=300
| makaan malik ko 12000 diye | expense.add | amt=12000
| raju ne kya kya likha | log.list |
| helper ne aaj kya likha | log.list |
| aaj ki entry dikhao | log.list |
| kal kya kya likha tha | log.list | date=yesterday
| sharma ji ke khate mein kya likha hai | udhaar.get | cust=sharma
| kal bijli ka bill bharna hai likh lo | note.add |
| maal aaya 10 maggi 5 bread | stock.purchase | items=maggi,bread
| maal aa gaya maggi 10 bread 5 | stock.purchase | items=maggi,bread
| order aaya 10 maggi 5 bread | order.read | items=maggi,bread
| sabko udhaar ka reminder bhej do | udhaar.remind |
| mera account unfreeze karo | limits |
| aaj cash mein kya kya bika | sales.total | date=today
| kal kitni sale hogi | sales.total |
| aaj kitna dhandha hua | sales.total | date=today
| aaj ki bikri batao | sales.total | date=today
| kal kitne ka maal bika | sales.total | date=yesterday
| is hafte ka total kitna hua | sales.total | date=this_week
| parso ki sale | sales.total | date=daybefore
| pichle mahine kitni kamai hui | sales.total | date=last_month
| sunday ko kitna hua tha | sales.total | date=weekday
| maggi kitni biki aaj | sales.item | item=maggi date=today
| kal doodh kitna bika | sales.item | date=yesterday
| sabse zyada kya bikta hai | sales.top |
| aaj ka top item kaunsa hai | sales.top | date=today
| kaunsa maal pada hua hai bik nahi raha | sales.top |
| pichhle hafte ke mukable kaisa chal raha hai | sales.compare |
| 3 kurkure becha 30 cash | sale.record | item=kurkure qty=3 amt=30
| Maggi kitni bachi hai? | stock.level | item=maggi
| cheeni kitni hai | stock.level | item=sugar
| chini kitna kilo bacha h | stock.level | item=sugar
| parle ji ka stock | stock.level | item=parleg
| tel kitna pada hai | stock.level |
| surf ekcel bacha hai kya | stock.level | item=surf
| amul butter hai kya dukaan mein | stock.level | item=butter
| dahi kitna hai | stock.level | item=curd
| kya khatam hone wala hai | stock.low |
| kaunsa saman kam hai | stock.low |
| kal kya mangwana hai | stock.reorder | date=tomorrow
| order list banao | stock.reorder |
| parle wale se kya lena hai | stock.reorder |
| hul wale ka order bana do | stock.reorder | sup=hul
| 10 kilo chawal aaya | stock.purchase | qty=10
| maggi ki 2 peti aayi | stock.purchase | item=maggi
| aaj 30 packet doodh aa gaya | stock.purchase | qty=30
| ande khatam ho gaye | stock.soldout | item=eggs
| maggi khatam | stock.soldout | item=maggi
| sirf 5 colgate bache hain | stock.count | item=colgate qty=5
| gina to 14 rin nikle | stock.count | item=rin qty=14
| red label ka rate kya hai | price.get | item=tea
| toor dal kitne ki hai | price.get | item=toor
| kaju ka bhav | price.get | item=kaju
| doodh ka rate 28 kar do | price.set | amt=28
| maggi 15 rupaye kar do | price.set | item=maggi amt=15
| aaj kitna upi aaya | pay.list | date=today
| phonepe pe kitna aaya | pay.list |
| 4800 wala payment theek hai na | pay.check | amt=4800
| ek aadmi ne 5000 bheja aur cash wapas maang raha hai | pay.check | amt=5000
| kaun kaun se customer nahi aa rahe | cust.lapsed |
| purane grahak jo aana band ho gaye | cust.lapsed |
| sabse acche customer kaun hain | cust.top |
| mehta aunty kab aayi thi | cust.info | cust=mehta
| sharma ji ke bare me batao | cust.info | cust=sharma
| gupta ji pe kitna baaki hai | udhaar.get | cust=gupta
| patel bhai ka hisab | udhaar.get | cust=patel
| khan sahab ka kitna paisa baki h | udhaar.get | cust=khan
| kis kis ka udhar baki hai | udhaar.list |
| total kitna udhaar hai market mein | udhaar.list |
| gupta ji ko 200 udhaar likh do | udhaar.add | cust=gupta amt=200
| sharma ji ke naam 350 likho | udhaar.add | cust=sharma amt=350
| salim bhai ne 2 maggi udhaar li | udhaar.add | cust=salim item=maggi qty=2
| Ramesh ko 500 udhar diya | udhaar.add | new=Ramesh amt=500
| verma ji ke khate me paanch sau likh do | udhaar.add | cust=verma amt=500
| dedh sau rupaye khan sahab ke khate mein | udhaar.add | cust=khan amt=150
| joshi ji ne 500 diye | udhaar.pay | cust=joshi amt=500
| patel bhai se 1000 mile | udhaar.pay | cust=patel amt=1000
| gupta ji ne pura paisa de diya | udhaar.pay | cust=gupta
| sharma ji ka 300 jama karo | udhaar.pay | cust=sharma amt=300
| joshi ji ko yaad dila do paise ke liye | udhaar.remind | cust=joshi
| patel bhai ko payment ka msg likho | udhaar.remind | cust=patel
| bhaiya 2 kilo aata, 1 kilo cheeni, 4 maggi aur 1 surf bhej do | order.read | items=sugar,maggi,surf
| 1 tel 2 namak 5 parle g | order.read | items=salt,parleg
| dukaan band kar raha hu cash 9200 | day.close | amt=9200
| aaj galle mein 6500 cash hai, bread aur ande khatam | day.close | amt=6500
| galat likh diya hatao | undo.last |
| wapas lo | undo.last |
| bijli ka bill bhara 1800 | expense.add | amt=1800
| chai pani mein 150 kharch hue | expense.add | amt=150
| is mahine kitna kharcha hua | expense.list | date=this_month
| aaj kya kya karna hai | briefing |
| namaste | greet |
| shukriya bhai | thanks |
| tum kya kar sakte ho | help |
| tumhara naam kya hai | smalltalk |
| loan mil sakta hai kya | limits |
| gst kaise bharu | limits |
| marathi mein bolo | settings.lang | lang=mr
| hindi me baat karo | settings.lang | lang=hi
| thoda dheere bolo | settings.speed |
| awaaz band karo | settings.voice |
| diwali ke liye kya mangau | stock.season |
| holi ke liye kya rakhna chahiye | stock.season |
stationery | copy kitni bachi hai | stock.level |
stationery | natraj pencil ka rate | price.get | item=natraj
stationery | xerox kitne ka hai | price.get | item=xerox
stationery | aman ne 60 rupaye diye | udhaar.pay | cust=aman amt=60
stationery | riya ko 2 gel pen udhaar | udhaar.add | cust=riya item=gel qty=2
medical | eno kitna hai | stock.level | item=eno
medical | shaikh bhai ka udhaar | udhaar.get | cust=shaikh
medical | bukhar ki dawai batao | limits |
medical | crocin hai kya | stock.level | unknown=crocin
hardware | fevicol 1 kilo wala kitna hai | stock.level | item=fevicolsh
hardware | raju painter ka baaki | udhaar.get | cust=raju
hardware | bulb ka rate 95 kar do | price.set | item=bulb amt=95
hardware | cement ki 20 bori aayi | stock.purchase | item=cementbag qty=20
mobile | charger kitne bache hai | stock.level |
mobile | power bank ka daam | price.get | item=powerbank
mobile | recharge kitne hue aaj | sales.item | item=recharge
bakery | kal ke liye kya banana hai | stock.reorder | date=tomorrow
bakery | samosa khatam ho gaya | stock.soldout | item=samosa
bakery | canteen wale ka hisaab | udhaar.get | cust=canteen
dairy | bhains ka doodh kitna bacha | stock.level | item=buffalo
dairy | paneer khula kitne ka hai | price.get | item=paneerloose
fruitveg | pyaz ka bhav 40 kar do | price.set | item=onion amt=40
fruitveg | tamatar kitna bacha hai | stock.level | item=tomato
fruitveg | aaj kela kitna bika | sales.item | item=banana
fruitveg | 2 kilo aloo, 1 kilo pyaaz, aadha kilo tamatar | order.read | items=potato,onion,tomato
`],
  ["hi", `
| गुप्ता जी ने कितना दिया | udhaar.get | cust=gupta
| आज क्या क्या लिखा गया | log.list |
| मैगी ख़त्म हो गई क्या | stock.level | item=maggi
| राजू ने क्या लिखा | log.list |
| आज की एंट्री दिखाओ | log.list |
| माल आया 10 मैगी 5 ब्रेड | stock.purchase | items=maggi,bread
| सबको उधार का रिमाइंडर भेज दो | udhaar.remind |
| मेरा अकाउंट फ्रीज हो गया | limits |
| कल कितनी बिक्री होगी | sales.total |
| आज कितनी बिक्री हुई? | sales.total | date=today
| कल का धंधा कैसा रहा | sales.total | date=yesterday
| इस महीने कितनी कमाई हुई | sales.total | date=this_month
| सोमवार को कितनी बिक्री हुई थी | sales.total | date=weekday
| आज कुल कितना हुआ | sales.total | date=today
| आज मैगी कितनी बिकी | sales.item | item=maggi date=today
| सबसे ज़्यादा क्या बिकता है | sales.top |
| कौन सा सामान नहीं बिक रहा | sales.top |
| पिछले हफ्ते से कम है या ज्यादा | sales.compare |
| दो बिसलेरी चालीस रुपये में बेची | sale.record | item=water qty=2 amt=40
| मैगी कितनी बची है | stock.level | item=maggi
| चीनी कितनी है | stock.level | item=sugar
| आटा कितना बचा है | stock.level | item=atta5
| दूध है क्या | stock.level |
| क्या क्या ख़त्म होने वाला है | stock.low |
| कौन सा सामान कम है | stock.low |
| कल क्या मंगवाना है | stock.reorder | date=tomorrow
| ऑर्डर की लिस्ट बना दो | stock.reorder |
| पचास किलो चावल आया | stock.purchase | qty=50
| मैगी के 48 पैकेट आए | stock.purchase | item=maggi qty=48
| ब्रेड ख़त्म हो गई | stock.soldout | item=bread
| अंडे खत्म | stock.soldout | item=eggs
| सिर्फ़ 7 विम बार बचे हैं | stock.count | item=vim qty=7
| तूर दाल का भाव क्या है | price.get | item=toor
| सर्फ़ एक्सेल कितने का है | price.get | item=surf
| मक्खन का दाम 60 कर दो | price.set | item=butter amt=60
| आज यूपीआई से कितना आया | pay.list | date=today
| आज के पेमेंट दिखाओ | pay.list | date=today
| पाँच हज़ार वाला पेमेंट ठीक है क्या | pay.check | amt=5000
| कोई गड़बड़ पेमेंट तो नहीं आया | pay.check |
| कौन से ग्राहक आजकल नहीं आ रहे | cust.lapsed |
| सबसे अच्छे ग्राहक कौन हैं | cust.top |
| मेहता आंटी आख़िरी बार कब आई थीं | cust.info | cust=mehta
| गुप्ता जी का कितना बाकी है | udhaar.get | cust=gupta
| शर्मा जी का हिसाब बताओ | udhaar.get | cust=sharma
| किसका उधार बाकी है | udhaar.list |
| कुल कितना उधार है | udhaar.list |
| गुप्ता जी के खाते में दो सौ लिखो | udhaar.add | cust=gupta amt=200
| वर्मा जी को 450 उधार दिया | udhaar.add | cust=verma amt=450
| सुरेश को तीन सौ उधार लिख दो | udhaar.add | new=सुरेश amt=300
| जोशी जी ने पाँच सौ रुपये दिए | udhaar.pay | cust=joshi amt=500
| पटेल भाई का 200 जमा कर लो | udhaar.pay | cust=patel amt=200
| ख़ान साहब को पैसे याद दिलाओ | udhaar.remind | cust=khan
| भैया एक किलो चीनी, दो पैकेट दूध और चार मैगी भेज दो | order.read | items=sugar,maggi
| आज गल्ले में 8500 कैश है | day.close | amt=8500
| दुकान बंद कर रहा हूँ | day.close |
| पिछली एंट्री वापस लो | undo.last |
| बिजली का बिल 2200 भरा | expense.add | amt=2200
| इस महीने का खर्च कितना है | expense.list | date=this_month
| आज क्या क्या करना है | briefing |
| नमस्ते | greet |
| धन्यवाद | thanks |
| आप क्या क्या कर सकते हैं | help |
| मुझे लोन चाहिए | limits |
| अंग्रेज़ी में बोलो | settings.lang | lang=en
| धीरे बोलो | settings.speed |
| आवाज़ बंद करो | settings.voice |
| त्योहार के लिए क्या मंगाऊँ | stock.season |
stationery | कॉपी कितनी बची है | stock.level |
stationery | रिया का उधार कितना है | udhaar.get | cust=riya
stationery | पेंसिल का दाम | price.get |
medical | विक्स कितना बचा है | stock.level | item=vicks
medical | बच्चे को कौन सी दवा दूँ | limits |
hardware | राजू पेंटर ने एक हज़ार दिए | udhaar.pay | cust=raju amt=1000
hardware | सीमेंट की कितनी बोरी बची है | stock.level | item=cementbag
mobile | चार्जर कितने बचे हैं | stock.level |
bakery | समोसे कितने बिके आज | sales.item | item=samosa
bakery | कल क्या बनाना है | stock.reorder |
dairy | पनीर कितना है | stock.level |
dairy | घी का भाव | price.get |
fruitveg | प्याज का भाव 35 कर दो | price.set | item=onion amt=35
fruitveg | आलू कितना बचा है | stock.level | item=potato
fruitveg | सागर होटल का हिसाब | udhaar.get | cust=sagar
`],
  ["mr", `
| गुप्तांनी किती दिले | udhaar.get | cust=gupta
| आज काय काय लिहिलं | log.list |
| मॅगी संपली का? | stock.level | item=maggi
| राजूने काय लिहिलं | log.list |
| आजच्या नोंदी दाखव | log.list |
| माल आला 10 मॅगी 5 ब्रेड | stock.purchase | items=maggi,bread
| राजूला 500 आगाऊ दिले | staff.add | amt=500
| मुलाला 300 आगाऊ दिले | staff.add | amt=300
| सगळ्यांना उधारीची आठवण पाठवा | udhaar.remind |
| उद्या किती विक्री होईल | sales.total |
| आज किती विक्री झाली | sales.total | date=today
| काल किती धंदा झाला | sales.total | date=yesterday
| या आठवड्यात किती विक्री झाली | sales.total | date=this_week
| आज मॅगी किती विकली | sales.item | item=maggi date=today
| सगळ्यात जास्त काय विकलं जातं | sales.top |
| काय विकलं जात नाही | sales.top |
| मागच्या आठवड्यापेक्षा कसं आहे | sales.compare |
| मॅगी किती शिल्लक आहे | stock.level | item=maggi
| साखर किती आहे | stock.level | item=sugar
| तांदूळ किती उरलाय | stock.level |
| maggi kiti urli aahe | stock.level | item=maggi
| काय संपत आलंय | stock.low |
| कोणता माल कमी आहे | stock.low |
| उद्या काय मागवायचं आहे | stock.reorder | date=tomorrow
| ऑर्डरची यादी कर | stock.reorder |
| 20 किलो साखर आली | stock.purchase | item=sugar qty=20
| ब्रेड संपला | stock.soldout | item=bread
| अंडी संपली | stock.soldout | item=eggs
| फक्त 6 कोलगेट उरले आहेत | stock.count | item=colgate qty=6
| तूर डाळीचा भाव काय आहे | price.get | item=toor
| साखर कितीला आहे | price.get | item=sugar
| बटरची किंमत 60 करा | price.set | item=butter amt=60
| आज यूपीआय ने किती आले | pay.list | date=today
| ५००० चं पेमेंट बरोबर आहे का | pay.check | amt=5000
| संशयास्पद पेमेंट आहे का | pay.check |
| कोणते गिऱ्हाईक येत नाहीत | cust.lapsed |
| सगळ्यात चांगले ग्राहक कोण | cust.top |
| मेहता आंटी कधी आल्या होत्या | cust.info | cust=mehta
| गुप्ता जींची उधारी किती | udhaar.get | cust=gupta
| जोशी जींकडे किती बाकी आहे | udhaar.get | cust=joshi
| कोणाची उधारी जुनी आहे? | udhaar.list |
| एकूण उधारी किती | udhaar.list |
| गुप्ता जींना 300 उधार लिही | udhaar.add | cust=gupta amt=300
| वर्मा जींच्या खात्यात पाचशे लिहा | udhaar.add | cust=verma amt=500
| जोशी जींनी 500 दिले | udhaar.pay | cust=joshi amt=500
| पटेल भाईंकडून हजार मिळाले | udhaar.pay | cust=patel amt=1000
| शर्मा जींना पैशाची आठवण करून दे | udhaar.remind | cust=sharma
| एक किलो साखर, दोन दूध, चार मॅगी पाठवा | order.read | items=sugar,maggi
| आज गल्ल्यात 7200 रोख आहे | day.close | amt=7200
| दुकान बंद करतोय | day.close |
| चुकलं, काढून टाक | undo.last |
| लाईट बिल 1600 भरलं | expense.add | amt=1600
| या महिन्यात किती खर्च झाला | expense.list | date=this_month
| आज काय काय करायचं आहे | briefing |
| नमस्कार | greet |
| धन्यवाद | thanks |
| तू काय करू शकतोस | help |
| कर्ज मिळेल का | limits |
| हिंदीत बोल | settings.lang | lang=hi
| हळू बोल | settings.speed |
| आवाज बंद कर | settings.voice |
| गणपतीसाठी काय मागवू | stock.season |
stationery | वही किती शिल्लक आहे | stock.level |
stationery | पेनाची किंमत | price.get |
medical | विक्स किती आहे | stock.level | item=vicks
hardware | सिमेंटच्या किती गोण्या आहेत | stock.level | item=cementbag
bakery | पाव संपला | stock.soldout | item=pav
bakery | उद्या काय बनवायचं | stock.reorder |
dairy | पनीर किती शिल्लक आहे | stock.level |
dairy | जोशी काकूंची उधारी | udhaar.get | cust=joshi
fruitveg | कांदा किती शिल्लक आहे | stock.level | item=onion
fruitveg | टोमॅटोचा भाव 30 करा | price.set | item=tomato amt=30
fruitveg | बटाटा कितीला | price.get | item=potato
`],
  ["gu", `
| ગુપ્તાજીએ કેટલા આપ્યા | udhaar.get | cust=gupta
| આજે શું શું લખ્યું | log.list |
| મેગી ખલાસ થઈ ગઈ? | stock.level | item=maggi
| રાજુએ શું લખ્યું | log.list |
| આજની નોંધ બતાવો | log.list |
| માલ આવ્યો 10 મેગી 5 બ્રેડ | stock.purchase | items=maggi,bread
| બધાને ઉધારનું રિમાઇન્ડર મોકલો | udhaar.remind |
| કાલે કેટલું વેચાણ થશે | sales.total |
| આજે કેટલું વેચાણ થયું | sales.total | date=today
| કાલે કેટલું વેચાણ થયું? | sales.total | date=yesterday
| આ અઠવાડિયે કેટલો ધંધો થયો | sales.total | date=this_week
| આજે મેગી કેટલી વેચાઈ | sales.item | item=maggi date=today
| સૌથી વધારે શું વેચાય છે | sales.top |
| કયો માલ વેચાતો નથી | sales.top |
| ગયા અઠવાડિયા કરતાં કેવું છે | sales.compare |
| મેગી કેટલી બાકી છે | stock.level | item=maggi
| ખાંડ કેટલી છે | stock.level | item=sugar
| ચોખા કેટલા બચ્યા છે | stock.level |
| maggi ketli baki che | stock.level | item=maggi
| શું ખતમ થવાનું છે | stock.low |
| કઈ વસ્તુ ઓછી છે | stock.low |
| કાલે શું મંગાવવાનું છે | stock.reorder | date=tomorrow
| ઓર્ડરની યાદી બનાવો | stock.reorder |
| 20 કિલો ખાંડ આવી | stock.purchase | item=sugar qty=20
| બ્રેડ ખતમ થઈ ગઈ | stock.soldout | item=bread
| ઈંડા ખલાસ | stock.soldout | item=eggs
| ફક્ત 6 કોલગેટ બચ્યા છે | stock.count | item=colgate qty=6
| તુવેર દાળનો ભાવ શું છે | price.get | item=toor
| ખાંડ કેટલાની છે | price.get | item=sugar
| બટરનો ભાવ 60 કરો | price.set | item=butter amt=60
| આજે યુપીઆઈથી કેટલા આવ્યા | pay.list | date=today
| 5000 નું પેમેન્ટ બરાબર છે | pay.check | amt=5000
| કોઈ શંકાસ્પદ પેમેન્ટ છે | pay.check |
| કયા ગ્રાહકો હમણાં નથી આવતા | cust.lapsed |
| સૌથી સારા ગ્રાહક કોણ છે | cust.top |
| મહેતા આંટી ક્યારે આવ્યા હતા | cust.info | cust=mehta
| ગુપ્તાજીનું ઉધાર કેટલું છે | udhaar.get | cust=gupta
| પટેલ ભાઈનો હિસાબ | udhaar.get | cust=patel
| કોની પાસે પૈસા બાકી છે | udhaar.list |
| કુલ ઉધાર કેટલું | udhaar.list |
| ગુપ્તાજીને 300 ઉધાર લખો | udhaar.add | cust=gupta amt=300
| પટેલ ભાઈના ખાતામાં પાંચસો લખો | udhaar.add | cust=patel amt=500
| જોશીજીએ 500 આપ્યા | udhaar.pay | cust=joshi amt=500
| શર્માજીને પૈસા યાદ કરાવો | udhaar.remind | cust=sharma
| એક કિલો ખાંડ, બે દૂધ, ચાર મેગી મોકલો | order.read | items=sugar,maggi
| આજે ગલ્લામાં 7200 રોકડા છે | day.close | amt=7200
| દુકાન બંધ કરું છું | day.close |
| છેલ્લી એન્ટ્રી પાછી લો | undo.last |
| લાઈટ બિલ 1600 ભર્યું | expense.add | amt=1600
| આ મહિને કેટલો ખર્ચ થયો | expense.list | date=this_month
| આજે શું શું કરવાનું છે | briefing |
| નમસ્તે | greet |
| આભાર | thanks |
| તમે શું કરી શકો | help |
| લોન મળશે | limits |
| હિન્દીમાં બોલો | settings.lang | lang=hi
| ધીમે બોલો | settings.speed |
| અવાજ બંધ કરો | settings.voice |
| દિવાળી માટે શું મંગાવું | stock.season |
stationery | નોટબુક કેટલી બાકી છે | stock.level |
medical | વિક્સ કેટલી છે | stock.level | item=vicks
hardware | સિમેન્ટની કેટલી થેલી છે | stock.level | item=cementbag
bakery | પાવ ખતમ | stock.soldout | item=pav
bakery | કાલે શું બનાવવાનું છે | stock.reorder |
dairy | પનીર કેટલું છે | stock.level |
dairy | ઘીનો ભાવ | price.get |
fruitveg | ડુંગળી કેટલી બાકી છે | stock.level | item=onion
fruitveg | ટામેટાનો ભાવ 30 કરો | price.set | item=tomato amt=30
fruitveg | બટાકા કેટલાના છે | price.get | item=potato
`],
];

const read = (raw: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const m of raw.matchAll(/(\w+)=(\S+)/g)) out[m[1]] = m[2];
  return out;
};

export const readCases = (raw: [LangCode, string][]): Case[] => raw.flatMap(([lang, block]) =>
  block
    .trim()
    .split("\n")
    .map((line) => {
      const [shop, text, intent, want] = line.split("|").map((x) => x.trim());
      return { lang, shop: (shop || "kirana") as ShopTypeId, text, intent: intent as IntentId, want: read(want ?? "") };
    }),
);
export const CASES = readCases(RAW);

/** Conversations: each line is a message and what it must lead to, in order. */
export type Turn = { say: string; intent: IntentId; want?: Record<string, string> };
const talk = (shop: ShopTypeId, name: string, lines: string): { shop: ShopTypeId; name: string; turns: Turn[] } => ({
  shop,
  name,
  turns: lines
    .trim()
    .split("\n")
    .map((l) => {
      const [say, intent, want] = l.split("|").map((x) => x.trim());
      return { say, intent: intent as IntentId, want: read(want ?? "") };
    }),
});

export const TALKS = [
  talk("kirana", "follow-up day", `
aaj ki sale? | sales.total | date=today
aur kal? | sales.total | date=yesterday
aur is hafte? | sales.total | date=this_week`),
  talk("kirana", "follow-up item", `
maggi kitni bachi hai | stock.level | item=maggi
aur parle g? | stock.level | item=parleg
aur cheeni? | stock.level | item=sugar
iska rate? | price.get | item=sugar`),
  talk("kirana", "still the same item", `
maggi kitni bachi hai | stock.level | item=maggi
kitne ka hai | price.get | item=maggi
kab khatam hogi | stock.level | item=maggi`),
  talk("kirana", "still the same item, in English", `
how much bread is left | stock.level | item=bread
what's the price | price.get | item=bread`),
  talk("kirana", "still the same item, in Hindi", `
मैगी कितनी बची है | stock.level | item=maggi
क्या रेट है | price.get | item=maggi`),
  talk("kirana", "still the same item, in Marathi", `
मॅगी किती उरली | stock.level | item=maggi
भाव काय | price.get | item=maggi`),
  talk("kirana", "still the same item, in Gujarati", `
મેગી કેટલી બચી છે | stock.level | item=maggi
ભાવ શું છે | price.get | item=maggi`),
  talk("kirana", "udhaar amended", `
gupta ji ko 500 udhaar likho | udhaar.add | cust=gupta amt=500
nahi, 400 likho | udhaar.add | cust=gupta amt=400
haan | confirm.yes |`),
  talk("kirana", "udhaar cancelled", `
sharma ji ke khate mein 200 likho | udhaar.add | cust=sharma amt=200
nahi rehne do | confirm.no |`),
  talk("kirana", "amount asked", `
gupta ji ko udhaar likho | udhaar.add | cust=gupta
paanch sau | udhaar.add | cust=gupta amt=500
theek hai | confirm.yes |`),
  talk("kirana", "person asked", `
500 udhaar likho | udhaar.add | amt=500
sharma ji | udhaar.add | cust=sharma amt=500
haan ji | confirm.yes |`),
  talk("kirana", "him", `
गुप्ता जी का उधार कितना है | udhaar.get | cust=gupta
उनको याद दिलाओ | udhaar.remind | cust=gupta
थोड़ा सख़्ती से | udhaar.remind | cust=gupta`),
  talk("kirana", "english thread", `
how much does joshi ji owe | udhaar.get | cust=joshi
draft a reminder for him | udhaar.remind | cust=joshi
he paid 300 | udhaar.pay | cust=joshi amt=300
yes | confirm.yes |`),
  talk("kirana", "price asked", `
maggi ka rate badalna hai | price.set | item=maggi
15 | price.set | item=maggi amt=15
haan | confirm.yes |`),
  talk("kirana", "marathi thread", `
मॅगी किती शिल्लक आहे | stock.level | item=maggi
आणि साखर? | stock.level | item=sugar
काल किती विक्री झाली | sales.total | date=yesterday`),
  talk("kirana", "gujarati thread", `
ગુપ્તાજીનું ઉધાર કેટલું છે | udhaar.get | cust=gupta
એમને રિમાઇન્ડર લખો | udhaar.remind | cust=gupta
હા | confirm.yes |`),
  talk("kirana", "change of mind", `
gupta ji ko 500 udhaar likho | udhaar.add | cust=gupta amt=500
aaj ki sale kitni hui | sales.total | date=today`),
  talk("stationery", "stationery thread", `
geometry box kitne bache hain | stock.level | item=geometry
aur eraser? | stock.level | item=eraser
riya ko 1 geometry box udhaar | udhaar.add | cust=riya item=geometry qty=1
haan | confirm.yes |`),
  talk("fruitveg", "sabzi thread", `
pyaz ka bhav | price.get | item=onion
40 kar do | price.set | item=onion amt=40
haan | confirm.yes |`),
  talk("bakery", "bakery thread", `
samosa kitne bike aaj | sales.item | item=samosa
aur kal? | sales.item | item=samosa date=yesterday
kal ke liye kitne banaye | stock.reorder |`),
];
