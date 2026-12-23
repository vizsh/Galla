import type { ShopPack } from "../types.ts";
import { parseCustomers, parseGroups, parseItems, parseLabels, parseSuppliers } from "./make.ts";

export const mobile: ShopPack = {
  id: "mobile",
  name: { en: "Mobile & accessories", hi: "मोबाइल एक्सेसरीज़", hinglish: "Mobile accessories", mr: "मोबाईल ॲक्सेसरीज", gu: "મોબાઇલ એક્સેસરીઝ" },
  sampleName: "Galaxy Mobile Point",
  sampleArea: "Andheri East, Mumbai",
  avgBill: 320,
  billsPerDay: 45,
  upiShare: 0.74,
  creditShare: 0.03,
  hours: [10, 22],
  scale: 1.5,
  cats: parseLabels(`
cables     | Cables          | केबल              | Cable           | केबल              | કેબલ
chargers   | Chargers        | चार्जर             | Charger         | चार्जर             | ચાર્જર
audio      | Audio           | ईयरफ़ोन-स्पीकर       | Earphone-speaker | इयरफोन-स्पीकर      | ઇયરફોન-સ્પીકર
protection | Covers & glass  | कवर और ग्लास         | Cover-glass     | कव्हर व ग्लास       | કવર અને ગ્લાસ
storage    | Storage         | मेमोरी कार्ड         | Memory card     | मेमरी कार्ड         | મેમરી કાર્ડ
gadgets    | Gadgets         | गैजेट्स             | Gadgets         | गॅजेट्स            | ગેજેટ્સ
phones     | Phones          | फ़ोन               | Phone           | फोन               | ફોન
services   | Services        | सेवाएँ              | Services        | सेवा               | સેવાઓ
`),
  groups: parseGroups(`
cable     | cable, cables, data cable, wire, केबल, डेटा केबल, કેબલ
charger   | charger, chargers, adapter, चार्जर, ચાર્જર
earphone  | earphone, earphones, headphone, headphones, handsfree, hands free, इयरफोन, ईयरफोन, हेडफोन, ઇયરફોન
cover     | cover, covers, case, mobile cover, कवर, कव्हर, કવર
`),
  items: parseItems(
    `
typec      | Type-C Cable 1 m          | pc   | 149  | cables     | accwhole | 3    | 20 | type c, type-c, c type, ctype, typec, टाइप सी, ટાઇપ સી | | cable
lightning  | Lightning Cable (iPhone)  | pc   | 299  | cables     | accwhole | 0.6  | 10 | iphone cable, lightning, lightning cable, आईफोन केबल | | cable
microusb   | Micro USB Cable           | pc   | 99   | cables     | accwhole | 0.9  | 20 | micro usb, v8, v8 cable, माइक्रो यूएसबी | | cable
ctoc       | Type-C to C Cable         | pc   | 199  | cables     | accwhole | 1    | 20 | c to c, type c to c, c to c cable | | cable
aux        | AUX Cable                 | pc   | 99   | cables     | accwhole | 0.3  | 20 | aux, aux cable, ऑक्स | | cable
charger20  | 20 W Fast Charger         | pc   | 399  | chargers   | accwhole | 1.4  | 10 | fast charger, 20 watt, 20w, 20 w charger, फास्ट चार्जर | | charger
charger33  | 33 W Charger              | pc   | 699  | chargers   | accwhole | 0.5  | 10 | 33 watt, 33w, 33w charger | | charger
carcharger | Car Charger               | pc   | 299  | chargers   | accwhole | 0.2  | 10 | car charger, कार चार्जर | | charger
powerbank  | 10000 mAh Power Bank      | pc   | 899  | chargers   | audio    | 0.4  | 6  | power bank, powerbank, पावर बैंक, पॉवर बँक, પાવર બેંક
earwired   | Wired Earphones           | pc   | 199  | audio      | audio    | 1.4  | 20 | wired earphone, wired earphones, wire wala earphone | | earphone
earc       | Type-C Earphones          | pc   | 299  | audio      | audio    | 0.8  | 20 | type c earphone, type-c earphones | | earphone
neckband   | Bluetooth Neckband        | pc   | 999  | audio      | audio    | 0.4  | 10 | neckband, neck band, bluetooth earphone, नेकबैंड | | earphone
tws        | TWS Earbuds               | pc   | 1299 | audio      | audio    | 0.4  | 10 | earbuds, buds, tws, airdopes, ईयरबड्स, ઇયરબડ્સ | | earphone
speaker    | Bluetooth Speaker         | pc   | 799  | audio      | audio    | 0.2  | 6  | speaker, bluetooth speaker, स्पीकर, સ્પીકર
glass      | Tempered Glass            | pc   | 99   | protection | accwhole | 6    | 50 | tempered glass, tempered, glass, screen guard, guard, टेम्पर्ड ग्लास, ग्लास, ગ્લાસ
cover      | Back Cover                | pc   | 199  | protection | accwhole | 4    | 50 | back cover, बैक कवर, બેક કવર | | cover
flip       | Flip Cover                | pc   | 249  | protection | accwhole | 0.6  | 20 | flip cover, flip, फ्लिप कवर | | cover
lensguard  | Camera Lens Protector     | pc   | 99   | protection | accwhole | 0.5  | 20 | lens protector, camera glass, lens guard
sd64       | 64 GB Memory Card         | pc   | 499  | storage    | accwhole | 0.4  | 10 | memory card, sd card, memory, मेमोरी कार्ड, મેમરી કાર્ડ
pen32      | 32 GB Pen Drive           | pc   | 349  | storage    | accwhole | 0.3  | 10 | pen drive, pendrive, पेन ड्राइव, પેન ડ્રાઇવ
otg        | OTG Adapter               | pc   | 49   | storage    | accwhole | 0.8  | 20 | otg, otg adapter, ओटीजी
holder     | Bike Mobile Holder        | pc   | 349  | gadgets    | accwhole | 0.25 | 10 | bike holder, mobile holder, holder, होल्डर
stand      | Phone Stand               | pc   | 99   | gadgets    | accwhole | 0.3  | 20 | stand, phone stand, mobile stand, स्टैंड
tripod     | Tripod / Selfie Stick     | pc   | 299  | gadgets    | accwhole | 0.2  | 10 | tripod, selfie stick, ट्राइपॉड, सेल्फी स्टिक
ringlight  | Ring Light                | pc   | 499  | gadgets    | accwhole | 0.1  | 5  | ring light, रिंग लाइट
watch      | Smart Watch               | pc   | 1499 | gadgets    | audio    | 0.15 | 5  | smart watch, smartwatch, watch, स्मार्ट वॉच, ઘડિયાળ
mouse      | Wireless Mouse            | pc   | 449  | gadgets    | accwhole | 0.2  | 10 | mouse, माउस
battery    | Duracell AA (2)           | pack | 70   | gadgets    | accwhole | 1    | 24 | battery, cell, aa battery, duracell, बैटरी, सेल, બેટરી
keypad     | Keypad Phone              | pc   | 1299 | phones     | accwhole | 0.1  | 5  | keypad phone, basic phone, chhota phone, button phone, कीपैड फोन
recharge   | Mobile Recharge (₹299)    | svc  | 299  | services   | recharge | 22   | 1  | recharge, top up, रिचार्ज, રિચાર્જ | | | svc, m=0.97
repair     | Repair (labour)           | svc  | 250  | services   | -        | 1.5  | 1  | repair, repairing, rippare, रिपेयर, रिपेअर, દુરસ્તી | | | svc, m=0.1
fitting    | Glass Fitting             | svc  | 30   | services   | -        | 4    | 1  | fitting, glass fitting, फिटिंग | | | svc, m=0
`,
    0.62,
  ),
  suppliers: parseSuppliers(`
accwhole | Accessories wholesaler   | एक्सेसरीज़ होलसेलर    | 1,4           | wholesaler  | wholesaler, accessory wala, manish market, होलसेलर
audio    | Audio brand distributor  | ऑडियो डिस्ट्रीब्यूटर    | 6             | distributor | boat, audio distributor, earphone wala, डिस्ट्रीब्यूटर
recharge | Recharge distributor     | रिचार्ज डिस्ट्रीब्यूटर   | 0,1,2,3,4,5,6 | distributor | recharge wala, recharge distributor, रिचार्ज वाला
`),
  customers: parseCustomers(`
aryan  | Aryan (college)        | आर्यन              | student   | 450  | 20 | tws glass cover               | n | 0  | aryan.k•••@ybl
pooja  | Pooja                  | पूजा               | household | 300  | 30 | recharge cover                | n | 0  | pooja.s•••@okicici
sunil  | Sunil (delivery rider) | सुनील              | business  | 260  | 7  | recharge powerbank holder     | y | 0  | 98•••••447@paytm
riders | Delivery riders group  | डिलीवरी राइडर्स      | business  | 900  | 10 | holder powerbank charger20    | y | 0  | riders.grp•••@okaxis
pawar  | Pawar kaka             | पवार काका           | household | 150  | 30 | recharge keypad battery       | n | 0  | 97•••••211@ybl
imran  | Imran                  | इमरान              | household | 320  | 15 | earwired glass recharge       | n | 41 | imran.q•••@ibl
meena  | Meena madam            | मीना मैडम           | household | 220  | 28 | recharge cover typec          | n | 0  | meena.r•••@oksbi
cyber  | Cyber cafe (Shivam)    | शिवम साइबर कैफ़े      | business  | 1400 | 14 | pen32 mouse typec aux         | y | 0  | shivam.cyber•••@okhdfc
`),
  seasons: [
    {
      id: "festive",
      name: { en: "Festive sale season", hi: "त्योहारों की सेल", hinglish: "Festive sale", mr: "सणासुदीचा सेल", gu: "તહેવારોનો સેલ" },
      peaks: ["2026-11-01", "2027-10-22"],
      lead: 25,
      tail: 10,
      boost: { audio: 1.8, gadgets: 1.6, chargers: 1.3 },
      words: ["diwali", "festive", "festival", "dussehra", "दिवाली", "त्योहार", "दिवाळी", "સેલ", "દિવાળી"],
    },
    {
      id: "college",
      name: { en: "College reopening", hi: "कॉलेज खुलना", hinglish: "College khulna", mr: "कॉलेज सुरू", gu: "કોલેજ શરૂ" },
      peaks: ["2027-07-10", "2026-07-10"],
      lead: 15,
      tail: 20,
      boost: { storage: 1.5, audio: 1.3 },
      words: ["college", "kolej", "कॉलेज", "કોલેજ"],
    },
    {
      id: "newyear",
      name: { en: "Christmas and New Year", hi: "क्रिसमस और नया साल", hinglish: "Christmas, New Year", mr: "ख्रिसमस व नवीन वर्ष", gu: "ક્રિસમસ અને નવું વર્ષ" },
      peaks: ["2026-12-28", "2027-12-28"],
      lead: 12,
      tail: 5,
      boost: { audio: 1.4, speaker: 2, gadgets: 1.3 },
      words: ["christmas", "new year", "naya saal", "क्रिसमस", "नया साल", "नवीन वर्ष", "ક્રિસમસ"],
    },
  ],
};
