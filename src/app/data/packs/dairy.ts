import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

export const dairy: ShopPack = {
  id: "dairy",
  name: { en: "Dairy", hi: "डेयरी", hinglish: "Dairy", mr: "डेअरी", gu: "ડેરી" },
  sampleName: "Krishna Dairy",
  sampleArea: "Navrangpura, Ahmedabad",
  avgBill: 95,
  billsPerDay: 180,
  upiShare: 0.56,
  creditShare: 0.08,
  hours: [6, 22],
  scale: 1.8,
  cats: parseLabels(`
milk   | Milk            | दूध             | Doodh         | दूध               | દૂધ
curd   | Curd            | दही             | Dahi          | दही               | દહીં
paneer | Paneer          | पनीर            | Paneer        | पनीर              | પનીર
butter | Butter & cream  | मक्खन-मलाई       | Butter-malai  | लोणी व क्रीम        | માખણ અને મલાઈ
ghee   | Ghee            | घी              | Ghee          | तूप               | ઘી
drinks | Chaas & lassi   | छाछ-लस्सी        | Chaas-lassi   | ताक-लस्सी          | છાશ-લસ્સી
sweets | Dairy sweets    | मिठाई            | Mithai        | मिठाई              | મીઠાઈ
cheese | Cheese          | चीज़             | Cheese        | चीज               | ચીઝ
frozen | Ice cream       | आइसक्रीम         | Ice cream     | आईस्क्रीम           | આઇસક્રીમ
other  | Other           | अन्य            | Baaki         | इतर               | અન્ય
`),
  groups: parseGroups(`
milk     | milk, doodh, dudh, दूध, दुध, દૂધ
curd     | curd, dahi, दही, દહીં
paneer   | paneer, panir, पनीर, પનીર
butter   | butter, makhan, बटर, मक्खन, लोणी, માખણ
ghee     | ghee, tup, घी, तूप, ઘી
icecream | ice cream, icecream, आइसक्रीम, આઇસક્રીમ
`),
  items: parseItems(
    `
taaza500    | Amul Taaza 500 ml        | pack   | 28  | milk   | amul       | 55  | 24 | taaza, taza, amul taaza, toned milk, ताज़ा, ताजा, ટાઝા | | milk
gold500     | Amul Gold 500 ml         | pack   | 35  | milk   | amul       | 38  | 24 | amul gold, gold, full cream, अमूल गोल्ड, ગોલ્ડ | | milk
taaza1l     | Amul Taaza 1 L           | pack   | 56  | milk   | amul       | 9   | 12 | taaza 1 litre, 1 litre milk, liter milk | | milk
gokul500    | Gokul Milk 500 ml        | pack   | 30  | milk   | gokul      | 16  | 24 | gokul, gokul milk, गोकुल, ગોકુળ | | milk
buffalo     | Buffalo Milk (loose)     | l      | 76  | milk   | farm       | 24  | 1  | buffalo milk, bhains ka doodh, bhains, mhashiche dudh, भैंस का दूध, म्हशीचे दूध, ભેંસનું દૂધ | भैंस का दूध/म्हशीचे दूध/ભેંસનું દૂધ | milk
cow         | Cow Milk (loose)         | l      | 62  | milk   | farm       | 18  | 1  | cow milk, gaay ka doodh, gaay, gaiche dudh, गाय का दूध, गाईचे दूध, ગાયનું દૂધ | गाय का दूध/गाईचे दूध/ગાયનું દૂધ | milk
dahiloose   | Dahi (loose)             | kg     | 90  | curd   | farm       | 4.5 | 1  | loose dahi, khula dahi, सुटे दही, छूटा दही | दही/दही/દહીં | curd
masti       | Amul Masti Dahi 400 g    | pack   | 35  | curd   | amul       | 7   | 12 | masti dahi, masti, मस्ती दही | | curd
dahi1kg     | Amul Dahi 1 kg           | pack   | 80  | curd   | amul       | 1.6 | 6  | dahi 1 kg, dahi tub, 1 kilo dahi | | curd
paneerloose | Paneer (loose)           | kg     | 420 | paneer | farm       | 1.8 | 1  | loose paneer, khula paneer, ताज़ा पनीर | पनीर/पनीर/પનીર | paneer
paneer200   | Amul Paneer 200 g        | pack   | 90  | paneer | amul       | 3   | 10 | amul paneer, paneer packet | | paneer
butter100   | Amul Butter 100 g        | pack   | 62  | butter | amul       | 4   | 20 | amul butter, butter 100, छोटा बटर | | butter
butter500   | Amul Butter 500 g        | pack   | 290 | butter | amul       | 0.6 | 10 | butter 500, bada butter, 500 gram butter | | butter
cream       | Fresh Cream 200 ml       | pack   | 70  | butter | amul       | 0.8 | 12 | cream, fresh cream, malai, मलाई, क्रीम, મલાઈ
ghee        | Amul Ghee 1 L            | pack   | 650 | ghee   | amul       | 0.6 | 12 | amul ghee, ghee packet, अमूल घी | | ghee
gheeloose   | Desi Ghee (loose)        | kg     | 720 | ghee   | farm       | 0.3 | 1  | desi ghee, loose ghee, sajuk tup, देसी घी, साजूक तूप, દેશી ઘી | देसी घी/साजूक तूप/દેશી ઘી | ghee
chaas       | Amul Chaas 500 ml        | pack   | 20  | drinks | amul       | 8   | 24 | chaas, chhach, chhaas, buttermilk, taak, छाछ, ताक, છાશ | छाछ/ताक/છાશ
lassi       | Amul Lassi 200 ml        | pack   | 25  | drinks | amul       | 5   | 24 | lassi, लस्सी, લસ્સી
kool        | Amul Kool 200 ml         | bottle | 25  | drinks | amul       | 4   | 24 | kool, amul kool, flavoured milk, cold milk, कूल
shrikhand   | Amul Shrikhand 500 g     | pack   | 140 | sweets | amul       | 0.7 | 6  | shrikhand, shreekhand, श्रीखंड, શ્રીખંડ
basundi     | Basundi 500 g            | pack   | 160 | sweets | farm       | 0.4 | 1  | basundi, बासुंदी, બાસુંદી
rabdi       | Rabdi 500 g              | pack   | 180 | sweets | farm       | 0.3 | 1  | rabdi, rabri, रबड़ी, रबडी
mishti      | Mishti Doi 400 g         | pack   | 70  | sweets | amul       | 0.4 | 6  | mishti doi, mishti dahi, मिष्टी दोई
khoa        | Khoa (mawa)              | kg     | 450 | sweets | farm       | 0.5 | 1  | khoa, khowa, mawa, khava, खोया, मावा, खवा, માવો | खोया/खवा/માવો
condensed   | Mithai Mate 400 g        | pack   | 145 | sweets | amul       | 0.3 | 12 | mithai mate, condensed milk, मिठाई मेट
cheese      | Amul Cheese Slices (10)  | pack   | 150 | cheese | amul       | 1   | 12 | cheese, cheese slice, cheese slices, चीज़, चीज, ચીઝ
cubes       | Amul Cheese Cubes 200 g  | pack   | 125 | cheese | amul       | 0.5 | 12 | cheese cubes, cubes, चीज़ क्यूब
icecup      | Ice Cream Cup            | pc     | 30  | frozen | sweetsdist | 6   | 24 | ice cream cup, cup, कप | | icecream
kulfi       | Kulfi                    | pc     | 25  | frozen | sweetsdist | 3   | 24 | kulfi, कुल्फी, કુલ્ફી | | icecream
family      | Ice Cream Family Pack 1 L| pack   | 220 | frozen | sweetsdist | 0.5 | 6  | family pack, ice cream tub, tub | | icecream
eggs        | Eggs (tray of 30)        | tray   | 210 | other  | farm       | 1   | 1  | eggs, egg, anda, ande, अंडे, अंडी, ઈંડા | अंडे/अंडी/ઈંડા
bread       | Bread 400 g              | pack   | 45  | other  | sweetsdist | 5   | 1  | bread, ब्रेड, બ્રેડ | ब्रेड/ब्रेड/બ્રેડ
honey       | Dabur Honey 250 g        | bottle | 125 | other  | sweetsdist | 0.3 | 12 | honey, shahad, madh, शहद, मध, મધ
milkpowder  | Amulya Milk Powder 500 g | pack   | 230 | other  | amul       | 0.3 | 12 | milk powder, amulya, दूध पाउडर, મિલ્ક પાવડર
`,
    0.88,
  ),
  suppliers: parseSuppliers(`
amul       | Amul distributor            | अमूल डिस्ट्रीब्यूटर     | 0,1,2,3,4,5,6 | van         | amul, amul van, amul wala, अमूल
gokul      | Gokul distributor           | गोकुल डिस्ट्रीब्यूटर    | 0,1,2,3,4,5,6 | van         | gokul, गोकुल
farm       | Yadav dairy farm            | यादव डेयरी फार्म       | 0,1,2,3,4,5,6 | mandi       | farm, tabela, gawli, bhaiya, dairy farm, तबेला, फार्म
sweetsdist | Frozen and packaged distributor | फ्रोज़न डिस्ट्रीब्यूटर | 2,5           | distributor | ice cream wala, kwality, havmor, distributor, आइसक्रीम वाला
`),
  customers: parseCustomers(`
sharma  | Sharma ji           | शर्मा जी            | household | 120  | 1 | gold500 masti                      | y | 0  | sharma.k•••@ybl
hotel   | Annapurna hotel     | अन्नपूर्णा होटल      | business  | 2400 | 1 | buffalo paneerloose dahiloose       | y | 0  | annapurna.h•••@okaxis
ramesh  | Ramesh chai stall   | रमेश चाय वाला       | business  | 600  | 1 | buffalo cow                         | y | 0  | 98•••••019@paytm
joshi   | Joshi kaku          | जोशी काकू           | household | 95   | 1 | cow dahiloose                       | n | 0  | 97•••••455@ybl
mehra   | Mehra family        | मेहरा परिवार         | household | 210  | 2 | taaza500 butter100 bread cheese     | n | 11 | mehra.v•••@okhdfc
pg      | Sai boys PG         | साई बॉयज़ पीजी        | business  | 480  | 2 | taaza1l bread eggs                  | y | 0  | sai.pg•••@oksbi
desai   | Desai ben           | देसाई बेन           | household | 160  | 2 | gold500 chaas shrikhand             | n | 0  | desai.m•••@ibl
nair    | Nair madam          | नायर मैडम           | household | 140  | 2 | taaza500 dahi1kg                    | n | 9  | nair.s•••@okicici
`),
  seasons: [
    {
      id: "summer",
      name: { en: "Summer", hi: "गर्मी", hinglish: "Garmi", mr: "उन्हाळा", gu: "ઉનાળો" },
      peaks: ["2027-05-01", "2026-05-01"],
      lead: 45,
      tail: 45,
      boost: { drinks: 2.4, frozen: 3, curd: 1.5 },
      words: ["summer", "garmi", "गर्मी", "उन्हाळा", "ઉનાળો"],
    },
    {
      id: "diwali",
      name: { en: "Diwali", hi: "दिवाली", hinglish: "Diwali", mr: "दिवाळी", gu: "દિવાળી" },
      peaks: ["2026-11-08", "2027-10-29"],
      lead: 10,
      tail: 2,
      boost: { khoa: 4, ghee: 2, sweets: 1.6, milk: 1.15 },
      words: ["diwali", "deepawali", "दिवाली", "दिवाळी", "દિવાળી"],
    },
    {
      id: "padwa",
      name: { en: "Gudi Padwa", hi: "गुड़ी पड़वा", hinglish: "Gudi Padwa", mr: "गुढीपाडवा", gu: "ગુડી પડવો" },
      peaks: ["2027-04-07", "2026-03-19"],
      lead: 4,
      tail: 1,
      boost: { shrikhand: 6 },
      words: ["padwa", "gudi padwa", "गुढीपाडवा", "पाडवा", "गुड़ी पड़वा"],
    },
    {
      id: "winter",
      name: { en: "Winter", hi: "सर्दी", hinglish: "Sardi", mr: "हिवाळा", gu: "શિયાળો" },
      peaks: ["2027-01-10", "2026-01-10"],
      lead: 40,
      tail: 40,
      boost: { ghee: 1.3, frozen: 0.5, drinks: 0.7 },
      words: ["winter", "sardi", "thand", "सर्दी", "हिवाळा", "શિયાળો"],
    },
  ],
};
