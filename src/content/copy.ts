import type { SourceId } from "@/lib/sources";

/* Every shop, person, number and message below is sample data. */

export const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#morning", label: "One morning" },
  { href: "#khate", label: "Four khate" },
  { href: "#limits", label: "Limits" },
  { href: "#investors", label: "For investors" },
];

export type Row = { time: string; source: SourceId; entry: string; amount: string };

export const YESTERDAY: Row[] = [
  { time: "07:42", source: "upi", entry: "RAHUL S paid", amount: "240" },
  { time: "11:05", source: "bill", entry: "HUL distributor, 14 items", amount: "4,820" },
  { time: "17:40", source: "wa", entry: "Mehta ji: 2 Maggi, 1 kg atta, sabun", amount: "137" },
  { time: "19:32", source: "upi", entry: "Unknown number, first payment", amount: "4,800" },
  { time: "21:15", source: "khata", entry: "Gupta ji, udhaar", amount: "340" },
];

export type DecisionId = "regulars" | "stock" | "raksha";

export type Decision = { id: DecisionId; title: string; detail: string; feeds: SourceId[]; tilt: number };

export const DECISIONS: Decision[] = [
  {
    id: "regulars",
    title: "Remind Sharma ji?",
    detail: "No visit in 13 days. He usually comes every 4.",
    feeds: ["upi", "wa", "khata"],
    tilt: -1.4,
  },
  {
    id: "stock",
    title: "Make it 3 cartons of Maggi?",
    detail: "Last week it ran out 2 days before the HUL visit.",
    feeds: ["bill", "wa"],
    tilt: 0.9,
  },
  {
    id: "raksha",
    title: "Don't hand back cash",
    detail: "₹4,800 came from a number that never paid before.",
    feeds: ["upi"],
    tilt: -0.7,
  },
];

export type Msg =
  | { kind: "day"; label: string }
  | {
      kind: "text";
      from: "galla" | "shop";
      time: string;
      head?: string;
      text?: string;
      quote?: string;
      lines?: [string, string][];
      total?: [string, string];
      note?: string;
      buttons?: string[];
      decision?: DecisionId;
    }
  | { kind: "voice"; from: "galla" | "shop"; length: string; time: string }
  | { kind: "bill"; from: "shop"; caption: string; time: string };

export const BRIEFING: Msg[] = [
  { kind: "day", label: "Aaj" },
  {
    kind: "text",
    from: "galla",
    head: "Suprabhat, Ramesh ji!",
    text: "Kal ka hisaab:",
    lines: [
      ["UPI", "₹18,420"],
      ["Cash", "₹9,600"],
      ["Udhaar", "₹1,240"],
    ],
    time: "8:00",
  },
  { kind: "voice", from: "galla", length: "0:42", time: "8:00" },
  {
    kind: "text",
    from: "galla",
    decision: "regulars",
    head: "1/3 · Sharma ji (B-3)",
    text: "13 din se nahi aaye. Aam taur pe har 4 din aate hain. Yaad dilaayein?",
    buttons: ["Haan, bhejo", "Baad mein"],
    time: "8:00",
  },
  {
    kind: "text",
    from: "galla",
    decision: "stock",
    head: "2/3 · Maggi",
    text: "Pichhle hafte HUL visit se 2 din pehle khatam hui. Is Thursday 3 carton?",
    buttons: ["Order mein daalo", "Nahi"],
    time: "8:00",
  },
  {
    kind: "text",
    from: "galla",
    decision: "raksha",
    head: "3/3 · Savdhaan",
    text: "Kal 7:32 PM ₹4,800 naye number se aaya, aam se 30 guna. Koi cash wapas maange to mat dena.",
    buttons: ["Dekh liya", "Proof bhejta hoon"],
    time: "8:00",
  },
];

export type Beat = { when: string; day: "kal" | "aaj"; title: string; body: string; work: string; screen: Msg[] };

