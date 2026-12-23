/* One sample day, told in six moments. Every "galla" line and row is the app's own answer to `you` at that hour,
   on the sample kirana (checked against the app; the shop and its numbers are made up). */

export type Moment = {
  /** Hour of the day, for the sky and the slider. */
  h: number;
  time: string;
  title: string;
  /** What is going round in the owner's head. */
  mind: string;
  talk: { you: string; pasted?: boolean; galla: string; rows?: { label: string; sub?: string; value?: string; warn?: boolean }[] }[];
};

export const MOMENTS: Moment[] = [
  {
    h: 7,
    time: "7:00 am",
    title: "Shutter up",
    mind: "Whom do I have to pay today?",
    talk: [
      {
        you: "Aaj kya karna hai?",
        galla: "Kal ki sale: ₹21,653. Aaj 3 kaam aapki raah dekh rahe hain.",
        rows: [
          { label: "APMC wholesaler", sub: "Bill 21 Dec ko dena tha", value: "₹26,230", warn: true },
          { label: "FMCG stockist", sub: "Bill kal dena hai", value: "₹9,350" },
          { label: "ITC stockist", sub: "Bill aaj dena hai", value: "₹5,882" },
        ],
      },
    ],
  },
  {
    h: 10.5,
    time: "10:30 am",
    title: "“I've paid, look”",
    mind: "It's a screenshot. Did the money really come?",
    talk: [
      {
        you: "Rs.2450.00 credited to a/c XX1234 … by UPI",
        pasted: true,
        galla: "Yeh ₹2,450 ka payment, saamaan dene se pehle bank app mein check kar lijiye.",
        rows: [
          { label: "Dukaan ke aam payment se 19 guna", warn: true },
          { label: "Is number se pehle kabhi payment nahi aaya", warn: true },
        ],
      },
    ],
  },
  {
    h: 13.25,
    time: "1:15 pm",
    title: "The salesman and a bill",
    mind: "I'll write it down later. Later never comes.",
    talk: [
      {
        you: "20 Maggi aur 10 Surf aaye, 1450 udhaar",
        galla: "3 baatein likhne ko taiyaar hain. Sab likh doon?",
        rows: [
          { label: "Maggi 70 g", sub: "Maal aaya", value: "+20 packet" },
          { label: "Surf Excel 1 kg", sub: "Maal aaya", value: "+10 packet" },
          { label: "HUL distributor", sub: "Dena hai", value: "₹1,450" },
        ],
      },
    ],
  },
  {
    h: 17,
    time: "5:00 pm",
    title: "A favour for a regular",
    mind: "Verma ji's paneer. Don't forget. Don't forget.",
    talk: [
      {
        you: "Verma ji ke liye kal 2 kilo paneer rakhna",
        galla: "Yaad rahega: Verma ji ke liye 10 packet Amul Paneer 200 g rakhna hai, kal.",
      },
    ],
  },
  {
    h: 19.5,
    time: "7:30 pm",
    title: "Everyone at once",
    mind: "How much back? And whose khata was that?",
    talk: [
      { you: "372 hua, 500 diye", galla: "₹128 wapas dijiye." },
      { you: "Sharma ji 240 udhaar", galla: "Sharma ji ke khate mein ₹240 udhaar likh doon?" },
    ],
  },
  {
    h: 22,
    time: "10:00 pm",
    title: "Shutter down",
    mind: "Who took what? What did I pay? What ran out?",
    talk: [
      {
        you: "Aaj galle mein 8400 hai, Sharma ji 250 udhaar, Maggi khatam, light bill 900 diya",
        galla: "4 baatein likhne ko taiyaar hain. Sab likh doon?",
        rows: [
          { label: "Cash", sub: "Aaj ka galla", value: "₹8,400" },
          { label: "Sharma ji", sub: "Udhaar", value: "₹250" },
          { label: "Maggi 70 g", sub: "Khatam" },
          { label: "Light bill", sub: "Kharcha", value: "₹900" },
        ],
      },
    ],
  },
];
