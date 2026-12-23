import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

export const stationery: ShopPack = {
  id: "stationery",
  name: { en: "Stationery", hi: "स्टेशनरी", hinglish: "Stationery", mr: "स्टेशनरी", gu: "સ્ટેશનરી" },
  sampleName: "Saraswati Stationers",
  sampleArea: "Dadar West, Mumbai",
  avgBill: 95,
  billsPerDay: 70,
  upiShare: 0.58,
  creditShare: 0.04,
  hours: [8, 21],
  scale: 1.6,
  cats: parseLabels(`
notebooks | Notebooks        | कॉपियाँ          | Copy-notebook   | वह्या             | નોટબુક
pens      | Pens & pencils   | पेन-पेंसिल        | Pen-pencil      | पेन-पेन्सिल        | પેન-પેન્સિલ
art       | Art & craft      | आर्ट और क्राफ्ट    | Art-craft       | कला साहित्य        | આર્ટ અને ક્રાફ્ટ
paper     | Paper            | कागज़            | Kagaz           | कागद              | કાગળ
office    | Office supplies  | ऑफिस का सामान     | Office saaman   | ऑफिस साहित्य       | ઓફિસ સામાન
exam      | Exam needs       | परीक्षा का सामान   | Exam saaman     | परीक्षेचे साहित्य    | પરીક્ષા સામાન
services  | Services         | सेवाएँ           | Services        | सेवा               | સેવાઓ
`),
  groups: parseGroups(`
pen      | pen, pens, ball pen, kalam, पेन, कलम, પેન
pencil   | pencil, pencils, पेंसिल, पेन्सिल, પેન્સિલ
notebook | notebook, notebooks, copy, copies, note book, vahi, नोटबुक, कॉपी, वही, वही, નોટબુક, ચોપડો
marker   | marker, markers, मार्कर, માર્કર
glue     | glue, gum, gond, गोंद, ગુંદર
`),
  items: parseItems(
    `
nb172       | Classmate Notebook 172 pages     | pc   | 60  | notebooks | navneet | 8    | 24  | classmate, classmate notebook, क्लासमेट, ક્લાસમેટ | | notebook
nblong      | Classmate Long Book 240 pages    | pc   | 95  | notebooks | navneet | 3    | 24  | long book, longbook, long notebook, लॉन्ग बुक | | notebook
nbsmall     | Small Notebook 72 pages          | pc   | 20  | notebooks | navneet | 9    | 48  | small notebook, small copy, chhoti copy, choti copy, छोटी कॉपी | | notebook
register    | Register 200 pages               | pc   | 85  | notebooks | navneet | 1.5  | 20  | register, registar, रजिस्टर, રજિસ્ટર |
drawbook    | Drawing Book                     | pc   | 40  | art       | art     | 1.4  | 24  | drawing book, drawing copy, ड्रॉइंग बुक, ड्राइंग बुक |
reynolds    | Reynolds 045 Pen (blue)          | pc   | 10  | pens      | pens    | 20   | 50  | reynolds, renolds, rennolds, 045, blue pen, नीला पेन, रेनॉल्ड्स, रेनोल्ड्स | | pen
cello       | Cello Butterflow Pen             | pc   | 10  | pens      | pens    | 9    | 50  | cello, butterflow, butter flow, सेलो | | pen
gel         | Gel Pen                          | pc   | 10  | pens      | pens    | 7    | 50  | gel pen, gel, जेल पेन | | pen
blackpen    | Black Pen                        | pc   | 10  | pens      | pens    | 5    | 50  | black pen, kala pen, काला पेन, काळा पेन | | pen
parker      | Parker Vector Pen                | pc   | 350 | pens      | pens    | 0.08 | 10  | parker, पार्कर, પાર્કર | | pen
refill      | Pen Refill                       | pc   | 5   | pens      | pens    | 6    | 100 | refill, refil, रिफिल, રિફિલ |
apsara      | Apsara Platinum Pencil           | pc   | 6   | pens      | pens    | 14   | 100 | apsara, apsra, अप्सरा, અપ્સરા | | pencil
natraj      | Natraj Pencil                    | pc   | 5   | pens      | pens    | 9    | 100 | natraj, nataraj, नटराज | | pencil
eraser      | Eraser                           | pc   | 5   | pens      | pens    | 8    | 100 | eraser, rubber, rabar, खोडरबर, रबर, इरेज़र, રબર |
sharpener   | Sharpener                        | pc   | 5   | pens      | pens    | 6    | 100 | sharpener, sharpner, shapnar, chhilni, शार्पनर, छीलनी, શાર્પનર |
scale       | Scale 30 cm                      | pc   | 10  | pens      | pens    | 2    | 50  | scale, ruler, foot patti, फुटपट्टी, स्केल, ફૂટપટ્ટી |
geometry    | Camlin Geometry Box              | box  | 120 | art       | art     | 0.6  | 12  | geometry, geometry box, compass, compass box, कंपास, कंपास पेटी, जॉमेट्री, કંપાસ |
crayons     | Camlin Crayons (12)              | box  | 40  | art       | art     | 1    | 12  | crayons, crayon, wax colour, क्रेयॉन, ક્રેયોન |
sketch      | Camlin Sketch Pens (12)          | box  | 50  | art       | art     | 2    | 12  | sketch pen, sketch pens, sketchpen, sketch, स्केच पेन, સ્કેચ પેન |
watercolour | Water Colours                    | box  | 45  | art       | art     | 0.6  | 12  | water colour, water color, watercolour, वॉटर कलर |
fevicol     | Fevicol MR 50 g                  | tube | 25  | office    | art     | 2    | 24  | fevicol, fevicol mr, फेविकोल, ફેવિકોલ | | glue
fevistik    | Fevistik                         | pc   | 20  | office    | art     | 2    | 24  | fevistik, fevistick, glue stick, फेविस्टिक | | glue
a4          | JK Copier A4 Paper (500)         | ream | 330 | paper     | paper   | 0.5  | 5   | a4, a4 paper, copier paper, ream, rim, ए4, ए फोर, रिम |
chart       | Chart Paper                      | pc   | 10  | paper     | paper   | 5    | 100 | chart, chart paper, चार्ट, चार्ट पेपर, ચાર્ટ |
colourpaper | Colour Paper (pack)              | pack | 30  | paper     | paper   | 1.5  | 20  | colour paper, color paper, glazed paper, कलर पेपर, રંગીન કાગળ |
envelope    | Envelope                         | pc   | 2   | paper     | paper   | 4    | 100 | envelope, lifafa, liffafa, लिफ़ाफ़ा, लिफाफा, पाकीट, કવર |
tape        | Cello Tape                       | pc   | 20  | office    | pens    | 2    | 24  | tape, cello tape, sellotape, टेप, सेलोटेप, ટેપ |
stapler     | Kangaro Stapler                  | pc   | 90  | office    | pens    | 0.3  | 12  | stapler, kangaro, स्टेपलर, સ્ટેપલર |
pins        | Stapler Pins                     | box  | 15  | office    | pens    | 1    | 50  | pins, staple pins, stapler pin, stapler pins, पिन, स्टेपलर पिन |
highlighter | Highlighter                      | pc   | 25  | office    | pens    | 1    | 20  | highlighter, हाइलाइटर |
marker      | Permanent Marker                 | pc   | 25  | office    | pens    | 1    | 20  | permanent marker, permanent, परमानेंट मार्कर | | marker
wbmarker    | Whiteboard Marker                | pc   | 30  | office    | pens    | 0.8  | 20  | whiteboard marker, board marker, white board marker, व्हाइटबोर्ड मार्कर | | marker
folder      | File Folder                      | pc   | 15  | office    | paper   | 2    | 50  | file, folder, file folder, फाइल, फ़ाइल, ફાઇલ |
calculator  | Casio Calculator                 | pc   | 650 | office    | pens    | 0.15 | 5   | calculator, casio, कैलकुलेटर, कॅल्क्युलेटर, કેલ્ક્યુલેટર |
exampad     | Exam Pad                         | pc   | 60  | exam      | navneet | 0.8  | 12  | exam pad, writing pad, clipboard, pad, एग्जाम पैड, पॅड, પેડ |
xerox       | Photocopy (per page)             | svc  | 2   | services  | -       | 120  | 1   | xerox, zerox, photocopy, photo copy, ज़ेरॉक्स, जेरॉक्स, झेरॉक्स, ઝેરોક્સ | | | svc, m=0.35
print       | Colour Print (per page)          | svc  | 10  | services  | -       | 14   | 1   | print, printout, print out, colour print, प्रिंट, प्रिंटआउट, પ્રિન્ટ | | | svc, m=0.4
lamination  | Lamination                       | svc  | 20  | services  | -       | 3    | 1   | lamination, laminate, लेमिनेशन, लॅमिनेशन | | | svc, m=0.3
`,
    0.7,
  ),
  suppliers: parseSuppliers(`
navneet | Notebook distributor     | नोटबुक डिस्ट्रीब्यूटर | 2   | distributor | notebook wala, classmate, navneet, copy wala, नोटबुक वाला
pens    | Pen and pencil wholesaler | पेन-पेंसिल होलसेलर  | 1,4 | wholesaler  | pen wala, pencil wala, wholesaler, पेन वाला
paper   | Paper dealer             | पेपर डीलर           | 6   | wholesaler  | paper wala, kagaz wala, पेपर वाला, कागज़ वाला
art     | Art supplies agent       | आर्ट सप्लाई एजेंट     | 3   | distributor | camlin, art wala, colour wala, आर्ट वाला
`),
  customers: parseCustomers(`
riya     | Riya (Class 10)          | रिया              | student   | 85   | 5  | nb172 reynolds gel highlighter     | n | 0  | riya.s•••@ybl
aman     | Aman (Class 8)           | अमन              | student   | 60   | 7  | nbsmall apsara eraser sharpener    | n | 0  | 98•••••118@paytm
sneha    | Sneha (college)          | स्नेहा             | student   | 140  | 6  | register reynolds xerox print      | n | 16 | sneha.p•••@okhdfc
school   | School office            | स्कूल ऑफिस         | office    | 1800 | 14 | a4 chart marker pins               | y | 0  | school.off•••@oksbi
coaching | Coaching class (Kale sir) | काळे सर क्लासेस      | business  | 950  | 7  | a4 wbmarker xerox register         | y | 0  | kale.classes•••@okaxis
advocate | Advocate office          | वकील ऑफिस          | office    | 620  | 10 | a4 folder envelope xerox           | y | 0  | adv.office•••@ybl
ca       | CA office                | सीए ऑफिस           | office    | 780  | 12 | a4 folder register pins            | n | 31 | ca.office•••@okicici
kabir    | Kabir (Class 5)          | कबीर              | student   | 70   | 9  | crayons sketch drawbook            | n | 0  | 97•••••560@ybl
farhan   | Farhan (college)         | फरहान             | student   | 110  | 4  | xerox print reynolds               | n | 0  | farhan.k•••@ibl
anjali   | Anjali madam (teacher)   | अंजली मैडम         | household | 260  | 10 | chart sketch colourpaper fevicol   | n | 0  | anjali.t•••@oksbi
`),
  seasons: [
    {
      id: "school",
      name: { en: "School reopening", hi: "स्कूल खुलना", hinglish: "School khulna", mr: "शाळा सुरू", gu: "શાળા શરૂ" },
      peaks: ["2027-06-12", "2026-06-12"],
      lead: 20,
      tail: 20,
      boost: { notebooks: 3, geometry: 4, pens: 1.6, art: 1.8 },
      words: ["school", "school opening", "admission", "new session", "स्कूल", "शाळा", "શાળા", "સ્કૂલ"],
    },
    {
      id: "exams",
      name: { en: "Board exams", hi: "बोर्ड परीक्षा", hinglish: "Board exam", mr: "बोर्ड परीक्षा", gu: "બોર્ડ પરીક્ષા" },
      peaks: ["2027-02-25", "2026-02-25"],
      lead: 25,
      tail: 25,
      boost: { exampad: 4, pens: 1.8, geometry: 1.5, xerox: 1.6 },
      words: ["exam", "exams", "board", "board exam", "pariksha", "pariksha", "परीक्षा", "एग्जाम", "પરીક્ષા"],
    },
    {
      id: "diwali",
      name: { en: "Diwali", hi: "दिवाली", hinglish: "Diwali", mr: "दिवाळी", gu: "દિવાળી" },
      peaks: ["2026-11-08", "2027-10-29"],
      lead: 12,
      tail: 2,
      boost: { colourpaper: 2.5, art: 1.3, envelope: 2 },
      words: ["diwali", "deepawali", "दिवाली", "दिवाळी", "દિવાળી"],
    },
  ],
};
