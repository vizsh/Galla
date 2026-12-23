/* The rest of the owner's day, scored before any change like final.ts: reminders, supplier dues, sums at the
   counter, losses, the helper, profit. Then whole breaths, where every entry has to come out right.
   The first scores are kept in eval/README.md. */
import type { LangCode } from "../../data/types.ts";
import { readCases } from "./cases.ts";

const RAW: [LangCode, string][] = [
  ["en", `
| remind me on friday to renew the shop licence | note.add | on=2026-12-25
| i need to pick up my son from school tomorrow at 1 | note.add | on=2026-12-23
| gupta ji told me he will settle his account next week | note.add | cust=gupta on=2026-12-29
| what were the things i asked you to remember for today | note.list |
| i paid the electricity bill | note.done |
| the parle agent left goods for 6200 which i will pay later | owe.add | payee=parle amt=6200
| gave the bread vendor 900 today | owe.pay | payee=bread amt=900
| which supplier should be paid first | owe.list |
| how much money is due to itc | owe.list | payee=itc
| bill is 268 and she handed me a 500 note, what do i return | sum | value=232
| what is 45 plus 120 plus 38 | sum | value=203
| if i buy at 80 and want 20 percent margin what should i charge | sum | value=96
| after all the costs what did i really make this month | profit |
| which goods give me the best margin | profit |
| 3 packets of bread went stale | loss.add | item=bread qty=3 why=spoilt
| two trays of eggs fell and broke | loss.add | item=eggs qty=2 why=broken
| how much did i lose in damaged goods this month | loss.list |
| the paneer is good only till saturday | expiry.add | item=paneer on=2026-12-26
| anything on the shelf about to expire | expiry.list |
| gave raju 1000 from his salary | staff.add | amt=1000
| raju took the day off today | staff.leave |
| how many days did my helper not come this month | staff.list |
| i took 3000 from the box for my house | home.take | amt=3000
| so how is my business really doing | shop.health |
| i sell so much but where does all the money go | shop.stuck |
| hardly anyone came today, why | shop.quiet |
| people around here have started ordering on zepto | shop.rivals |`],
  ["hinglish", `
| parso subah transport wale ko phone karna hai yaad dila dena | note.add | on=2026-12-24
| agle hafte dukaan ka licence renew karana hai bhulna mat | note.add | on=2026-12-29
| rao tai bol rahi thi 28 tarikh tak de dengi | note.add | on=2026-12-28
| verma ji ke liye kal subah 2 bread nikaal ke rakhna | note.add | cust=verma on=2026-12-23
| aaj mujhe kya kya kaam tha | note.list |
| bijli ka bill bhar aaya | note.done |
| parle wala 6200 ka maal chhod gaya paise baad mein dene hain | owe.add | payee=parle amt=6200
| amul wale bhaiya ko abhi 1500 pakda diye | owe.pay | payee=amul amt=1500
| sabse pehle kaunse company wale ko paisa dena padega | owe.list |
| hul wale ka kitna baaki chal raha hai | owe.list | payee=hul
| 268 ka saaman, 500 ka note diya, kitna lautaun | sum | value=232
| pachas rupaye mein kitni chini aayegi | sum | item=sugar
| 80 mein kharida, 20 percent kamana hai, kitne mein bechun | sum | value=96
| 24 ka dabba 480 ka aata hai to ek kitne ka pada | sum | value=20
| sab kharcha kaat ke haath mein kitna bach raha hai | profit |
| sabse zyada kamai kis saaman pe hoti hai | profit |
| doodh ke 4 packet phat gaye | loss.add | item=milk qty=4
| chuhe ne 2 packet maggi kutar diye | loss.add | item=maggi qty=2
| is mahine kitna maal barbaad hua | loss.list |
| fmcg stockist ko kharab maal mein se kya lautana hai | loss.list |
| paneer ki date shanivar tak ki hai | expiry.add | item=paneer on=2026-12-26
| kis kis cheez ki date nikalne wali hai | expiry.list |
| chhotu ko 300 advance de diye | staff.add | amt=300
| ladka aaj chutti maar gaya | staff.leave |
| raju ne is mahine kitni chutti li aur kitna advance liya | staff.list |
| biwi ko ghar kharch ke 3000 diye | home.take | amt=3000
| overall dhandha kaisa chal raha hai apna | shop.health |
| bikri to hoti hai par paisa dikhta nahi | shop.stuck |
| subah se koi aa hi nahi raha kya baat hai | shop.quiet |
| dmart ke saamne main kaise tikun | shop.rivals |`],
  ["hi", `
| परसों बैंक जाना है याद दिला देना | note.add | on=2026-12-24
| गुप्ता जी बोले सोमवार को पैसे दे देंगे | note.add | cust=gupta on=2026-12-28
| आज मुझे क्या क्या करना था | note.list |
| पारले वाले का 6200 का माल उधार आया | owe.add | payee=parle amt=6200
| अमूल वाले को 1500 रुपये दे दिए | owe.pay | payee=amul amt=1500
| किस सप्लायर का कितना बाकी है | owe.list |
| 268 का सामान हुआ 500 का नोट दिया कितने लौटाऊं | sum | value=232
| सारा खर्चा निकाल कर कितना बचा | profit |
| दो ट्रे अंडे गिर कर टूट गए | loss.add | item=eggs qty=2 why=broken
| इस महीने कितना माल बर्बाद हुआ | loss.list |
| पनीर शनिवार को एक्सपायर हो जाएगा | expiry.add | item=paneer on=2026-12-26
| किस माल की डेट निकलने वाली है | expiry.list |
| राजू को 300 एडवांस दे दिए | staff.add | amt=300
| राजू आज काम पर नहीं आया | staff.leave |
| घर खर्च के लिए 3000 निकाले | home.take | amt=3000
| मेरी दुकान का क्या हाल है | shop.health |
| बिक्री होती है पर पैसा हाथ में नहीं रहता | shop.stuck |
| आज ग्राहक इतने कम क्यों हैं | shop.quiet |`],
  ["mr", `
| परवा बँकेत जायचं आहे आठवण कर | note.add | on=2026-12-24
| गुप्ताजी सोमवारी पैसे देणार आहेत | note.add | cust=gupta on=2026-12-28
| आज मला काय काय करायचं होतं | note.list |
| पार्लेवाल्याचा 6200 चा माल उधारीवर आला | owe.add | payee=parle amt=6200
| अमूलवाल्याला 1500 दिले | owe.pay | payee=amul amt=1500
| कोणत्या सप्लायरला किती द्यायचे बाकी आहेत | owe.list |
| 268 चं सामान, 500 ची नोट दिली, किती परत देऊ | sum | value=232
| सगळा खर्च वजा करून किती उरले | profit |
| 2 ट्रे अंडी पडून फुटली | loss.add | item=eggs qty=2 why=broken
| पनीर शनिवारी एक्सपायर होणार आहे | expiry.add | item=paneer on=2026-12-26
| कोणत्या मालाची मुदत संपत आली आहे | expiry.list |
| राजूला 300 उचल दिली | staff.add | amt=300
| राजू आज कामाला आला नाही | staff.leave |
| घरखर्चासाठी 3000 काढले | home.take | amt=3000
| माझा धंदा कसा चालला आहे | shop.health |
| विक्री होते पण पैसे कुठे जातात | shop.stuck |`],
  ["gu", `
| પરમદિવસે બેંક જવાનું છે યાદ કરાવજે | note.add | on=2026-12-24
| ગુપ્તાજી સોમવારે પૈસા આપશે | note.add | cust=gupta on=2026-12-28
| આજે મારે શું શું કરવાનું હતું | note.list |
| પારલેવાળાનો 6200 નો માલ ઉધાર આવ્યો | owe.add | payee=parle amt=6200
| અમૂલવાળાને 1500 આપ્યા | owe.pay | payee=amul amt=1500
| કયા સપ્લાયરને કેટલા આપવાના બાકી છે | owe.list |
| 268 નો સામાન, 500 ની નોટ આપી, કેટલા પાછા આપું | sum | value=232
| બધો ખર્ચ કાઢીને કેટલા બચ્યા | profit |
| 2 ટ્રે ઈંડા પડીને ફૂટી ગયા | loss.add | item=eggs qty=2 why=broken
| પનીર શનિવારે એક્સપાયર થશે | expiry.add | item=paneer on=2026-12-26
| કયા માલની તારીખ નીકળવાની છે | expiry.list |
| રાજુને 300 ઉપાડ આપ્યો | staff.add | amt=300
| રાજુ આજે કામે નથી આવ્યો | staff.leave |
| ઘરખર્ચ માટે 3000 કાઢ્યા | home.take | amt=3000
| મારો ધંધો કેવો ચાલે છે | shop.health |
| વેચાણ તો થાય છે પણ પૈસા ક્યાં જાય છે | shop.stuck |`],
];

