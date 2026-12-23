import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

/* Most of a bakery's shelf comes from its own oven, so "what to order" becomes "what to make tomorrow". */
export const bakery: ShopPack = {
  id: "bakery",
  name: { en: "Bakery & sweets", hi: "बेकरी और मिठाई", hinglish: "Bakery & mithai", mr: "बेकरी व मिठाई", gu: "બેકરી અને મીઠાઈ" },
  sampleName: "Royal Bakery & Sweets",
  sampleArea: "Bandra West, Mumbai",
  avgBill: 160,
  billsPerDay: 110,
  upiShare: 0.6,
  creditShare: 0.03,
  hours: [7, 22],
  scale: 1.5,
  cats: parseLabels(`
bread   | Bread & pav      | ब्रेड और पाव      | Bread-pav     | ब्रेड व पाव        | બ્રેડ અને પાંઉ
bakes   | Biscuits & toast | खारी-टोस्ट        | Khari-toast   | खारी-टोस्ट          | ખારી-ટોસ્ટ
cakes   | Cakes & pastry   | केक-पेस्ट्री       | Cake-pastry   | केक-पेस्ट्री         | કેક-પેસ્ટ્રી
savoury | Savoury          | नमकीन           | Namkeen       | फरसाण             | ફરસાણ
sweets  | Sweets           | मिठाई            | Mithai        | मिठाई              | મીઠાઈ
dairy   | Dairy            | डेयरी            | Dairy         | डेअरी              | ડેરી
drinks  | Drinks           | पेय              | Drinks        | पेये               | પીણાં
`),
  groups: parseGroups(`
cake    | cake, cakes, केक, કેક
pastry  | pastry, pastries, पेस्ट्री, પેસ્ટ્રી
puff    | puff, puffs, patties, pattice, पफ, पैटीज़, પફ
sweet   | sweet, sweets, mithai, mithaai, मिठाई, મીઠાઈ
`),
  items: parseItems(
    `
pav         | Pav (6 pcs)            | pack   | 30   | bread   | kitchen   | 28  | 1  | pav, pao, paav, ladi pav, ladi, पाव, लादी पाव, લાદી પાંઉ, પાંઉ | पाव/पाव/પાંઉ
bread       | Bread Loaf             | pc     | 45   | bread   | kitchen   | 10  | 1  | bread, double roti, loaf, ब्रेड, डबल रोटी, બ્રેડ | ब्रेड/ब्रेड/બ્રેડ
brun        | Brun Pav               | pc     | 10   | bread   | kitchen   | 14  | 1  | brun, brun pav, bun maska, bun, ब्रुन, ब्रुन पाव, બન
khari       | Khari 200 g            | pack   | 60   | bakes   | kitchen   | 4   | 1  | khari, khaari, खारी, ખારી | खारी/खारी/ખારી
toast       | Rusk Toast 300 g       | pack   | 70   | bakes   | kitchen   | 4   | 1  | toast, rusk, टोस्ट, रस्क, ટોસ્ટ | टोस्ट/टोस्ट/ટોસ્ટ
nankhatai   | Nankhatai 250 g        | pack   | 100  | bakes   | kitchen   | 2   | 1  | nankhatai, nan khatai, नानखटाई, નાનખટાઈ
cookies     | Butter Cookies 250 g   | pack   | 120  | bakes   | kitchen   | 1.5 | 1  | cookies, cookie, butter cookies, कुकीज़, कुकीज, કુકીઝ
creamroll   | Cream Roll             | pc     | 20   | bakes   | kitchen   | 8   | 1  | cream roll, creamroll, क्रीम रोल
fruitcake   | Fruit Cake Slice       | pc     | 30   | cakes   | kitchen   | 6   | 1  | fruit cake, cake slice, फ्रूट केक | | cake
plumcake    | Plum Cake 500 g        | pc     | 380  | cakes   | kitchen   | 0.4 | 1  | plum cake, christmas cake, प्लम केक, પ્લમ કેક | | cake
blackforest | Black Forest Cake 500 g | pc    | 450  | cakes   | kitchen   | 0.8 | 1  | black forest, birthday cake, ब्लैक फॉरेस्ट | | cake
pineapple   | Pineapple Pastry       | pc     | 50   | cakes   | kitchen   | 8   | 1  | pineapple pastry, pineapple, पाइनएप्पल पेस्ट्री | | pastry
chocpastry  | Chocolate Pastry       | pc     | 60   | cakes   | kitchen   | 6   | 1  | chocolate pastry, choco pastry, चॉकलेट पेस्ट्री | | pastry
puff        | Veg Puff               | pc     | 25   | savoury | kitchen   | 15  | 1  | veg puff, veg patties, वेज पफ | | puff
paneerpuff  | Paneer Puff            | pc     | 35   | savoury | kitchen   | 6   | 1  | paneer puff, पनीर पफ | | puff
samosa      | Samosa                 | pc     | 20   | savoury | sweets    | 30  | 1  | samosa, samose, samosas, समोसा, समोसे, સમોસા
kachori     | Kachori                | pc     | 25   | savoury | sweets    | 12  | 1  | kachori, kachauri, कचौरी, कचोरी, કચોરી
dhokla      | Dhokla                 | kg     | 300  | savoury | sweets    | 1   | 1  | dhokla, khaman, ढोकला, ढोकळा, ઢોકળા, ખમણ
namkeen     | Namkeen Mix 500 g      | pack   | 140  | savoury | packaged  | 2   | 12 | namkeen, farsan, chivda, mixture, नमकीन, फरसाण, चिवडा, ફરસાણ
kaju        | Kaju Katli             | kg     | 1100 | sweets  | sweets    | 1.1 | 1  | kaju katli, kaju barfi, kaju, काजू कतली, काजू कतरी, કાજુ કતરી | | sweet
laddoo      | Motichoor Laddoo       | kg     | 480  | sweets  | sweets    | 1.5 | 1  | laddoo, ladoo, laddu, ladu, motichoor, लड्डू, लाडू, મોતીચૂર, લાડુ | | sweet
gulabjamun  | Gulab Jamun            | kg     | 360  | sweets  | sweets    | 1.2 | 1  | gulab jamun, gulabjamun, jamun, गुलाब जामुन, गुलाबजाम, ગુલાબજાંબુ | | sweet
rasgulla    | Rasgulla               | kg     | 360  | sweets  | sweets    | 0.9 | 1  | rasgulla, rasgulle, rasogolla, रसगुल्ला, रसगुल्ले, રસગુલ્લા | | sweet
peda        | Peda                   | kg     | 560  | sweets  | sweets    | 0.8 | 1  | peda, pedha, pede, पेड़ा, पेढा, पेढे, પેંડા | | sweet
barfi       | Milk Barfi             | kg     | 600  | sweets  | sweets    | 0.7 | 1  | barfi, burfi, बर्फी, બરફી | | sweet
jalebi      | Jalebi                 | kg     | 320  | sweets  | sweets    | 1.8 | 1  | jalebi, jilebi, जलेबी, जिलेबी, જલેબી | | sweet
soanpapdi   | Soan Papdi 500 g       | box    | 180  | sweets  | packaged  | 1   | 12 | soan papdi, son papdi, sohan papdi, सोन पापड़ी, સોનપાપડી | | sweet
mysorepak   | Mysore Pak             | kg     | 560  | sweets  | sweets    | 0.4 | 1  | mysore pak, mysorepak, मैसूर पाक | | sweet
modak       | Modak                  | pc     | 30   | sweets  | sweets    | 1   | 1  | modak, modaka, मोदक, મોદક | | sweet
butter      | Amul Butter 100 g      | pack   | 62   | dairy   | dairyvan  | 1.5 | 20 | butter, amul butter, बटर, લોણી, માખણ
eggs        | Eggs (dozen)           | dozen  | 84   | dairy   | dairyvan  | 2   | 1  | eggs, egg, anda, ande, अंडे, अंडी, ઈંડા | अंडे/अंडी/ઈંડા
milk        | Milk 500 ml            | pack   | 28   | dairy   | dairyvan  | 12  | 24 | milk, doodh, दूध, દૂધ | दूध/दूध/દૂધ
coldcoffee  | Cold Coffee (bottle)   | bottle | 45   | drinks  | packaged  | 2   | 12 | cold coffee, कोल्ड कॉफी, કોલ્ડ કોફી
`,
    0.62,
  ),
  suppliers: parseSuppliers(`
kitchen  | Own kitchen (bakes daily)  | अपनी भट्टी          | 0,1,2,3,4,5,6 | kitchen     | kitchen, bhatti, oven, karigar, baker, भट्टी, किचन
sweets   | Sweets karigar             | मिठाई कारीगर        | 0,1,2,3,4,5,6 | kitchen     | halwai, karigar, mithai karigar, हलवाई, कारीगर
dairyvan | Dairy van                  | डेयरी वैन           | 0,1,2,3,4,5,6 | van         | amul, doodh wala, dairy, दूधवाला
packaged | Packaged goods distributor | पैकेज्ड माल डिस्ट्रीब्यूटर | 2,5         | distributor | distributor, namkeen wala, डिस्ट्रीब्यूटर
`),
  customers: parseCustomers(`
dsouza   | D'Souza aunty          | डिसूज़ा आंटी          | household | 220  | 3  | bread butter eggs plumcake       | n | 0  | dsouza.m•••@oksbi
canteen  | Office canteen         | ऑफिस कैंटीन          | business  | 1800 | 2  | pav samosa puff                   | y | 0  | canteen.p12•••@okaxis
tapri    | Ganesh chai tapri      | गणेश चाय टपरी        | business  | 650  | 1  | brun khari toast                  | y | 0  | 98•••••704@paytm
kulkarni | Kulkarni kaka          | कुलकर्णी काका         | household | 180  | 4  | toast khari milk                  | n | 0  | 97•••••388@ybl
shetty   | Shetty madam           | शेट्टी मैडम           | household | 520  | 7  | blackforest chocpastry cookies    | n | 19 | shetty.r•••@okhdfc
hostel   | Girls hostel mess      | गर्ल्स हॉस्टल मेस      | business  | 1200 | 3  | bread pav eggs butter             | y | 0  | mess.gh•••@oksbi
patil    | Patil ji               | पाटील जी             | household | 400  | 6  | laddoo jalebi samosa              | n | 0  | patil.s•••@ibl
khanna   | Khanna family          | खन्ना परिवार          | household | 950  | 14 | kaju blackforest gulabjamun       | n | 0  | khanna.f•••@okicici
`),
  seasons: [
    {
      id: "christmas",
      name: { en: "Christmas", hi: "क्रिसमस", hinglish: "Christmas", mr: "ख्रिसमस", gu: "ક્રિસમસ" },
      peaks: ["2026-12-25", "2027-12-25"],
      lead: 14,
      tail: 6,
      boost: { plumcake: 6, cakes: 1.8, cookies: 2, fruitcake: 2.2 },
      words: ["christmas", "xmas", "x-mas", "new year", "naya saal", "क्रिसमस", "नया साल", "ख्रिसमस", "ક્રિસમસ"],
    },
    {
      id: "diwali",
      name: { en: "Diwali", hi: "दिवाली", hinglish: "Diwali", mr: "दिवाळी", gu: "દિવાળી" },
      peaks: ["2026-11-08", "2027-10-29"],
      lead: 14,
      tail: 3,
      boost: { sweets: 2.6, namkeen: 2, soanpapdi: 4, kaju: 3 },
      words: ["diwali", "deepawali", "दिवाली", "दिवाळी", "દિવાળી"],
    },
    {
      id: "ganesh",
      name: { en: "Ganesh festival", hi: "गणेश उत्सव", hinglish: "Ganpati", mr: "गणेशोत्सव", gu: "ગણેશ ઉત્સવ" },
      peaks: ["2026-09-14", "2027-09-04"],
      lead: 6,
      tail: 9,
      boost: { modak: 10, sweets: 1.4 },
      words: ["ganpati", "ganesh", "ganeshotsav", "गणपति", "गणपती", "गणेश", "ગણપતિ"],
    },
    {
      id: "rakhi",
      name: { en: "Raksha Bandhan", hi: "रक्षाबंधन", hinglish: "Rakhi", mr: "रक्षाबंधन", gu: "રક્ષાબંધન" },
      peaks: ["2027-08-17", "2026-08-28"],
      lead: 5,
      tail: 1,
      boost: { sweets: 1.6 },
      words: ["rakhi", "raksha bandhan", "राखी", "रक्षाबंधन", "રાખડી"],
    },
  ],
};
