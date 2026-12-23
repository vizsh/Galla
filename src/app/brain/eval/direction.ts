/* Who gave whom. A wrong guess here turns a debt into a payment, so the rule is grammar, not odds,
   and when a sentence really doesn't say, Galla has to ask. */

/** Money or goods went from the shop to the person: udhaar. */
export const GAVE: string[] = [
  "Ramesh ko 100 diye",
  "Gupta ji ko 340 diye",
  "गुप्ता जी को 340 दिए",
  "रमेश को 200 दिये",
  "Suresh ko 100 diye",
  "gave 200 to Suresh",
  "I gave Gupta 200",
  "गुप्तांना 340 दिले",
  "ગુપ્તાને 340 આપ્યા",
  "guptane 340 aapya",
  "Gupta ji ko 340 ka udhaar",
  "Gupta ji le gaye 340",
  "Suresh ko 200 ka saman diya",
  "सुरेशला 200 दिले",
  "સુરેશને 200 આપ્યા",
  "Gupta took 340 on credit",
  "lent Suresh 200",
  "Gupta 340 likho",
  "write 340 for Gupta",
  "Gupta ji 340 udhaar",
  "गुप्ता जी के खाते में 340 लिखो",
  "Suresh 200 le gaya",
  "सुरेश 200 ले गया",
  "सुरेश 200 घेऊन गेला",
  "સુરેશ 200 લઈ ગયો",
  "Gupta ji se 340 lene hain",
  "gupta ne 340 udhaar liya",
  "I gave 200 to Sharma aunty",
  "put 150 on Gupta's account",
  "Gupta owes 340 more",
];

/** Money came back to the shop: a repayment. */
export const GOT: string[] = [
  "Ramesh ne 100 diye",
  "Gupta ji ne 340 diye",
  "गुप्ता जी ने 340 दिए",
  "रमेश ने 200 दिये",
  "Suresh ne 100 diye",
  "Suresh gave 200",
  "Gupta gave me 200",
  "गुप्तांनी 340 दिले",
  "ગુપ્તાએ 340 આપ્યા",
  "gupta e 340 aapya",
  "Gupta ji se 340 mile",
  "Suresh 200 de gaya",
  "सुरेशने 200 दिले",
  "સુરેશે 200 આપ્યા",
  "Gupta paid 340",
  "received 200 from Suresh",
  "got 340 from Gupta",
  "Gupta ji 340 jama",
  "गुप्ता जी ने 340 जमा किए",
  "Suresh ne 200 chukaye",
  "सुरेश 200 दे गया",
  "सुरेश 200 देऊन गेला",
  "સુરેશ 200 આપી ગયો",
  "Gupta cleared 340",
  "Gupta returned 340",
  "Gupta ji ne 340 wapas kiye",
  "collected 200 from Suresh",
];

/** Nothing in the sentence says which way: Galla must ask. */
export const EITHER: string[] = [
  "Gupta 340",
  "Suresh 200",
  "गुप्ता जी 340",
  "ગુપ્તા 340",
];

/** Fifty names people really have, as they are written in Latin, Devanagari and Gujarati. */
export const NAMES: [latin: string, devanagari: string, gujarati: string][] = `
Ram राम રામ | Ramesh रमेश રમેશ | Suresh सुरेश સુરેશ | Mahesh महेश મહેશ | Pooja पूजा પૂજા | Neha नेहा નેહા |
Anita अनिता અનિતા | Sunita सुनीता સુનીતા | Rekha रेखा રેખા | Seema सीमा સીમા | Raju राजू રાજુ |
Vijay विजय વિજય | Ajay अजय અજય | Sanjay संजय સંજય | Rahul राहुल રાહુલ | Amit अमित અમિત | Priya प्रिया પ્રિયા |
Kavita कविता કવિતા | Lata लता લતા | Usha उषा ઉષા | Gupta गुप्ता ગુપ્તા | Sharma शर्मा શર્મા | Verma वर्मा વર્મા |
Mehta मेहता મહેતા | Mishra मिश्रा મિશ્રા | Shah शाह શાહ | Patel पटेल પટેલ | Patil पाटील પાટીલ |
Joshi जोशी જોષી | Desai देसाई દેસાઈ | Khan खान ખાન | Shaikh शेख શેખ | Yadav यादव યાદવ | Jadhav जाधव જાધવ |
Pawar पवार પવાર | Singh सिंह સિંહ | Kumar कुमार કુમાર | Iyer अय्यर અય્યર | Nair नायर નાયર | Pinky पिंकी પિંકી |
Hari हरि હરિ | Ganesh गणेश ગણેશ | Krishna कृष्णा કૃષ્ણા | Gopal गोपाल ગોપાલ | Salim सलीम સલીમ |
Imran इमरान ઇમરાન | Deepak दीपक દીપક | Asha आशा આશા | Raja राजा રાજા | Sita सीता સીતા
`
  .split("|")
  .map((x) => x.trim().split(" ") as [string, string, string]);