export const DESK = readCases(RAW);

/** One breath, and every entry that has to come out of it. */
export const BREATHS: [string, string][] = [
  ["gupta ji ko 180 udhaar, verma ji ne 300 diye, bread khatam", "credit gupta 180 + credit verma -300 + soldout bread"],
  ["aaj galle mein 9200 hai aur parle wale ko 2000 diye aur light bill bhi 1100 bhara", "close 9200 + owe parle -2000 + noted + expense Light Bill 1100"],
  ["sharma ji 120 rao tai 80 verma ji 240 teeno udhaar", "credit sharma 120 + new Rao tai 80 + credit verma 240"],
  ["10 bread aaye, 2 kharab nikle, bread wale ko 350 diye", "in bread 10 + loss bread 2 spoilt + owe bread -350"],
  ["gave verma ji 60 on credit and patel bhai paid 200 and we are out of sugar", "credit verma 60 + credit patel -200 + soldout sugar"],
  ["maggi khatam ho gayi hai aur kal bank jana hai", "soldout maggi + note todo 2026-12-23"],
  ["raju ko 200 advance diya aur ghar ke liye 1000 nikale", "staff Raju advance 200 + home 1000"],
  ["5 maggi biki 3 bread bike 2 surf excel bike", "sale maggi 5 + sale bread 3 + sale surf 2"],
  ["शर्मा जी को 120 उधार दिया, वर्मा जी ने 300 दिए, ब्रेड ख़त्म", "credit sharma 120 + credit verma -300 + soldout bread"],
  ["गल्ले में 9200 है और पारले वाले को 2000 दिए और कल बैंक जाना है", "close 9200 + owe parle -2000 + note todo 2026-12-23"],
  ["शर्माजींना 120 उधार दिले आणि वर्माजींनी 300 दिले आणि ब्रेड संपला", "credit sharma 120 + credit verma -300 + soldout bread"],
  ["શર્માજીને 120 ઉધાર આપ્યા અને વર્માજીએ 300 આપ્યા અને બ્રેડ ખલાસ", "credit sharma 120 + credit verma -300 + soldout bread"],
  ["patel bhai ne poora chuka diya, joshi ji ko 90 udhaar likh do", "credit patel -ALL + credit joshi 90"],
  ["2 surf excel aaye 4 parle g aaye 6 bread aaye", "in surf 2 + in parleg 4 + in bread 6"],
  ["sugar ka rate 48 kar do aur maggi ka 16", "price sugar 48 + price maggi 16"],
  ["kal doodh wale ko 1500 dene hain aur gupta ji shukravar ko paise denge", "owe amul 1500 + note promise 2026-12-25"],
  ["aaj ka cash 7600, sharma ji 200 udhaar le gaye, 3 ande ke tray toot gaye", "close 7600 + credit sharma 200 + loss eggs 3 broken"],
  ["verma ji 60\ngupta ji 90\njoshi ji 40\nsab udhaar", "credit verma 60 + credit gupta 90 + credit joshi 40"],
  ["got 20 bread and 10 milk, paid the bread man 600", "in bread 20 + in milk 10 + owe bread -600"],
  ["chai pe 40 kharcha, auto ka 60 diya, raju ko 100 advance", "expense Chai 40 + expense Auto 60 + staff Raju advance 100"],
];

