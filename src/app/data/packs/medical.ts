import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

/* Over-the-counter items only. Galla never suggests a medicine or a dose. */
export const medical: ShopPack = {
  id: "medical",
  name: {
    en: "Chemist (over the counter)",
    hi: "मेडिकल (बिना पर्चे का सामान)",
    hinglish: "Medical (OTC saaman)",
    mr: "मेडिकल (ओटीसी साहित्य)",
    gu: "મેડિકલ (ઓટીસી સામાન)",
  },
  sampleName: "Sanjeevani Medical",
  sampleArea: "Kothrud, Pune",
  avgBill: 210,
  billsPerDay: 60,
  upiShare: 0.66,
  creditShare: 0.03,
  hours: [8, 22],
  scale: 2,
  cats: parseLabels(`
cold      | Cold & cough      | सर्दी-खाँसी         | Sardi-khansi     | सर्दी-खोकला        | શરદી-ખાંસી
digestion | Digestion         | पेट और पाचन         | Pet aur pachan   | पचन              | પાચન
hydration | ORS & energy      | ओआरएस और ग्लूकोज़    | ORS, glucose     | ओआरएस व ग्लुकोज    | ઓઆરએસ અને ગ્લુકોઝ
pain      | Pain relief       | दर्द की क्रीम         | Dard ki cream    | वेदनाशामक          | દુખાવાની ક્રીમ
firstaid  | First aid         | फर्स्ट एड            | First aid        | प्रथमोपचार          | ફર્સ્ટ એઇડ
devices   | Devices           | मशीनें और मास्क      | Machines, mask   | उपकरणे             | ઉપકરણો
hygiene   | Hygiene           | साफ़-सफ़ाई           | Hygiene          | स्वच्छता            | સ્વચ્છતા
baby      | Baby care         | बच्चों का सामान       | Baby care        | बाळांसाठी           | બાળ સંભાળ
nutrition | Health drinks     | हेल्थ ड्रिंक          | Health drink     | हेल्थ ड्रिंक         | હેલ્થ ડ્રિંક
ayurveda  | Ayurveda          | आयुर्वेद             | Ayurveda         | आयुर्वेद            | આયુર્વેદ
skin      | Skin care         | त्वचा की देखभाल      | Skin care        | त्वचेची काळजी       | ત્વચા સંભાળ
`),
  groups: parseGroups(`
healthdrink | health drink, health drinks, हेल्थ ड्रिंक, હેલ્થ ડ્રિંક
paingel     | pain cream, pain gel, dard ki cream, balm, बाम, दर्द की क्रीम
diaper      | diaper, diapers, daiper, डायपर, ડાયપર
`),
  items: parseItems(
    `
vicks       | Vicks VapoRub 25 ml            | pc     | 99   | cold      | otc      | 2    | 24  | vicks, vaporub, vicks balm, विक्स, વિક્સ
strepsils   | Strepsils (8 lozenges)         | strip  | 45   | cold      | otc      | 2    | 24  | strepsils, strepsil, gale ki goli, स्ट्रेप्सिल्स, स्ट्रेप्सिल
halls       | Halls (pack)                   | pack   | 10   | cold      | otc      | 4    | 50  | halls, hall's, हॉल्स, હોલ્સ
eno         | ENO Sachet                     | pc     | 10   | digestion | otc      | 6    | 60  | eno, eeno, ईनो, इनो, ઇનો
hajmola     | Hajmola Bottle                 | bottle | 70   | digestion | otc      | 1    | 24  | hajmola, हाजमोला, હાજમોલા
digene      | Digene Tablets (15)            | strip  | 30   | digestion | otc      | 1.5  | 24  | digene, डाइजीन, ડાયજીન
isabgol     | Sat-Isabgol 100 g              | pack   | 190  | digestion | otc      | 0.4  | 12  | isabgol, isabgul, इसबगोल, ઇસબગુલ
ors         | Electral ORS Sachet            | pc     | 22   | hydration | pharma   | 4    | 50  | ors, electral, ors packet, ओआरएस, ઓઆરએસ
glucon      | Glucon-D 500 g                 | pack   | 220  | hydration | otc      | 0.8  | 12  | glucon d, glucon-d, glucond, glucose, ग्लूकॉन डी, ग्लूकोज, ગ્લુકોન ડી
volini      | Volini Gel 30 g                | tube   | 145  | pain      | otc      | 1    | 24  | volini, वोलिनी, વોલિની | | paingel
moov        | Moov 25 g                      | tube   | 115  | pain      | otc      | 1    | 24  | moov, move cream, मूव, મૂવ | | paingel
zandu       | Zandu Balm                     | pc     | 45   | pain      | otc      | 1.2  | 24  | zandu, zandu balm, झंडू, झंडू बाम | | paingel
iodex       | Iodex 16 g                     | pc     | 60   | pain      | otc      | 0.6  | 24  | iodex, आयोडेक्स | | paingel
bandaid     | Band-Aid (10)                  | pack   | 30   | firstaid  | surgical | 2    | 24  | band aid, bandaid, bandage strip, patti, बैंड एड, पट्टी, બેન્ડ એઇડ
dettolliq   | Dettol Antiseptic 125 ml       | bottle | 80   | firstaid  | otc      | 1.2  | 24  | dettol, dettol liquid, antiseptic, डेटॉल, डेटॉल लिक्विड, ડેટોલ
cotton      | Cotton Roll 50 g               | pc     | 40   | firstaid  | surgical | 1    | 24  | cotton, rui, cotton roll, रुई, कापूस, રૂ
crepe       | Crepe Bandage                  | pc     | 110  | firstaid  | surgical | 0.4  | 12  | crepe, crepe bandage, bandage, क्रेप बैंडेज, पट्टा
thermo      | Digital Thermometer            | pc     | 250  | devices   | surgical | 0.2  | 10  | thermometer, tharmameter, थर्मामीटर, થર્મોમીટર
bpmon       | BP Monitor                     | pc     | 1850 | devices   | surgical | 0.03 | 2   | bp machine, bp monitor, bp meter, बीपी मशीन, બીપી મશીન
oximeter    | Pulse Oximeter                 | pc     | 900  | devices   | surgical | 0.05 | 4   | oximeter, oxymeter, ऑक्सीमीटर
mask        | Face Mask (3-ply)              | pc     | 5    | devices   | surgical | 6    | 100 | mask, face mask, masks, मास्क, માસ્ક
sanitizer   | Dettol Sanitizer 50 ml         | bottle | 30   | hygiene   | otc      | 1.5  | 48  | sanitizer, sanitiser, सैनिटाइज़र, सॅनिटायझर, સેનિટાઇઝર
odomos      | Odomos 50 g                    | tube   | 95   | hygiene   | otc      | 1    | 24  | odomos, mosquito cream, ओडोमॉस, ઓડોમોસ
whisper     | Whisper Choice (7)             | pack   | 40   | hygiene   | otc      | 2.5  | 48  | whisper, pads, sanitary pad, sanitary pads, व्हिस्पर, पैड, વ્હિસ્પર
diaper      | MamyPoko Pants M (8)           | pack   | 99   | baby      | otc      | 1.5  | 24  | mamypoko, mamy poko, मैमीपोको | | diaper
babypowder  | Johnson's Baby Powder 100 g    | pc     | 95   | baby      | otc      | 0.6  | 24  | baby powder, johnson, johnsons, जॉनसन, बेबी पाउडर
cerelac     | Cerelac Wheat Apple 300 g      | pack   | 290  | baby      | otc      | 0.5  | 12  | cerelac, serelac, सेरेलैक, સેરેલેક
gripe       | Woodward's Gripe Water         | bottle | 70   | baby      | otc      | 0.5  | 24  | gripe water, gripe, woodwards, ग्राइप वॉटर
horlicks    | Horlicks 500 g                 | pack   | 280  | nutrition | otc      | 0.6  | 12  | horlicks, horliks, हॉर्लिक्स, હોર્લિક્સ | | healthdrink
bournvita   | Bournvita 500 g                | pack   | 245  | nutrition | otc      | 0.7  | 12  | bournvita, bornvita, बॉर्नविटा, बोर्नविटा, બોર્નવિટા | | healthdrink
protinex    | Protinex 250 g                 | pack   | 520  | nutrition | otc      | 0.2  | 6   | protinex, protein powder, प्रोटिनेक्स | | healthdrink
chyawan     | Dabur Chyawanprash 500 g       | pack   | 240  | ayurveda  | otc      | 0.6  | 12  | chyawanprash, chyavanprash, chavanprash, च्यवनप्राश, ચ્યવનપ્રાશ
liv52       | Himalaya Liv.52 (100)          | bottle | 160  | ayurveda  | otc      | 0.4  | 12  | liv 52, liv52, liv, लिव 52
vaseline    | Vaseline 40 ml                 | pc     | 65   | skin      | otc      | 1    | 24  | vaseline, vasline, वैसलीन, વેસેલિન
boroplus    | Boroplus 40 ml                 | tube   | 75   | skin      | otc      | 1.2  | 24  | boroplus, boro plus, बोरोप्लस, બોરોપ્લસ
calamine    | Calamine Lotion                | bottle | 120  | skin      | otc      | 0.4  | 12  | calamine, कैलामाइन
facewash    | Himalaya Face Wash 100 ml      | tube   | 160  | skin      | otc      | 0.5  | 12  | face wash, facewash, फेसवॉश, ફેસવોશ
`,
    0.8,
  ),
  suppliers: parseSuppliers(`
pharma   | Pharma distributor       | फार्मा डिस्ट्रीब्यूटर | 1,3,5 | distributor | pharma, medical distributor, distributor, फार्मा
otc      | FMCG and OTC stockist    | ओटीसी स्टॉकिस्ट     | 2     | distributor | stockist, otc, fmcg, स्टॉकिस्ट
surgical | Surgical supplies dealer | सर्जिकल डीलर       | 6     | wholesaler  | surgical, surgical wala, सर्जिकल
`),
  customers: parseCustomers(`
kulkarni   | Kulkarni aaji        | कुलकर्णी आजी       | household | 420  | 10 | bournvita isabgol vicks thermo           | n | 0  | 98•••••301@ybl
mehtauncle | Mehta uncle          | मेहता अंकल         | household | 260  | 12 | liv52 eno digene                         | n | 0  | mehta.d•••@okhdfc
fernandes  | Fernandes aunty      | फर्नांडिस आंटी      | household | 380  | 8  | diaper cerelac babypowder gripe          | y | 0  | fern.a•••@oksbi
priya      | Priya                | प्रिया              | household | 180  | 14 | whisper facewash sanitizer               | n | 0  | priya.m•••@ybl
vikram     | Vikram (gym trainer) | विक्रम             | business  | 900  | 15 | protinex glucon ors                      | y | 0  | vikram.fit•••@okaxis
carehome   | Senior care home     | वृद्धाश्रम          | office    | 2200 | 14 | cotton mask bandaid crepe dettolliq      | y | 0  | care.home•••@oksbi
shaikh     | Shaikh bhai          | शेख भाई            | household | 240  | 9  | odomos vicks strepsils                   | n | 27 | 99•••••115@paytm
rao        | Rao sir              | राव सर             | household | 310  | 11 | horlicks chyawan liv52                   | n | 0  | rao.v•••@ibl
neha       | Neha                 | नेहा               | household | 520  | 6  | diaper babypowder gripe cerelac          | n | 0  | neha.j•••@okicici
`),
  seasons: [
    {
      id: "winter",
      name: { en: "Winter colds", hi: "सर्दी का मौसम", hinglish: "Sardi", mr: "हिवाळा", gu: "શિયાળો" },
      peaks: ["2027-01-08", "2026-01-08"],
      lead: 40,
      tail: 40,
      boost: { cold: 2, skin: 1.5, chyawan: 1.8 },
      words: ["winter", "sardi", "thand", "hivala", "सर्दी", "ठंड", "हिवाळा", "थंडी", "શિયાળો", "ઠંડી"],
    },
    {
      id: "monsoon",
      name: { en: "Monsoon", hi: "बारिश", hinglish: "Baarish", mr: "पावसाळा", gu: "ચોમાસું" },
      peaks: ["2027-07-25", "2026-07-25"],
      lead: 35,
      tail: 45,
      boost: { odomos: 2.2, ors: 1.6, digestion: 1.3 },
      words: ["monsoon", "baarish", "barish", "rain", "बारिश", "पावसाळा", "ચોમાસું"],
    },
    {
      id: "summer",
      name: { en: "Summer", hi: "गर्मी", hinglish: "Garmi", mr: "उन्हाळा", gu: "ઉનાળો" },
      peaks: ["2027-05-05", "2026-05-05"],
      lead: 45,
      tail: 40,
      boost: { hydration: 2.2 },
      words: ["summer", "garmi", "गर्मी", "उन्हाळा", "ઉનાળો"],
    },
  ],
};