/** What is said of each of them: "out" is udhaar, "in" is money that came back. */
type Say = { script: 0 | 1 | 2; out: string[]; in: string[] };
export const SAID: Record<"hinglish" | "en" | "hi" | "mr" | "gu", Say> = {
  hinglish: {
    script: 0,
    out: ["@ ko 340 diye", "@ ko 340 udhaar", "maine @ ko 340 diye", "aaj @ ko 340 udhaar diya", "@ ne 340 ka saamaan udhaar liya"],
    in: ["@ ne 340 diye", "@ se 340 mile", "aaj @ ne 340 diye", "@ ne 340 jama kiye", "@ ne udhaar ke 340 diye"],
  },
  en: { script: 0, out: ["gave @ 340", "@ took goods for 340 on credit", "i gave @ 340", "340 udhaar to @"], in: ["@ gave 340", "got 340 from @", "@ paid 340 today", "received 340 from @"] },
  hi: { script: 1, out: ["@ को 340 दिए", "@ को 340 उधार", "मैंने @ को 340 दिए", "आज @ को 340 उधार दिया"], in: ["@ ने 340 दिए", "@ से 340 मिले", "आज @ ने 340 दिए", "@ ने 340 जमा किए"] },
  mr: { script: 1, out: ["@ला 340 दिले", "@ यांना 340 उधार", "मी @ला 340 दिले", "आज @ला 340 उधार दिले"], in: ["@ने 340 दिले", "@ यांनी 340 दिले", "आज @ने 340 दिले", "@कडून 340 मिळाले"] },
  // "#" is the name with the ending Gujarati puts on whoever did it.
  gu: { script: 2, out: ["@ને 340 આપ્યા", "@ને 340 ઉધાર", "મેં @ને 340 આપ્યા", "આજે @ને 340 ઉધાર આપ્યા"], in: ["# 340 આપ્યા", "@ પાસેથી 340 મળ્યા", "આજે # 340 આપ્યા", "# 340 જમા કર્યા"] },
};

/** "Gupta ji 300" says neither, so Galla asks; and this is how people answer. */
export const WHICH_WAY: { said: string; out: string; in: string }[] = [
  { said: "Gupta ji 300", out: "diye | udhaar | udhaar diya | maine diye | main ne diye | unko diye | gupta ji ko diye | gupta ko diye", in: "unhone diye | usne diye | gupta ji ne diye | gupta ne diye | gupta ji ne 300 diye | wapas aaye | jama | mile" },
  { said: "Raju 300", out: "diye | maine diye | unko diye | raju ko diye | raju ko 300 diye", in: "unhone diye | usne diye | raju ne diye | raju ne 300 diye | raju se mile | wapas aaye" },
  { said: "राजू 300", out: "दिए | मैंने दिए | उनको दिए | राजू को दिए | राजू को 300 दिए", in: "उन्होंने दिए | उसने दिए | राजू ने दिए | राजू ने 300 दिए | वापस आए" },
  { said: "गुप्ता जी 300", out: "दिए | मैंने दिए | गुप्ता जी को दिए", in: "उन्होंने दिए | गुप्ता जी ने दिए" },
  { said: "Raju 300", out: "gave | i gave | i gave him | we gave | gave him | gave raju | on credit", in: "he gave | they gave | raju gave | raju gave 300 | he paid | paid back" },
  { said: "रमेश यांचे 300", out: "दिले | मी दिले | त्यांना दिले | रमेशला दिले", in: "त्यांनी दिले | त्याने दिले | रमेशने दिले | रमेशने 300 दिले | परत आले" },
  { said: "જોષી 300", out: "આપ્યા | મેં આપ્યા | એમને આપ્યા | જોષીને આપ્યા", in: "એમણે આપ્યા | તેણે આપ્યા | જોષીએ આપ્યા | જોષીએ 300 આપ્યા | પાછા આવ્યા" },
  { said: "ગુપ્તાજી 300", out: "આપ્યા | મેં આપ્યા | ગુપ્તાજીને આપ્યા", in: "એમણે આપ્યા | ગુપ્તાજીએ આપ્યા" },
  { said: "Sharma ji 250, Gupta ji 300", out: "diye | maine diye | dono ko diye | udhaar", in: "unhone diye | dono ne diye | wapas aaye | jama" },
];