/** How people talk with someone waiting at the counter: a name left hanging, goods named before their
    figures, a total that then goes on somebody's khata. Written while building, so never a first-sight score.
    Several lines are several messages; the result is what stands after the last one, "?" for a line that waits for a word. */
export const HURRIED: [string, string][] = [
  ["maggi khatam, gupta ji", "soldout maggi ? Gupta ji"],
  ["bread khatam doodh khatam sharma ji", "soldout bread + soldout milk ? Sharma ji"],
  ["aaj galle mein 8400 hai, sharma ji ko 250 udhaar diya, maggi khatam ho gayi, gupta ji", "close 8400 + credit sharma 250 + soldout maggi ? Gupta ji"],
  ["aaj galle mein 8400 hai, sharma ji ko 250 udhaar diya, gupta ji / gupta ji 300 / udhaar", "close 8400 + credit sharma 250 + credit gupta 300"],
  ["sharma ji 250, gupta 300, verma / sab udhaar", "credit sharma 250 + credit gupta 300 ? Verma"],
  ["sharma ji 250 aur gupta ji / udhaar", "credit sharma 250 ? Gupta ji"],
  ["gupta ji 300 / udhaar", "credit gupta 300"],
  ["HUL ka 8400 ka bill, 5 tarikh tak dena hai", "owe hul 8400"],
  ["HUL bill 8400, to be paid by 5 January", "owe hul 8400"],
  ["gupta ji 340 udhaar, 5 tarikh ko denge", "credit gupta 340 + note promise 2027-01-05"],
  ["gupta ji 340 udhaar, 5 ko denge", "credit gupta 340 + note promise 2027-01-05"],
  ["gupta ji ne 340 ka saman liya 10 tak denge", "credit gupta 340 + note promise 2027-01-10"],
  ["गुप्ता जी 340 उधार, 5 को देंगे", "credit gupta 340 + note promise 2027-01-05"],
  ["ગુપ્તા જી 340 ઉધાર, 5 સુધી આપશે", "credit gupta 340 + note promise 2027-01-05"],
  ["HUL ka 8400 ka bill, 5 ko dena hai", "owe hul 8400"],
  ["sharma ji ko phone karna hai 5 ko", "note todo 2027-01-05"],
  ["rent pay karna hai 5 ko", "note todo 2027-01-05"],
  ["kal ke liye 2 kilo paneer verma ji", "note keep 2026-12-23"],
  ["उद्यासाठी २ किलो पनीर वर्मा जी", "note keep 2026-12-23"],
  ["maggi khatam, kal ke liye 2 kilo paneer verma ji, raju ko 500 advance", "soldout maggi + note keep 2026-12-23 + staff Raju advance 500"],
  ["gupta ji 300 / wapas mile", "credit gupta -300"],
  ["2 maggi 1 dudh kitne ka hua / sharma ji ke khate mein likh do", "credit sharma 58"],
  ["2 maggi aur 1 bread ka total / sharma ji ko udhaar", "credit sharma 75"],
  ["bill 372, 300 diye / sharma ji ke khate mein", "credit sharma 72"],
  ["sharma ji ko udhaar / 200", "credit sharma 200"],
  ["372 ka bill 300 diye", "sum -72"],
  ["bill 372, gave 500", "sum 128"],
  ["gave 500 for 372, how much back", "sum 128"],
  ["372 hua 500 diye kitna wapas", "sum 128"],
  ["maggi 10, bread 5 aaya", "in maggi 10 + in bread 5"],
  ["maggi 10 bread 5 surf 3 aaya", "in maggi 10 + in bread 5 + in surf 3"],
  ["10 maggi 5 bread aaya", "in maggi 10 + in bread 5"],
  ["bread 20 maggi 12 bacha hai", "count bread 20 + count maggi 12"],
  ["bread 20, maggi 12, surf 6 ginti", "count bread 20 + count maggi 12 + count surf 6"],
  ["bread 5 maggi 10 bika", "sale bread 5 + sale maggi 10"],
  ["10 maggi 5 bread toot gaye", "loss maggi 10 broken + loss bread 5 broken"],
  ["sharma ji 250, maggi khatam", "soldout maggi ? Sharma ji"],
  ["मैगी 10 ब्रेड 5 आया", "in maggi 10 + in bread 5"],
  ["मॅगी 10 ब्रेड 5 आले", "in maggi 10 + in bread 5"],
  ["મેગી 10 બ્રેડ 5 આવ્યા", "in maggi 10 + in bread 5"],
  // Goods the shop never listed, said beside something else: they wait on the sheet, they are never dropped.
  ["verma ji ko 300 udhaar, crocin khatam", "credit verma 300 ? Crocin khatam"],
  ["crocin khatam, sharma ji 200 udhaar", "credit sharma 200 ? Crocin khatam"],
  ["crocin ke 20 patte aaye, sharma ji ko 300 udhaar, bijli ka bill 1200 diya", "credit sharma 300 + noted + expense Bijli Bill 1200 ? Crocin ke 20 patte aaye"],
  ["red bull khatam, maggi khatam, bread aaya 20", "soldout maggi + in bread 20 ? Red bull khatam"],
  ["maggi khatam, paper boat aaya 20", "soldout maggi ? Paper boat aaya 20"],
  ["crocin khatam aur dolo khatam", "- stock.soldout ? Crocin khatam, Dolo khatam"],
  ["gave sharma ji 300, crocin finished", "credit sharma 300 ? Crocin finished"],
  ["क्रोसिन खत्म, शर्मा जी को 300 उधार", "credit sharma 300 ? क्रोसिन खत्म"],
  ["क्रोसिन संपली, शर्मांना 300 उधार", "credit sharma 300 ? क्रोसिन संपली"],
  ["ક્રોસિન ખલાસ, શર્માજીને 300 ઉધાર", "credit sharma 300 ? ક્રોસિન ખલાસ"],
  // These have run out too, and are no goods at all.
  ["kaam khatam, sharma ji 200 udhaar", "credit sharma 200"],
  ["sharma ji 200 udhaar, saara maal khatam", "credit sharma 200"],
  // Another matter altogether while an order or a price is waiting.
  ["HUL ka order banao / mehta 340 / udhaar", "credit mehta 340"],
  ["maggi ka rate 16 kar do / gupta ji 300 / wapas mile", "price maggi 16 + credit gupta -300"],
];
