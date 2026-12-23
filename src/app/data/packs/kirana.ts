import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

export const kirana: ShopPack = {
  id: "kirana",
  name: { en: "Kirana & grocery", hi: "किराना", hinglish: "Kirana", mr: "किराणा", gu: "કરિયાણું" },
  sampleName: "Shree Ganesh Kirana",
  sampleArea: "Ghatkopar East, Mumbai",
  avgBill: 190,
  billsPerDay: 130,
  upiShare: 0.62,
  creditShare: 0.02,
  hours: [7, 22],
  scale: 2.4,
  cats: parseLabels(`
grains   | Grains & flour  | अनाज और आटा   | Anaaj aur atta | धान्य व पीठ       | અનાજ અને લોટ
dal      | Dals            | दालें          | Daal          | डाळी              | દાળ
oil      | Oil             | तेल            | Tel           | तेल               | તેલ
spices   | Spices & salt   | मसाले          | Masale        | मसाले             | મસાલા
tea      | Tea             | चाय            | Chai          | चहा               | ચા
snacks   | Snacks          | नमकीन-स्नैक्स   | Snacks        | खाऊ               | નાસ્તો
biscuits | Biscuits        | बिस्किट        | Biscuit       | बिस्किटे           | બિસ્કિટ
dairy    | Dairy & bread   | डेयरी और ब्रेड  | Dairy, bread  | दूध व ब्रेड        | ડેરી અને બ્રેડ
personal | Personal care   | पर्सनल केयर     | Personal care | वैयक्तिक काळजी      | પર્સનલ કેર
home     | Home care       | घर की सफ़ाई     | Ghar ki safai | घरगुती स्वच्छता     | ઘર સફાઈ
drinks   | Drinks          | कोल्ड ड्रिंक     | Cold drink    | शीतपेये            | ઠંડાં પીણાં
misc     | Other           | अन्य           | Baaki         | इतर               | અન્ય
`),
  groups: parseGroups(`
biscuit    | biscuit, biscuits, biskut, biskit, बिस्किट, बिस्कुट, बिस्किटे, બિસ્કિટ
soap       | soap, soaps, sabun, saabun, साबुन, साबण, સાબુ
oil        | oil, tel, cooking oil, तेल, તેલ
milk       | milk, doodh, dudh, दूध, दुध, દૂધ
dal        | dal, daal, dals, दाल, डाळ, દાળ
rice       | rice, chawal, chaval, tandul, चावल, तांदूळ, ચોખા
tea        | tea, chai, chai patti, chaha, चाय, चायपत्ती, चहा, ચા
chips      | chips, wafers, wafer, चिप्स, वेफर, વેફર
masala     | masala, masale, spice, spices, मसाला, मसाले, મસાલા
detergent  | detergent, washing powder, washing soap, kapde ka sabun, डिटर्जेंट, कपड़े का साबुन, ડિટર્જન્ટ
colddrink  | cold drink, cold drinks, thanda, soft drink, कोल्ड ड्रिंक, ठंडा, ઠંડું
dryfruit   | dry fruit, dry fruits, mewa, sukha mewa, सूखा मेवा, सुका मेवा, ડ્રાયફ્રૂટ
`),
  items: parseItems(
    `
atta5      | Aashirvaad Atta 5 kg          | bag    | 285 | grains   | itc   | 3    | 1  | atta, aata, gehu atta, gehun ka atta, aashirvaad, ashirwad, ashirvad, आटा, कणिक, गव्हाचे पीठ, લોટ, ઘઉંનો લોટ | आटा/कणिक/લોટ
rice       | Kolam Rice (loose)            | kg     | 62  | grains   | apmc  | 7    | 25 | kolam, kolam rice, loose rice, कोलम, કોલમ | चावल/तांदूळ/ચોખા | rice
basmati    | India Gate Basmati 1 kg       | pack   | 165 | grains   | apmc  | 1    | 10 | basmati, india gate, बासमती, બાસમતી | | rice
sugar      | Sugar (loose)                 | kg     | 46  | grains   | apmc  | 8    | 50 | sugar, cheeni, chini, shakkar, sakhar, khand, चीनी, शक्कर, साखर, ખાંડ | चीनी/साखर/ખાંડ
poha       | Poha (loose)                  | kg     | 60  | grains   | apmc  | 1.6  | 10 | poha, pohe, pauaa, pauva, पोहा, पोहे, પૌંઆ | पोहा/पोहे/પૌંઆ
sooji      | Sooji (loose)                 | kg     | 50  | grains   | apmc  | 1.2  | 10 | sooji, suji, rava, rawa, semolina, सूजी, रवा, રવો | सूजी/रवा/રવો
besan      | Besan (loose)                 | kg     | 100 | grains   | apmc  | 1    | 10 | besan, gram flour, बेसन, ચણાનો લોટ, બેસન | बेसन/बेसन/બેસન
maida      | Maida (loose)                 | kg     | 45  | grains   | apmc  | 0.8  | 10 | maida, refined flour, मैदा, મેંદો | मैदा/मैदा/મેંદો
gud        | Gud (jaggery)                 | kg     | 70  | grains   | apmc  | 1    | 10 | gud, gur, jaggery, gul, गुड़, गुड, गूळ, ગોળ | गुड़/गूळ/ગોળ
toor       | Toor Dal (loose)              | kg     | 150 | dal      | apmc  | 3    | 25 | toor, tur, arhar, toor dal, tur dal, tuvar, arhar dal, तूर, अरहर, तुअर, तूरडाळ, તુવેર, તુવેર દાળ | तूर दाल/तूर डाळ/તુવેર દાળ | dal
moong      | Moong Dal (loose)             | kg     | 130 | dal      | apmc  | 1.4  | 25 | moong, mung, moong dal, मूंग, मूग, મગ, મગની દાળ | मूंग दाल/मूग डाळ/મગની દાળ | dal
chana      | Chana Dal (loose)             | kg     | 95  | dal      | apmc  | 1.3  | 25 | chana, chana dal, harbhara dal, चना, चना दाल, चणा डाळ, ચણાની દાળ, ચણા | चना दाल/चणा डाळ/ચણાની દાળ | dal
masoor     | Masoor Dal (loose)            | kg     | 105 | dal      | apmc  | 0.9  | 25 | masoor, masur, masoor dal, मसूर, મસૂર | मसूर दाल/मसूर डाळ/મસૂર દાળ | dal
oil        | Fortune Sunflower Oil 1 L     | pack   | 165 | oil      | apmc  | 4    | 10 | fortune, sunflower, refined, refined oil, फॉर्च्यून, फार्चून, ફોર્ચ્યુન | | oil
saffola    | Saffola Gold 1 L              | pack   | 210 | oil      | apmc  | 1    | 10 | saffola, safola, सफोला, सफ़ोला, સફોલા | | oil
mustard    | Mustard Oil 1 L               | bottle | 185 | oil      | apmc  | 0.8  | 12 | mustard, mustard oil, sarson, sarso, sarson ka tel, सरसों, सरसों का तेल, મોહરી | | oil
salt       | Tata Salt 1 kg                | pack   | 30  | spices   | apmc  | 4    | 25 | salt, namak, mith, meeth, tata salt, नमक, मीठ, મીઠું | नमक/मीठ/મીઠું
haldi      | Everest Haldi 100 g           | pack   | 38  | spices   | apmc  | 1.6  | 20 | haldi, turmeric, halad, हल्दी, हळद, હળદર | हल्दी/हळद/હળદર | masala
mirchi     | Everest Chilli Powder 100 g   | pack   | 45  | spices   | apmc  | 1.6  | 20 | mirchi powder, chilli powder, chili powder, lal mirch, tikhat, लाल मिर्च, मिरची पावडर, तिखट, મરચું | लाल मिर्च/तिखट/મરચું | masala
garam      | MDH Garam Masala 100 g        | pack   | 90  | spices   | apmc  | 0.7  | 10 | garam masala, mdh, गरम मसाला, ગરમ મસાલો | | masala
til        | Til (sesame) 250 g            | pack   | 70  | spices   | apmc  | 0.5  | 10 | til, sesame, तिल, तीळ, તલ | तिल/तीळ/તલ
tea        | Red Label Tea 250 g           | pack   | 140 | tea      | hul   | 2.5  | 24 | red label, redlabel, brooke bond, रेड लेबल, રેડ લેબલ | | tea
taj        | Taj Mahal Tea 250 g           | pack   | 180 | tea      | hul   | 0.6  | 24 | taj, taj mahal, ताज, ताज महल | | tea
maggi      | Maggi 70 g                    | pack   | 15  | snacks   | fmcg  | 14   | 48 | maggi, maggie, magi, megi, noodles, maggi noodles, मैगी, मॅगी, મેગી |
kurkure    | Kurkure ₹10                   | pack   | 10  | snacks   | bev   | 10   | 60 | kurkure, kurkurey, कुरकुरे, કુરકુરે | | chips
lays       | Lay's ₹10                     | pack   | 10  | snacks   | bev   | 9    | 60 | lays, lay's, lais, लेज़, लेज, લેઝ | | chips
dairymilk  | Cadbury Dairy Milk ₹20        | pc     | 20  | snacks   | fmcg  | 5    | 40 | dairy milk, cadbury, chocolate, डेयरी मिल्क, कैडबरी, चॉकलेट, ચોકલેટ |
parleg     | Parle-G ₹10                   | pack   | 10  | biscuits | parle | 15   | 48 | parle g, parle-g, parleg, parle, parlay, पारले जी, पारले, पार्ले, પારલે | | biscuit
goodday     | Good Day ₹10                  | pack   | 10  | biscuits | parle | 7    | 48 | good day, goodday, गुड डे, ગુડ ડે | | biscuit
marie      | Marie Gold ₹30                | pack   | 30  | biscuits | parle | 2.5  | 24 | marie, marie gold, mari, मारी, मेरी, મેરી | | biscuit
bread      | Bread 400 g                   | pack   | 45  | dairy    | bread | 9    | 1  | bread, double roti, ब्रेड, डबल रोटी, બ્રેડ | ब्रेड/ब्रेड/બ્રેડ
eggs       | Eggs (tray of 30)             | tray   | 210 | dairy    | bread | 1.2  | 1  | eggs, egg, anda, ande, andi, egg tray, अंडा, अंडे, अंडी, ઈંડા | अंडे/अंडी/ઈંડા
milk       | Amul Taaza 500 ml             | pack   | 28  | dairy    | amul  | 38   | 24 | taaza, taza, amul taaza, amul milk, toned milk, ताज़ा, ताजा, ટાઝા | | milk
milkgold   | Amul Gold 500 ml              | pack   | 35  | dairy    | amul  | 14   | 24 | amul gold, gold milk, full cream, अमूल गोल्ड | | milk
butter     | Amul Butter 100 g             | pack   | 62  | dairy    | amul  | 2.6  | 20 | butter, makhan, loni, बटर, मक्खन, लोणी, માખણ | बटर/बटर/બટર
curd       | Amul Masti Dahi 400 g         | pack   | 35  | dairy    | amul  | 5    | 12 | dahi, curd, masti dahi, दही, દહીં | दही/दही/દહીં
paneer     | Amul Paneer 200 g             | pack   | 90  | dairy    | amul  | 2.2  | 10 | paneer, panir, पनीर, પનીર | पनीर/पनीर/પનીર
lifebuoy   | Lifebuoy Soap 100 g           | pc     | 36  | personal | hul   | 4    | 72 | lifebuoy, lifeboy, laifboy, लाइफबॉय, लाइफबॉय साबुन, લાઇફબોય | | soap
lux        | Lux Soap 100 g                | pc     | 45  | personal | hul   | 2    | 72 | lux, laks, लक्स, લક્સ | | soap
dettol     | Dettol Soap 75 g              | pc     | 48  | personal | fmcg  | 2    | 72 | dettol, detol, dettol soap, डेटॉल, डेटोल, ડેટોલ | | soap
colgate    | Colgate Strong Teeth 100 g    | pc     | 62  | personal | fmcg  | 2    | 36 | colgate, toothpaste, paste, manjan, कोलगेट, टूथपेस्ट, મંજન, કોલગેટ |
parachute  | Parachute Coconut Oil 100 ml  | bottle | 45  | personal | fmcg  | 1.8  | 36 | parachute, coconut oil, nariyal tel, khobrel, पैराशूट, नारियल तेल, खोबरेल, ખોપરેલ |
clinic     | Clinic Plus Sachets (16)      | strip  | 32  | personal | hul   | 1.5  | 24 | clinic plus, clinic, shampoo, sachet, shampoo packet, शैम्पू, क्लिनिक प्लस, શેમ્પૂ |
surf       | Surf Excel Easy Wash 1 kg     | pack   | 140 | home     | hul   | 2    | 12 | surf, surf excel, सर्फ, सर्फ एक्सेल, સર્ફ | | detergent
rin        | Rin Bar 250 g                 | pc     | 25  | home     | hul   | 4    | 48 | rin, rin bar, रिन, રિન | | detergent
vim        | Vim Bar 200 g                 | pc     | 20  | home     | hul   | 4    | 48 | vim, vim bar, bartan sabun, विम, બર્તન |
goodknight | Good Knight Refill            | pc     | 85  | home     | fmcg  | 0.8  | 24 | good knight, goodknight, mosquito refill, machhar, गुड नाइट, मच्छर, મચ્છર |
agarbatti  | Cycle Agarbatti               | pack   | 30  | misc     | fmcg  | 1.4  | 24 | agarbatti, agarbati, incense, cycle, अगरबत्ती, उदबत्ती, અગરબત્તી |
match      | Matchbox (pack of 10)         | pack   | 10  | misc     | fmcg  | 2    | 50 | matchbox, machis, maachis, kadipeti, माचिस, काडीपेटी, દીવાસળી, માચીસ |
kaju       | Kaju 250 g                    | pack   | 260 | misc     | apmc  | 0.5  | 10 | kaju, cashew, काजू, કાજુ | काजू/काजू/કાજુ | dryfruit
badam      | Badam 250 g                   | pack   | 240 | misc     | apmc  | 0.4  | 10 | badam, almond, almonds, बादाम, बदाम, બદામ | बादाम/बदाम/બદામ | dryfruit
coke       | Coca-Cola 750 ml              | bottle | 40  | drinks   | bev   | 3.5  | 24 | coke, coca cola, cocacola, कोक, कोका कोला, કોક | | colddrink
thumsup    | Thums Up 750 ml               | bottle | 40  | drinks   | bev   | 3.5  | 24 | thums up, thumbs up, thumsup, थम्स अप, થમ્સ અપ | | colddrink
frooti     | Frooti ₹10                    | pack   | 10  | drinks   | bev   | 7    | 40 | frooti, fruity, mango drink, फ्रूटी, ફ્રૂટી |
water      | Bisleri 1 L                   | bottle | 20  | drinks   | bev   | 9    | 12 | bisleri, water, water bottle, pani, paani, बिसलेरी, पानी, पानी की बोतल, પાણી |
`,
    0.86,
  ),
  suppliers: parseSuppliers(`
hul   | HUL distributor          | एचयूएल डिस्ट्रीब्यूटर      | 2,5           | distributor | hul, hindustan lever, unilever, एचयूएल
fmcg  | FMCG stockist            | एफएमसीजी स्टॉकिस्ट        | 1,4           | distributor | fmcg, stockist, nestle, स्टॉकिस्ट
itc   | ITC stockist             | आईटीसी स्टॉकिस्ट          | 3             | distributor | itc, आईटीसी
parle | Biscuit agent            | बिस्किट एजेंट            | 3,6           | distributor | biscuit agent, parle agent, parle, biscuit wala, britannia, बिस्किट वाला, पारले
amul  | Amul dairy van           | अमूल डेयरी वैन           | 0,1,2,3,4,5,6 | van         | amul, amul van, dairy, doodhwala, doodh wala, दूधवाला, अमूल
bread | Bread and eggs vendor    | ब्रेड-अंडे वाला           | 0,1,2,3,4,5,6 | van         | bread wala, anda wala, ब्रेडवाला
bev   | Cold drinks distributor  | कोल्ड ड्रिंक डिस्ट्रीब्यूटर | 6             | distributor | cold drink wala, coca cola, pepsi, कोल्ड ड्रिंक वाला
apmc  | APMC wholesaler          | एपीएमसी होलसेलर          | 1,4           | wholesaler  | apmc, mandi, wholesaler, wholesale, market, bazaar, होलसेलर, मंडी, मार्केट
`),
  customers: parseCustomers(`
gupta     | Gupta ji         | गुप्ता जी         | household | 340  | 3 | milk atta5 toor dettol     | y | 0  | gupta.r•••@oksbi
sharma    | Sharma ji        | शर्मा जी          | household | 520  | 4 | atta5 oil sugar tea        | n | 13 | sharma.k•••@ybl
verma     | Verma ji         | वर्मा जी          | household | 180  | 2 | milk eggs bread            | y | 0  | 98•••••412@paytm
khan      | Khan sahab       | ख़ान साहब         | household | 610  | 5 | rice oil masoor tea        | n | 0  | khan.i•••@okicici
mehta     | Mehta aunty      | मेहता आंटी        | household | 450  | 4 | milk paneer curd basmati   | n | 26 | mehta.s•••@okhdfc
joshi     | Joshi ji         | जोशी जी          | household | 380  | 6 | poha sugar tea toor        | y | 0  | 97•••••208@ybl
patel     | Patel bhai       | पटेल भाई         | business  | 1400 | 7 | oil sugar tea water        | y | 0  | patel.tea•••@okaxis
desai     | Desai ben        | देसाई बेन        | household | 290  | 5 | milk curd butter           | n | 0  | desai.m•••@ibl
iyer      | Iyer madam       | अय्यर मैडम        | household | 410  | 6 | rice toor curd             | n | 9  | iyer.l•••@oksbi
rahul     | Rahul (hostel)   | राहुल             | student   | 120  | 2 | maggi parleg coke kurkure  | n | 0  | rahul.v•••@ybl
salim     | Salim bhai       | सलीम भाई         | business  | 900  | 3 | rice oil sugar             | y | 0  | 99•••••731@paytm
fernandes | Fernandes aunty  | फर्नांडिस आंटी     | household | 350  | 7 | bread butter eggs          | n | 0  | fern.a•••@okhdfc
`),
  seasons: [
    {
      id: "diwali",
      name: { en: "Diwali", hi: "दिवाली", hinglish: "Diwali", mr: "दिवाळी", gu: "દિવાળી" },
      peaks: ["2026-11-08", "2027-10-29"],
      lead: 21,
      tail: 4,
      boost: { kaju: 4, badam: 4, sugar: 1.5, oil: 1.4, saffola: 1.3, besan: 1.8, maida: 1.6, sooji: 1.4, dairymilk: 2 },
      words: ["diwali", "deepawali", "diwaali", "दिवाली", "दीपावली", "दिवाळी", "દિવાળી"],
    },
    {
      id: "sankranti",
      name: { en: "Makar Sankranti", hi: "मकर संक्रांति", hinglish: "Sankranti", mr: "मकर संक्रांत", gu: "ઉત્તરાયણ" },
      peaks: ["2027-01-14", "2026-01-14"],
      lead: 12,
      tail: 1,
      boost: { til: 6, gud: 3 },
      words: ["sankranti", "sankrant", "makar sankranti", "uttarayan", "lohri", "pongal", "संक्रांति", "संक्रांत", "मकर संक्रांति", "उत्तरायण", "ઉત્તરાયણ", "સંક્રાંતિ"],
    },
    {
      id: "summer",
      name: { en: "Summer", hi: "गर्मी", hinglish: "Garmi", mr: "उन्हाळा", gu: "ઉનાળો" },
      peaks: ["2027-05-10", "2026-05-10"],
      lead: 50,
      tail: 40,
      boost: { drinks: 2, curd: 1.4, water: 2.2 },
      words: ["summer", "garmi", "garmiyon", "unhala", "गर्मी", "गर्मियों", "उन्हाळा", "ઉનાળો"],
    },
    {
      id: "monsoon",
      name: { en: "Monsoon", hi: "बारिश", hinglish: "Baarish", mr: "पावसाळा", gu: "ચોમાસું" },
      peaks: ["2027-07-20", "2026-07-20"],
      lead: 40,
      tail: 50,
      boost: { maggi: 1.3, tea: 1.15, goodknight: 1.8 },
      words: ["monsoon", "baarish", "barish", "rain", "rains", "pavsala", "बारिश", "बरसात", "पावसाळा", "पाऊस", "ચોમાસું", "વરસાદ"],
    },
  ],
};
