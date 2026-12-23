import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

/* Produce is bought fresh at the mandi every morning, so the plan is "what to buy tomorrow". */
export const fruitveg: ShopPack = {
  id: "fruitveg",
  name: { en: "Fruits & vegetables", hi: "फल-सब्ज़ी", hinglish: "Fal-sabzi", mr: "फळे-भाज्या", gu: "ફળ-શાકભાજી" },
  sampleName: "Ganga Fruits & Vegetables",
  sampleArea: "Vashi, Navi Mumbai",
  avgBill: 140,
  billsPerDay: 120,
  upiShare: 0.52,
  creditShare: 0.06,
  hours: [7, 22],
  scale: 1.6,
  cats: parseLabels(`
veg   | Vegetables    | सब्ज़ियाँ      | Sabzi       | भाज्या        | શાકભાજી
leafy | Leafy greens  | पत्तेदार सब्ज़ी | Hari sabzi  | पालेभाज्या     | પાંદડાવાળી ભાજી
fruit | Fruits        | फल           | Fal         | फळे           | ફળ
`),
  groups: parseGroups(`
sabzi | sabzi, sabji, vegetable, vegetables, bhaji, सब्ज़ी, सब्जी, भाजी, भाज्या, શાક, શાકભાજી
fal   | fruit, fruits, phal, fal, फल, फळ, फळे, ફળ
`),
  items: parseItems(
    `
onion       | Onion                | kg    | 40  | veg   | mandi   | 26  | 50  | onion, onions, pyaz, pyaaz, pyaj, kanda, kande, dungli, प्याज, प्याज़, कांदा, कांदे, ડુંગળી | प्याज/कांदा/ડુંગળી
potato      | Potato               | kg    | 30  | veg   | mandi   | 30  | 50  | potato, potatoes, aloo, alu, batata, बटाटा, बटाटे, आलू, બટાકા, બટાટા | आलू/बटाटा/બટાકા
tomato      | Tomato               | kg    | 40  | veg   | mandi   | 20  | 25  | tomato, tomatoes, tamatar, tameta, tamater, टमाटर, टोमॅटो, टोमाटो, ટામેટાં, ટામેટા | टमाटर/टोमॅटो/ટામેટાં
ginger      | Ginger               | kg    | 120 | veg   | mandi   | 1.4 | 5   | ginger, adrak, aale, ale, अदरक, आले, આદુ | अदरक/आले/આદુ
garlic      | Garlic               | kg    | 200 | veg   | mandi   | 1.8 | 5   | garlic, lahsun, lehsun, lasun, lasan, लहसुन, लसूण, લસણ | लहसुन/लसूण/લસણ
chilli      | Green Chilli         | kg    | 80  | veg   | mandi   | 2   | 5   | green chilli, green chili, hari mirch, mirchi, mirch, हरी मिर्च, मिरची, हिरवी मिरची, લીલાં મરચાં, મરચાં | हरी मिर्च/हिरवी मिरची/લીલાં મરચાં
coriander   | Coriander (bunch)    | bunch | 10  | leafy | mandi   | 30  | 50  | coriander, dhaniya, dhania, kothimbir, cilantro, कोथिंबीर, धनिया, कोथमीर, કોથમીર | धनिया/कोथिंबीर/કોથમીર
methi       | Methi (bunch)        | bunch | 15  | leafy | mandi   | 9   | 30  | methi, fenugreek, मेथी, મેથી | मेथी/मेथी/મેથી
palak       | Palak (bunch)        | bunch | 15  | leafy | mandi   | 9   | 30  | palak, spinach, पालक, પાલક | पालक/पालक/પાલક
springonion | Spring Onion (bunch) | bunch | 20  | leafy | mandi   | 3   | 20  | spring onion, hara pyaz, kandyachi paat, kanda paat, हरा प्याज, कांद्याची पात, લીલી ડુંગળી | हरा प्याज/कांद्याची पात/લીલી ડુંગળી
cauli       | Cauliflower          | pc    | 40  | veg   | mandi   | 8   | 20  | cauliflower, gobhi, gobi, phool gobhi, phoolgobhi, flower, फूलगोभी, गोभी, फ्लॉवर, फुलकोबी, ફ્લાવર | फूलगोभी/फ्लॉवर/ફ્લાવર
cabbage     | Cabbage              | kg    | 40  | veg   | mandi   | 6   | 20  | cabbage, patta gobhi, patta gobi, kobi, पत्ता गोभी, पत्तागोभी, कोबी, કોબી, કોબીજ | पत्ता गोभी/कोबी/કોબી
bhindi      | Bhindi               | kg    | 60  | veg   | mandi   | 5   | 10  | bhindi, okra, ladyfinger, lady finger, bhendi, भिंडी, भेंडी, ભીંડા | भिंडी/भेंडी/ભીંડા
brinjal     | Brinjal              | kg    | 50  | veg   | mandi   | 5   | 10  | brinjal, baingan, baigan, vangi, vange, ringan, बैंगन, वांगी, वांगे, રીંગણ | बैंगन/वांगी/રીંગણ
lauki       | Lauki (bottle gourd) | pc    | 30  | veg   | mandi   | 6   | 20  | lauki, dudhi, ghiya, bottle gourd, लौकी, दुधी, घिया, દૂધી | लौकी/दुधी/દૂધી
capsicum    | Capsicum             | kg    | 80  | veg   | mandi   | 3   | 10  | capsicum, shimla mirch, shimla mirchi, dhobli mirchi, शिमला मिर्च, ढोबळी मिरची, સિમલા મરચાં | शिमला मिर्च/ढोबळी मिरची/સિમલા મરચાં
carrot      | Carrot               | kg    | 50  | veg   | mandi   | 5   | 10  | carrot, carrots, gajar, गाजर, ગાજર | गाजर/गाजर/ગાજર
cucumber    | Cucumber             | kg    | 40  | veg   | mandi   | 5   | 10  | cucumber, kheera, khira, kakdi, काकडी, खीरा, ककड़ी, કાકડી | खीरा/काकडी/કાકડી
peas        | Green Peas           | kg    | 80  | veg   | mandi   | 4   | 10  | peas, matar, mutter, vatana, मटर, मटार, વટાણા | मटर/मटार/વટાણા
beans       | French Beans         | kg    | 80  | veg   | mandi   | 3   | 10  | beans, french beans, farasbi, फ्रेंच बीन्स, फरसबी, बीन्स, ફણસી | बीन्स/फरसबी/ફણસી
pumpkin     | Pumpkin              | kg    | 40  | veg   | mandi   | 2   | 10  | pumpkin, kaddu, bhopla, lal bhopla, कद्दू, भोपळा, लाल भोपळा, કોળું | कद्दू/लाल भोपळा/કોળું
mushroom    | Mushroom 200 g       | pack  | 50  | veg   | mandi   | 2   | 10  | mushroom, mushrooms, मशरूम, મશરૂમ
lemon       | Lemon                | pc    | 5   | veg   | mandi   | 40  | 100 | lemon, lemons, nimbu, limbu, lime, नींबू, निंबू, लिंबू, લીંબુ | नींबू/लिंबू/લીંબુ
banana      | Banana               | dozen | 60  | fruit | fruits  | 8   | 10  | banana, bananas, kela, kele, keli, केला, केले, केळी, કેળાં, કેળા | केला/केळी/કેળાં
apple       | Apple                | kg    | 160 | fruit | fruits  | 4   | 10  | apple, apples, seb, safarchand, सेब, सफरचंद, સફરજન | सेब/सफरचंद/સફરજન
orange      | Orange               | kg    | 80  | fruit | fruits  | 5   | 10  | orange, oranges, santra, santre, santri, संतरा, संत्री, संत्रा, નારંગી, સંતરા | संतरा/संत्री/નારંગી
pomegranate | Pomegranate          | kg    | 180 | fruit | fruits  | 2   | 10  | pomegranate, anar, anaar, dalimb, डाळिंब, अनार, દાડમ | अनार/डाळिंब/દાડમ
papaya      | Papaya               | kg    | 50  | fruit | fruits  | 3   | 10  | papaya, papita, papai, पपीता, पपई, પપૈયું | पपीता/पपई/પપૈયું
grapes      | Grapes               | kg    | 100 | fruit | fruits  | 2   | 10  | grapes, angoor, angur, draksha, drakshe, अंगूर, द्राक्षे, દ્રાક્ષ | अंगूर/द्राक्षे/દ્રાક્ષ
mango       | Mango (Alphonso)     | dozen | 600 | fruit | fruits  | 0.2 | 5   | mango, mangoes, aam, amba, hapus, alphonso, आम, आंबा, हापूस, કેરી | आम/आंबा/કેરી
watermelon  | Watermelon           | kg    | 25  | fruit | fruits  | 0.5 | 20  | watermelon, tarbooj, tarbuj, kalingad, तरबूज, कलिंगड, તરબૂચ | तरबूज/कलिंगड/તરબૂચ
guava       | Guava                | kg    | 80  | fruit | fruits  | 2.5 | 10  | guava, amrood, amrud, peru, jamfal, अमरूद, पेरू, જામફળ | अमरूद/पेरू/જામફળ
chikoo      | Chikoo               | kg    | 80  | fruit | fruits  | 2   | 10  | chikoo, chiku, sapota, चीकू, चिकू, ચીકુ | चीकू/चिकू/ચીકુ
pineapple   | Pineapple            | pc    | 60  | fruit | fruits  | 1   | 10  | pineapple, ananas, अनानास, अननस, અનાનસ | अनानास/अननस/અનાનસ
coconut     | Coconut              | pc    | 40  | fruit | coconut | 6   | 20  | coconut, nariyal, naral, shrifal, नारियल, नारळ, श्रीफळ, નાળિયેર | नारियल/नारळ/નાળિયેર
tender      | Tender Coconut       | pc    | 50  | fruit | coconut | 5   | 20  | tender coconut, nariyal pani, naariyal paani, shahale, नारियल पानी, शहाळे, લીલું નાળિયેર | नारियल पानी/शहाळे/લીલું નાળિયેર
`,
    0.72,
  ),
  suppliers: parseSuppliers(`
mandi   | APMC mandi (morning)  | एपीएमसी मंडी  | 0,1,2,3,4,5,6 | mandi      | mandi, apmc, market, bazaar, sabzi mandi, मंडी, मार्केट, બજાર
fruits  | Fruit wholesaler      | फल होलसेलर   | 1,3,5         | wholesaler | fruit wala, fal wala, fruit market, फल वाला, फळवाला
coconut | Coconut vendor        | नारियल वाला   | 1,4           | van        | nariyal wala, coconut wala, नारियल वाला, नारळवाला
`),
  customers: parseCustomers(`
gupta     | Gupta ji               | गुप्ता जी          | household | 180  | 2 | onion potato tomato coriander           | y | 0  | gupta.r•••@oksbi
sagar     | Sagar hotel            | सागर होटल          | business  | 2600 | 1 | onion potato tomato chilli ginger garlic | y | 0  | sagar.hotel•••@okaxis
ravi      | Ravi juice centre      | रवि जूस सेंटर        | business  | 1100 | 2 | orange pomegranate banana pineapple     | y | 0  | 98•••••837@paytm
kulkarni  | Kulkarni kaku          | कुलकर्णी काकू        | household | 140  | 2 | methi palak lemon tomato                 | n | 0  | 97•••••144@ybl
fernandes | Fernandes aunty        | फर्नांडिस आंटी       | household | 260  | 3 | apple banana carrot beans                | n | 12 | fern.a•••@okhdfc
meena     | Meena tai (tiffins)    | मीना ताई टिफ़िन       | business  | 900  | 1 | potato onion cabbage cauli peas          | y | 0  | meena.tiffin•••@oksbi
shah      | Shah ben               | शाह बेन            | household | 210  | 3 | bhindi lauki cucumber lemon              | n | 0  | shah.h•••@ibl
iyer      | Iyer madam             | अय्यर मैडम          | household | 230  | 3 | coconut tomato beans brinjal             | n | 10 | iyer.l•••@oksbi
`),
  seasons: [
    {
      id: "winter",
      name: { en: "Winter produce", hi: "सर्दी की फसल", hinglish: "Sardi ki sabzi", mr: "हिवाळी भाज्या", gu: "શિયાળુ શાક" },
      peaks: ["2027-01-10", "2026-01-10"],
      lead: 45,
      tail: 45,
      boost: { peas: 2.2, orange: 1.7, carrot: 1.5, guava: 1.6, methi: 1.4, cauli: 1.3 },
      words: ["winter", "sardi", "thand", "सर्दी", "हिवाळा", "શિયાળો"],
    },
    {
      id: "summer",
      name: { en: "Summer fruits", hi: "गर्मी के फल", hinglish: "Garmi ke fal", mr: "उन्हाळी फळे", gu: "ઉનાળાનાં ફળ" },
      peaks: ["2027-05-01", "2026-05-01"],
      lead: 40,
      tail: 40,
      boost: { mango: 25, watermelon: 10, cucumber: 1.8, lemon: 1.8, tender: 2 },
      words: ["summer", "garmi", "mango season", "aam", "hapus", "गर्मी", "उन्हाळा", "आंबा", "ઉનાળો", "કેરી"],
    },
    {
      id: "festivals",
      name: { en: "Festival fasting days", hi: "व्रत-त्योहार", hinglish: "Vrat-tyohar", mr: "उपवास-सण", gu: "ઉપવાસ-તહેવાર" },
      peaks: ["2026-10-20", "2027-10-10"],
      lead: 10,
      tail: 2,
      boost: { banana: 1.8, apple: 1.5, coconut: 2.5, papaya: 1.3 },
      words: ["navratri", "vrat", "upvas", "fast", "dussehra", "नवरात्रि", "व्रत", "उपवास", "નવરાત્રી"],
    },
  ],
};