export const MORNING: Beat[] = [
  {
    when: "11:05",
    day: "kal",
    title: "A photo of the bill is the stock entry",
    body: "The helper sends the HUL bill to Galla. It reads all 14 lines, checks every total, and asks only about the line it isn't sure of.",
    work: "One photo",
    screen: [
      { kind: "day", label: "Kal" },
      { kind: "bill", from: "shop", caption: "HUL ka bill", time: "11:05" },
      { kind: "text", from: "galla", text: "14 items padh liye. Total ₹4,820, bill se match.", time: "11:05" },
      {
        kind: "text",
        from: "galla",
        head: "Ek sawaal",
        text: "\"LFBY TOT 125\" matlab Lifebuoy Total 125g?",
        buttons: ["Haan", "Nahi"],
        time: "11:05",
      },
    ],
  },
  {
    when: "17:40",
    day: "kal",
    title: "Orders arrive the way customers already send them",
    body: "Mehta ji writes \u201cvo wala sabun\u201d. Galla knows which soap from his last three orders and turns the message into a packing list.",
    work: "None",
    screen: [
      { kind: "day", label: "Kal" },
      {
        kind: "text",
        from: "galla",
        head: "Naya order · Mehta ji",
        text: "\"Bhaiya 2 Maggi, 1 kilo aata aur vo wala sabun bhej do\"",
        time: "17:40",
      },
      {
        kind: "text",
        from: "galla",
        head: "Packing list",
        lines: [
          ["2 × Maggi 70g", "₹30"],
          ["1 × Aashirvaad atta 1 kg", "₹62"],
          ["1 × Lifebuoy 125g", "₹45"],
        ],
        total: ["Total", "₹137"],
        note: "Sabun: Lifebuoy, pichhle 3 order se.",
        buttons: ["Mehta ji ko bhejo", "Badlo"],
        time: "17:40",
      },
    ],
  },
  {
    when: "21:30",
    day: "kal",
    title: "Closing takes thirty seconds",
    body: "At closing, Ramesh ji holds the mic and says what's in the galla, what ran out and what people asked for. Galla writes it into the day and reads it back.",
    work: "30 seconds of voice",
    screen: [
      { kind: "day", label: "Kal" },
      { kind: "voice", from: "shop", length: "0:31", time: "21:30" },
      {
        kind: "text",
        from: "galla",
        head: "Likh liya",
        lines: [
          ["Galle mein cash", "₹9,600"],
          ["Khatam", "Amul Taaza"],
          ["Maang", "Kissan jam, 2 log"],
        ],
        note: "Kal subah 8 baje hisaab bhejunga.",
        time: "21:30",
      },
    ],
  },
  {
    when: "08:00",
    day: "aaj",
    title: "Three decisions, ranked by rupees at stake",
    body: "Yesterday's totals, then the three things worth doing today. A voice version plays for when hands are busy.",
    work: "None",
    screen: BRIEFING,
  },
  {
    when: "08:02",
    day: "aaj",
    title: "One tap, and Galla drafts the message",
    body: "Ramesh ji taps Haan, bhejo. Galla writes the reminder in Sharma ji's language and shows it first. Nothing reaches a customer without the owner's tap.",
    work: "One tap",
    screen: [
      { kind: "day", label: "Aaj" },
      { kind: "text", from: "shop", quote: "1/3 · Sharma ji (B-3)", text: "Haan, bhejo", time: "8:02" },
      {
        kind: "text",
        from: "galla",
        head: "Sharma ji ko ye bhejun?",
        text: "\"Namaste Sharma ji! Ramesh Kirana se. Aapka atta aur tuvar dal aa gaya hai. Ghar bhijwa dein?\"",
        buttons: ["Bhejo", "Badlo"],
        time: "8:02",
      },
      { kind: "text", from: "shop", quote: "Sharma ji ko ye bhejun?", text: "Bhejo", time: "8:02" },
      { kind: "text", from: "galla", text: "Bhej diya. Jawab aate hi bataunga.", time: "8:02" },
    ],
  },
];

export const SOURCE_TABLE: { source: SourceId | "voice"; name: string; reads: string; work: string | null }[] = [
  {
    source: "upi",
    name: "UPI alerts",
    reads: "Who paid, how much and when, from the payment notifications on the shop phone.",
    work: null,
  },
  {
    source: "bill",
    name: "Supplier bills",
    reads: "Items, quantities, rates, batch and expiry.",
    work: "One photo per bill, from anyone in the shop",
  },
  {
    source: "wa",
    name: "WhatsApp orders",
    reads: "Who ordered what, in their own words or voice notes.",
    work: null,
  },
  {
    source: "khata",
    name: "Khata",
    reads: "Udhaar entries, from a photo of the page or a spoken line.",
    work: "A photo a day, or a few words",
  },
  {
    source: "voice",
    name: "Closing note",
    reads: "Cash in the galla, what ran out, what people asked for.",
    work: "30 seconds of voice at closing",
  },
];

export const MARKET: { value: number; suffix?: string; what: string; source: string }[] = [
  {
    value: 200000,
    what: "kirana shops that closed in FY25, as claimed by the distributors' federation",
    source: "AICPDF",
  },
  {
    value: 82,
    suffix: "%",
    what: "of surveyed buyers moved at least a quarter of their spend to quick commerce",
    source: "Datum Intelligence",
  },
  {
    value: 37,
    suffix: "%",
    what: "cash's share of the dominant transaction mix for small businesses",
    source: "PayNearby MSME Digital Index 2026",
  },
];

export const AI_METHODS: { job: string; method: string; check: string }[] = [
  {
    job: "Reading bills, khata pages and orders",
    method: "A vision-language model turns the photo or message into structured fields",
    check: "Code checks quantity × rate, bill totals and GSTIN check digits; unsure lines become one question",
  },
  {
    job: "Voice notes",
    method: "Speech-to-text for Hindi, Marathi and Hinglish",
    check: "Galla reads the entry back before saving it",
  },
  {
    job: "Regulars",
    method: "BG/NBD with Gamma-Gamma: is this household still active, and what is it worth?",
    check: "A random 20% of flagged households is held out to measure win-backs",
  },
  {
    job: "Stock",
    method: "Croston / SBA for items bought in lumps and gaps",
    check: "Must beat \u201corder the same as last time\u201d",
  },
  {
    job: "Raksha",
    method: "Rules a person can read, then Isolation Forest once history builds",
    check: "Every alert states its reasons",
  },
];

export const ROADMAP = [
  "A consented credit passbook for lenders",
  "Delivery rounds",
  "Supplier rate comparison",
  "ONDC listing",
  "Swapping near-expiry stock between nearby shops",
  "A distributor dashboard",
];
