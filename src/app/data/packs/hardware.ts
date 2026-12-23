import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

export const hardware: ShopPack = {
  id: "hardware",
  name: { en: "Hardware & paint", hi: "हार्डवेयर और पेंट", hinglish: "Hardware & paint", mr: "हार्डवेअर व पेंट", gu: "હાર્ડવેર અને પેઇન્ટ" },
  sampleName: "Mahalaxmi Hardware & Paints",
  sampleArea: "Thane West",
  avgBill: 640,
  billsPerDay: 35,
  upiShare: 0.55,
  creditShare: 0.12,
  hours: [9, 21],
  scale: 2,
  cats: parseLabels(`
paint      | Paint           | पेंट            | Paint          | रंग              | પેઇન્ટ
adhesive   | Adhesives       | गोंद-सीलेंट       | Fevicol, seal  | चिकटवणारे         | ગુંદર
fasteners  | Screws & nails  | पेंच-कील         | Pech-keel      | स्क्रू-खिळे        | સ્ક્રૂ-ખીલી
electrical | Electrical      | बिजली का सामान    | Electrical     | विजेचे साहित्य      | ઇલેક્ટ્રિકલ
plumbing   | Plumbing        | प्लंबिंग          | Plumbing       | प्लंबिंग           | પ્લમ્બિંગ
tools      | Tools & locks   | औज़ार और ताले     | Auzaar, tala   | हत्यारे व कुलूप     | સાધનો અને તાળાં
building   | Cement          | सीमेंट           | Cement         | सिमेंट            | સિમેન્ટ
`),
  groups: parseGroups(`
paint  | paint, paints, rang, colour, color, पेंट, रंग, પેઇન્ટ, રંગ
glue   | glue, gum, adhesive, gond, गोंद, ગુંદર
tape   | tape, टेप, ટેપ
light  | light, lights, लाइट, દીવો
`),
  items: parseItems(
    `
tractor     | Asian Paints Tractor Emulsion 4 L | box   | 980  | paint      | paintdist  | 0.5  | 4   | tractor, tractor emulsion, emulsion, interior paint, ट्रैक्टर, इमल्शन | | paint
apex        | Asian Paints Apex 4 L             | box   | 1650 | paint      | paintdist  | 0.2  | 4   | apex, exterior paint, एपेक्स | | paint
enamel      | Apcolite Enamel 1 L               | box   | 420  | paint      | paintdist  | 0.4  | 6   | enamel, apcolite, oil paint, इनेमल, ઇનેમલ | | paint
primer      | Wall Primer 4 L                   | box   | 650  | paint      | paintdist  | 0.3  | 4   | primer, प्राइमर, પ્રાઇમર
putty       | Birla Wall Putty 20 kg            | bag   | 850  | paint      | paintdist  | 0.25 | 5   | putty, wall putty, birla, पुट्टी, पुटी, પુટ્ટી
thinner     | Thinner 1 L                       | bottle| 120  | paint      | paintdist  | 0.6  | 12  | thinner, थिनर, થિનર
brush       | Paint Brush 2 inch                | pc    | 60   | paint      | hwwhole    | 1.4  | 24  | brush, paint brush, ब्रश, ब्रुश, બ્રશ
roller      | Paint Roller 9 inch               | pc    | 180  | paint      | hwwhole    | 0.4  | 12  | roller, paint roller, रोलर, રોલર
sandpaper   | Sandpaper                         | pc    | 12   | paint      | hwwhole    | 3    | 100 | sandpaper, regmal, polish paper, रेगमाल, पॉलिश पेपर
fevicolsh   | Fevicol SH 1 kg                   | pack  | 390  | adhesive   | hwwhole    | 0.4  | 12  | fevicol, fevicol sh, फेविकोल, ફેવિકોલ | | glue
mseal       | M-Seal 50 g                       | pack  | 50   | adhesive   | hwwhole    | 1.6  | 24  | m seal, mseal, m-seal, एम सील, એમ સીલ | | glue
araldite    | Araldite                          | pack  | 120  | adhesive   | hwwhole    | 0.4  | 12  | araldite, अराल्डाइट | | glue
screws      | Wood Screws 1 inch (100)          | box   | 90   | fasteners  | hwwhole    | 0.6  | 10  | screw, screws, pech, peich, पेंच, स्क्रू, स्क्रु, સ્ક્રૂ
nails       | Nails 2 inch                      | kg    | 110  | fasteners  | hwwhole    | 0.8  | 10  | nails, nail, keel, kil, khile, कील, खिळे, ખીલી | कील/खिळे/ખીલી
plugs       | Wall Plugs (100)                  | pack  | 40   | fasteners  | hwwhole    | 1    | 20  | wall plug, wall plugs, gitti, rawl plug, गिट्टी, प्लग
wire        | Havells Wire 1.5 sq mm (90 m)     | coil  | 1450 | electrical | electrical | 0.12 | 5   | wire, havells, cable, taar, तार, वायर, वायर बंडल, વાયર
switch      | Anchor Switch 6 A                 | pc    | 30   | electrical | electrical | 3    | 50  | switch, anchor switch, स्विच, બટન, સ્વિચ
socket      | Anchor Socket 6 A                 | pc    | 45   | electrical | electrical | 1.8  | 50  | socket, plug socket, सॉकेट, સોકેટ
bulb        | Philips LED Bulb 9 W              | pc    | 99   | electrical | electrical | 4    | 50  | bulb, led bulb, philips, बल्ब, बल्ब, બલ્બ | | light
tube        | LED Tube Light 20 W               | pc    | 260  | electrical | electrical | 0.7  | 20  | tube light, tubelight, tube, ट्यूबलाइट, ट्यूब लाइट | | light
extension   | Extension Board (4 sockets)       | pc    | 299  | electrical | electrical | 0.5  | 10  | extension, extension board, spike guard, एक्सटेंशन, એક્સટેન્શન
insulation  | Insulation Tape                   | pc    | 20   | electrical | electrical | 4    | 50  | insulation tape, black tape, बिजली टेप | | tape
mcb         | MCB 16 A                          | pc    | 260  | electrical | electrical | 0.3  | 12  | mcb, एमसीबी
pipe        | PVC Pipe 1/2 inch (3 m)           | pc    | 120  | plumbing   | plumbing   | 0.8  | 20  | pipe, pvc pipe, पाइप, पाईप, પાઇપ
elbow       | CPVC Elbow 1/2 inch               | pc    | 15   | plumbing   | plumbing   | 4    | 100 | elbow, एल्बो, એલ્બો
teflon      | Teflon Tape                       | pc    | 15   | plumbing   | plumbing   | 3    | 50  | teflon, teflon tape, टेफ्लॉन | | tape
tap         | Bib Cock (tap)                    | pc    | 260  | plumbing   | plumbing   | 0.4  | 10  | tap, nal, toti, bib cock, टोटी, नल, नळ, નળ
valve       | Ball Valve 1/2 inch               | pc    | 150  | plumbing   | plumbing   | 0.3  | 10  | valve, ball valve, वाल्व, વાલ્વ
solvent     | PVC Solvent Cement                | pc    | 70   | plumbing   | plumbing   | 0.6  | 24  | solvent, solution, solvent cement, सॉल्वेंट
hammer      | Hammer                            | pc    | 250  | tools      | hwwhole    | 0.15 | 6   | hammer, hathoda, hatoda, हथौड़ा, हथौडा, हातोडा, હથોડી
screwdriver | Screwdriver Set                   | set   | 180  | tools      | hwwhole    | 0.3  | 10  | screwdriver, pechkas, peckas, पेचकस, स्क्रूड्राइवर, પેચિયું
mtape       | Measuring Tape 5 m                | pc    | 120  | tools      | hwwhole    | 0.4  | 12  | measuring tape, inch tape, feeta, फीता, मेजरिंग टेप | | tape
lock        | Godrej Padlock 50 mm              | pc    | 380  | tools      | hwwhole    | 0.3  | 10  | lock, padlock, tala, taala, godrej, ताला, कुलूप, તાળું
hacksaw     | Hacksaw Blade                     | pc    | 20   | tools      | hwwhole    | 1    | 50  | hacksaw, blade, hexa blade, आरी, ब्लेड
cementbag   | UltraTech Cement 50 kg            | bag   | 420  | building   | cement     | 2.5  | 10  | cement, ultratech, cement bag, सीमेंट, सिमेंट, સિમેન્ટ
whitecement | White Cement 1 kg                 | pack  | 50   | building   | cement     | 1    | 20  | white cement, safed cement, birla white, व्हाइट सीमेंट, सफेद सीमेंट
`,
    0.78,
  ),
  suppliers: parseSuppliers(`
paintdist  | Paint distributor            | पेंट डिस्ट्रीब्यूटर | 1             | distributor | paint wala, asian paints, paint distributor, पेंट वाला
electrical | Electrical wholesaler        | इलेक्ट्रिकल होलसेलर | 3             | wholesaler  | electrical wala, wire wala, bijli wala, इलेक्ट्रिकल वाला
plumbing   | Plumbing and sanitary dealer | प्लंबिंग डीलर       | 4             | wholesaler  | plumbing, pipe wala, sanitary, पाइप वाला
hwwhole    | Hardware wholesaler          | हार्डवेयर होलसेलर   | 6             | wholesaler  | hardware wholesaler, wholesaler, होलसेलर
cement     | Cement dealer                | सीमेंट डीलर        | 1,2,3,4,5,6   | distributor | cement wala, cement dealer, सीमेंट वाला
`),
  customers: parseCustomers(`
salim     | Salim bhai (contractor)   | सलीम भाई (ठेकेदार)    | contractor | 3200 | 4  | cementbag putty primer tractor     | y | 0  | salim.const•••@okaxis
raju      | Raju painter              | राजू पेंटर            | contractor | 1800 | 5  | tractor brush roller sandpaper     | y | 0  | 98•••••621@ybl
anil      | Anil plumber              | अनिल प्लंबर           | contractor | 650  | 3  | pipe elbow teflon solvent          | y | 0  | anil.plumb•••@ibl
deepak    | Deepak electrician        | दीपक इलेक्ट्रीशियन      | contractor | 900  | 4  | wire switch socket insulation      | n | 22 | deepak.e•••@oksbi
society   | Society office            | सोसायटी ऑफिस          | office     | 1500 | 20 | bulb tube lock tap                 | y | 0  | society.sk•••@okhdfc
deshmukh  | Deshmukh ji               | देशमुख जी            | household  | 350  | 25 | bulb mseal plugs                   | n | 0  | 97•••••902@paytm
iqbal     | Iqbal carpenter           | इक़बाल कारपेंटर        | contractor | 700  | 6  | screws fevicolsh sandpaper nails   | n | 0  | iqbal.c•••@ybl
naik      | Naik sir                  | नाईक सर              | household  | 480  | 30 | enamel thinner brush               | n | 0  | naik.p•••@okicici
`),
  seasons: [
    {
      id: "diwali",
      name: { en: "Diwali painting season", hi: "दिवाली की पुताई", hinglish: "Diwali ki putai", mr: "दिवाळीचे रंगकाम", gu: "દિવાળીનું રંગકામ" },
      peaks: ["2026-10-25", "2027-10-15"],
      lead: 45,
      tail: 10,
      boost: { paint: 2.2 },
      words: ["diwali", "putai", "rang", "दिवाली", "पुताई", "दिवाळी", "રંગકામ", "દિવાળી"],
    },
    {
      id: "monsoon",
      name: { en: "Monsoon", hi: "बारिश", hinglish: "Baarish", mr: "पावसाळा", gu: "ચોમાસું" },
      peaks: ["2027-07-15", "2026-07-15"],
      lead: 35,
      tail: 45,
      boost: { plumbing: 1.4, paint: 0.6, mseal: 1.8 },
      words: ["monsoon", "baarish", "rain", "leak", "बारिश", "पावसाळा", "ચોમાસું"],
    },
    {
      id: "wedding",
      name: { en: "Wedding season", hi: "शादियों का मौसम", hinglish: "Shaadi season", mr: "लग्नसराई", gu: "લગ્નગાળો" },
      peaks: ["2026-12-10", "2027-12-10"],
      lead: 30,
      tail: 60,
      boost: { electrical: 1.3 },
      words: ["wedding", "shaadi", "shadi", "lagna", "शादी", "लग्न", "લગ્ન"],
    },
  ],
};
