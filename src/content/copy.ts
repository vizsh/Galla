import type { Trade } from "@/components/art/Front";

/* Page copy. Every shop, person, message and amount in the samples is made up. */

export const NAV = [
  { href: "#day", label: "A day at the counter" },
  { href: "#breath", label: "Say it once" },
  { href: "#wont", label: "What it won't do" },
  { href: "#shop", label: "Your shop" },
  { href: "#jury", label: "For the jury" },
];

/** Nine trades: the line under the shop's name, and a first question that the sample shop answers. */
export const SHOPS: { id: Trade; name: string; sign: string; ask: string }[] = [
  { id: "kirana", name: "Kirana", sign: "Grains, masala and daily needs", ask: "Kal kya mangana hai?" },
  { id: "stationery", name: "Stationery", sign: "Books, stationery and photocopies", ask: "A4 paper kitna bacha hai?" },
  { id: "medical", name: "Medical", sign: "Medicines and first aid", ask: "Kiski expiry paas hai?" },
  { id: "hardware", name: "Hardware", sign: "Hardware and paints", ask: "Fevicol khatam ho raha hai kya?" },
  { id: "mobile", name: "Mobile", sign: "Mobiles, recharge and repairs", ask: "Screen guard kitne bache hain?" },
  { id: "bakery", name: "Bakery", sign: "Bakery and cakes", ask: "Kal ke liye kya banana hai?" },
  { id: "dairy", name: "Dairy", sign: "Milk, curd and paneer", ask: "Kal kitna doodh mangana hai?" },
  { id: "fruitveg", name: "Fruit and vegetables", sign: "Fresh fruit and vegetables", ask: "Tamatar ka bhav kya hai?" },
  { id: "general", name: "General store", sign: "Gifts, toys and household", ask: "Balti kitni bachi hai?" },
];

export const MARKET: { value?: number; suffix?: string; figure?: string; what: string; source: string }[] = [
  { value: 200000, what: "kirana shops closed in the year to October 2024, as claimed by the distributors' federation", source: "AICPDF, Outlook Business" },
  { value: 1850000, what: "shops at risk of closing by 2031, by a retailers' body's projection", source: "Business Today, December 2026" },
  { value: 82, suffix: "%", what: "of quick-commerce users surveyed had moved at least a quarter of their kirana shopping there", source: "Datum Intelligence, October 2024" },
  { value: 49, suffix: "%", what: "of the shops in a survey of 200 owners keep 500 to 1,000 different items", source: "Flourish Ventures, 2022" },
  { figure: "Freezes", what: "of merchants' UPI accounts, over payments they had received", source: "Indore traders, The Statesman, 2024; Andhra Pradesh High Court, 2026" },
];

/** `now`: working in the app today. The rest is planned for the pilot. */
export const AI_METHODS: { job: string; method: string; check: string; by: "model" | "code"; now: boolean }[] = [
  {
    job: "Understanding a question",
    method: "Grammar rules for five languages and a small model we trained. A language model on your own computer helps when it is unsure",
    check: "First try on sentences it had never seen: 87% of 113 on the first features, 82% of 107 on the newer ones. We wrote them ourselves; real owners come next",
    by: "model",
    now: true,
  },
  {
    job: "Reading orders and bank SMS",
    method: "Pasted text is matched with the shop's own items, prices and payments, by rules",
    check: "Unsure lines become one question. The same SMS is never counted twice",
    by: "code",
    now: true,
  },
  {
    job: "Regulars",
    method: "BG/NBD: is this household still active, given how often it came and how long it has been quiet?",
    check: "In the pilot, a random 20% of flagged households is left alone, to measure real win-backs",
    by: "code",
    now: true,
  },
  {
    job: "Stock",
    method: "Croston / SBA for items bought in lumps and gaps",
    check: "In the pilot, it must beat “order the same as last time”",
    by: "code",
    now: true,
  },
  {
    job: "Raksha",
    method: "Rules a person can read, scored against the shop's own payments",
    check: "Every alert states its reasons",
    by: "code",
    now: true,
  },
  {
    job: "Photos of bills and khata pages",
    method: "A vision-language model turns the photo into rows",
    check: "Code checks quantity × rate, bill totals and GSTIN check digits",
    by: "model",
    now: false,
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
