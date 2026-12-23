import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

/* A variety store. Also the starting point for any shop type Galla has no pack for yet. */
export const general: ShopPack = {
  id: "general",
  name: { en: "General & variety store", hi: "जनरल स्टोर", hinglish: "General store", mr: "जनरल स्टोअर", gu: "જનરલ સ્ટોર" },
  sampleName: "New Bharat General Stores",
  sampleArea: "Mira Road",
  avgBill: 150,
  billsPerDay: 60,
  upiShare: 0.57,
  creditShare: 0.04,
  hours: [9, 22],
  scale: 3.5,
  cats: parseLabels(`
household   | Household       | घरेलू सामान       | Ghar ka saaman | घरगुती साहित्य    | ઘરવખરી
plastic     | Plastic goods   | प्लास्टिक का सामान | Plastic saaman | प्लास्टिक वस्तू    | પ્લાસ્ટિક વસ્તુઓ
cleaning    | Cleaning        | सफ़ाई             | Safai          | स्वच्छता          | સફાઈ
electricals | Torch & cells   | टॉर्च और सेल       | Torch-cell     | टॉर्च व सेल        | ટોર્ચ અને સેલ
personal    | Personal care   | पर्सनल केयर        | Personal care  | वैयक्तिक           | પર્સનલ કેર
pooja       | Pooja items     | पूजा का सामान      | Pooja saaman   | पूजा साहित्य       | પૂજા સામગ્રી
seasonal    | Seasonal        | मौसमी माल          | Mausami maal   | हंगामी माल         | મોસમી માલ
stationery  | Cards & wrap    | कार्ड और रैपर       | Card-wrapper   | कार्ड व रॅपर        | કાર્ડ અને રેપર
`),
  groups: parseGroups(`
plastic | plastic, plastic ka saaman, प्लास्टिक, પ્લાસ્ટિક
`),
  items: parseItems(
    `
umbrella    | Umbrella                  | pc     | 350 | seasonal    | seasonal | 0.3  | 12  | umbrella, chhata, chata, chhatri, छाता, छत्री, છત્રી | छाता/छत्री/છત્રી
raincoat    | Raincoat                  | pc     | 450 | seasonal    | seasonal | 0.1  | 6   | raincoat, rain coat, रेनकोट, રેઇનકોટ
kite        | Kite                      | pc     | 10  | seasonal    | seasonal | 0.3  | 100 | kite, kites, patang, patangi, पतंग, પતંગ | पतंग/पतंग/પતંગ
manja       | Manja (kite string)       | pc     | 120 | seasonal    | seasonal | 0.1  | 10  | manja, maanja, firki, मांजा, फिरकी, માંજો, ફીરકી
rakhi       | Rakhi                     | pc     | 30  | seasonal    | seasonal | 0.05 | 50  | rakhi, राखी, રાખડી
gulal       | Holi Colours (gulal)      | pack   | 40  | seasonal    | seasonal | 0.05 | 50  | gulal, holi colour, holi color, rang, गुलाल, रंग, ગુલાલ
santa       | Santa Cap                 | pc     | 40  | seasonal    | seasonal | 0.05 | 50  | santa cap, christmas cap, सांता कैप
star        | Paper Lantern (kandil)    | pc     | 150 | seasonal    | seasonal | 0.03 | 20  | kandil, akash kandil, star, lantern, कंदील, आकाश कंदील, कंदिल
candle      | Candles (6)               | pack   | 40  | pooja       | seasonal | 0.6  | 24  | candle, candles, mombatti, mombati, मोमबत्ती, मेणबत्ती, મીણબત્તી
diya        | Clay Diyas (12)           | pack   | 60  | pooja       | seasonal | 0.2  | 20  | diya, diye, diyas, panti, दिया, दीये, दीया, पणती, દીવા
rangoli     | Rangoli Colours           | pack   | 50  | pooja       | seasonal | 0.2  | 20  | rangoli, रंगोली, રંગોળી
agarbatti   | Agarbatti                 | pack   | 30  | pooja       | fmcg     | 1.5  | 24  | agarbatti, agarbati, udbatti, अगरबत्ती, उदबत्ती, અગરબત્તી
torch       | LED Torch                 | pc     | 199 | electricals | fmcg     | 0.3  | 12  | torch, battery torch, टॉर्च, ટોર્ચ
battery     | Eveready AA (2)           | pack   | 40  | electricals | fmcg     | 1.5  | 24  | battery, batteries, cell, cells, eveready, बैटरी, सेल, બેટરી
bucket      | Plastic Bucket 16 L       | pc     | 180 | plastic     | plastic  | 0.4  | 10  | bucket, balti, baldi, बाल्टी, बादली, ડોલ
mug         | Plastic Mug               | pc     | 40  | plastic     | plastic  | 0.6  | 24  | mug, mugga, मग, ટમ્બલર, મગ
dustbin     | Dustbin                   | pc     | 150 | plastic     | plastic  | 0.3  | 10  | dustbin, kachra dabba, kachre ka dabba, डस्टबिन, कचरा डब्बा, કચરાપેટી
container   | Storage Container Set     | set    | 299 | plastic     | plastic  | 0.3  | 6   | container, containers, dabba, dabbe, डिब्बा, डबा, ડબ્બો
bottle      | Water Bottle 1 L          | pc     | 120 | plastic     | plastic  | 0.6  | 12  | water bottle, bottle, बोतल, बाटली, બોટલ
lunchbox    | Lunch Box                 | pc     | 220 | plastic     | plastic  | 0.4  | 10  | lunch box, tiffin, tiffin box, टिफिन, डबा, ટિફિન
hanger      | Hangers (6)               | pack   | 60  | plastic     | plastic  | 0.6  | 24  | hanger, hangers, हैंगर, હેંગર
broom       | Broom (jhadu)             | pc     | 90  | cleaning    | plastic  | 1    | 12  | broom, jhadu, jhaadu, kharata, केरसुणी, झाड़ू, झाडू, સાવરણી | झाड़ू/झाडू/સાવરણી
mop         | Floor Mop                 | pc     | 250 | cleaning    | plastic  | 0.3  | 6   | mop, pocha, पोछा, મોપ, પોતું
phenyl      | Phenyl 1 L                | bottle | 90  | cleaning    | fmcg     | 1    | 12  | phenyl, phenol, phinail, फिनाइल, फिनेल, ફિનાઇલ
naphthalene | Naphthalene Balls         | pack   | 40  | cleaning    | fmcg     | 0.6  | 24  | naphthalene, naphthalene balls, dambar goli, डांबर गोळ्या, नेफ़थलीन
coil        | Mosquito Coil (10)        | pack   | 45  | household   | fmcg     | 1.5  | 24  | coil, mosquito coil, macchar coil, kachhua, कॉइल, मच्छर कॉइल, કોઇલ
rope        | Clothesline Rope          | pc     | 50  | household   | plastic  | 0.4  | 24  | rope, rassi, dori, रस्सी, दोरी, દોરડું
rattrap     | Rat Trap                  | pc     | 120 | household   | plastic  | 0.1  | 6   | rat trap, chuhedani, chuha, चूहेदानी, उंदराचा पिंजरा
polish      | Shoe Polish               | pc     | 45  | household   | fmcg     | 0.4  | 24  | shoe polish, polish, cherry blossom, पॉलिश, પોલિશ
lock        | Padlock                   | pc     | 180 | household   | plastic  | 0.2  | 10  | lock, padlock, tala, taala, ताला, कुलूप, તાળું
comb        | Comb                      | pc     | 20  | personal    | fmcg     | 0.8  | 50  | comb, kanghi, kangi, कंघी, कंगवा, કાંસકો
mirror      | Mirror                    | pc     | 60  | personal    | plastic  | 0.2  | 12  | mirror, aaina, sheesha, आईना, शीशा, आरसा, અરીસો
toothbrush  | Toothbrush                | pc     | 25  | personal    | fmcg     | 1.4  | 48  | toothbrush, tooth brush, brush, टूथब्रश, ટૂથબ્રશ
shampoo     | Shampoo Sachets (strip)   | strip  | 32  | personal    | fmcg     | 1.2  | 24  | shampoo, sachet, शैम्पू, શેમ્પૂ
hairoil     | Hair Oil 100 ml           | bottle | 60  | personal    | fmcg     | 0.8  | 24  | hair oil, baal ka tel, बालों का तेल, केसांचे तेल, વાળનું તેલ
giftwrap    | Gift Wrap Sheet           | pc     | 15  | stationery  | seasonal | 1    | 50  | gift wrap, wrapping paper, gift paper, गिफ्ट पेपर
card        | Greeting Card             | pc     | 30  | stationery  | seasonal | 0.6  | 50  | greeting card, card, greeting, ग्रीटिंग कार्ड, કાર્ડ
`,
    0.7,
  ),
  suppliers: parseSuppliers(`
plastic  | Plastic and household wholesaler | प्लास्टिक होलसेलर   | 2   | wholesaler  | plastic wala, wholesaler, होलसेलर
fmcg     | FMCG stockist                    | एफएमसीजी स्टॉकिस्ट  | 1,4 | distributor | stockist, fmcg, स्टॉकिस्ट
seasonal | Seasonal goods agent             | सीज़नल माल एजेंट    | 6   | distributor | agent, seasonal, एजेंट
`),
  customers: parseCustomers(`
pinto   | Pinto aunty        | पिंटो आंटी          | household | 320  | 14 | candle santa card giftwrap     | n | 0  | pinto.m•••@oksbi
yadav   | Yadav ji           | यादव जी            | household | 210  | 10 | phenyl coil broom             | y | 0  | 98•••••230@paytm
school  | Saraswati school   | सरस्वती स्कूल        | office    | 1500 | 30 | dustbin broom phenyl bucket   | y | 0  | school.ss•••@okaxis
kids    | Arjun and Tanya    | अर्जुन-तान्या         | household | 80   | 6  | kite manja                    | n | 0  | 97•••••870@ybl
salon   | Raj salon          | राज सैलून           | business  | 600  | 10 | comb mirror shampoo hairoil   | y | 0  | raj.salon•••@okicici
temple  | Temple trust office | मंदिर ट्रस्ट ऑफिस    | office    | 900  | 15 | agarbatti diya candle         | n | 32 | temple.trust•••@oksbi
gomes   | Gomes uncle        | गोम्स अंकल          | household | 260  | 12 | battery torch hanger          | n | 0  | gomes.j•••@ibl
khatri  | Khatri ben         | खत्री बेन           | household | 190  | 9  | container lunchbox bottle     | n | 0  | khatri.p•••@okhdfc
`),
  seasons: [
    {
      id: "christmas",
      name: { en: "Christmas", hi: "क्रिसमस", hinglish: "Christmas", mr: "ख्रिसमस", gu: "ક્રિસમસ" },
      peaks: ["2026-12-25", "2027-12-25"],
      lead: 12,
      tail: 2,
      boost: { santa: 40, star: 12, candle: 2.5, card: 3, giftwrap: 2.5 },
      words: ["christmas", "xmas", "new year", "क्रिसमस", "ख्रिसमस", "ક્રિસમસ"],
    },
    {
      id: "sankranti",
      name: { en: "Makar Sankranti", hi: "मकर संक्रांति", hinglish: "Sankranti", mr: "मकर संक्रांत", gu: "ઉત્તરાયણ" },
      peaks: ["2027-01-14", "2026-01-14"],
      lead: 12,
      tail: 1,
      boost: { kite: 40, manja: 40 },
      words: ["sankranti", "makar sankranti", "uttarayan", "patang", "kite", "संक्रांति", "संक्रांत", "उत्तरायण", "ઉત્તરાયણ", "પતંગ"],
    },
    {
      id: "diwali",
      name: { en: "Diwali", hi: "दिवाली", hinglish: "Diwali", mr: "दिवाळी", gu: "દિવાળી" },
      peaks: ["2026-11-08", "2027-10-29"],
      lead: 15,
      tail: 2,
      boost: { diya: 30, rangoli: 30, star: 25, candle: 4, giftwrap: 3 },
      words: ["diwali", "deepawali", "दिवाली", "दिवाळी", "દિવાળી"],
    },
    {
      id: "monsoon",
      name: { en: "Monsoon", hi: "बारिश", hinglish: "Baarish", mr: "पावसाळा", gu: "ચોમાસું" },
      peaks: ["2027-07-15", "2026-07-15"],
      lead: 35,
      tail: 50,
      boost: { umbrella: 12, raincoat: 15, coil: 1.8 },
      words: ["monsoon", "baarish", "barish", "rain", "बारिश", "पावसाळा", "पाऊस", "ચોમાસું", "વરસાદ"],
    },
    {
      id: "holi",
      name: { en: "Holi", hi: "होली", hinglish: "Holi", mr: "होळी", gu: "હોળી" },
      peaks: ["2027-03-22", "2026-03-04"],
      lead: 7,
      tail: 1,
      boost: { gulal: 60 },
      words: ["holi", "dhulivandan", "होली", "होळी", "धुलिवंदन", "હોળી"],
    },
    {
      id: "rakhi",
      name: { en: "Raksha Bandhan", hi: "रक्षाबंधन", hinglish: "Rakhi", mr: "रक्षाबंधन", gu: "રક્ષાબંધન" },
      peaks: ["2027-08-17", "2026-08-28"],
      lead: 10,
      tail: 0,
      boost: { rakhi: 80 },
      words: ["rakhi", "raksha bandhan", "राखी", "रक्षाबंधन", "રાખડી"],
    },
  ],
};
