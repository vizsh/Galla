/* The arithmetic behind the four khate, small enough to run in the browser.
   Galla's real models fit on each shop's own history; these use the sample shop. */

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Deterministic random numbers, so the sample shop looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/* ───────── Regulars: BG/NBD ───────── */

export type BgNbd = { r: number; alpha: number; a: number; b: number };

/** Shop-level fit used by the sample shop. */
export const SHOP_FIT: BgNbd = { r: 1.8, alpha: 6, a: 0.6, b: 2 };

/**
 * Probability that a household is still a customer, given x repeat visits,
 * the last one tx days after its first visit, and T days of history.
 */
export function pAlive(x: number, tx: number, T: number, p: BgNbd = SHOP_FIT) {
  if (x <= 0) return 1;
  const ratio = (p.alpha + T) / (p.alpha + tx);
  return 1 / (1 + (p.a / (p.b + x - 1)) * Math.pow(ratio, p.r + x));
}

export type Rhythm = {
  x: number;
  tx: number;
  firstAgo: number;
  lastAgo: number;
  gaps: number[];
  usualGap: number;
};

/** Visits are given as "days ago", newest last or in any order. */
export function rhythm(visitsAgo: number[]): Rhythm {
  const v = [...visitsAgo].sort((a, b) => b - a);
  const firstAgo = v[0];
  const lastAgo = v[v.length - 1];
  const gaps = v.slice(1).map((d, i) => v[i] - d);
  return { x: v.length - 1, tx: firstAgo - lastAgo, firstAgo, lastAgo, gaps, usualGap: median(gaps) };
}

export type RegularsCall = "usual" | "remind" | "call";

export function regularsCall(p: number): RegularsCall {
  if (p >= 0.75) return "usual";
  if (p >= 0.4) return "remind";
  return "call";
}

/* ───────── Stock: Croston with the Syntetos-Boylan correction ───────── */

/**
 * Forecast units per day from a daily sales series. Days marked as stocked-out are
 * skipped: a zero on an empty shelf is not a day without demand.
 */
export function sbaRate(sales: number[], stockout: boolean[] = [], alpha = 0.15) {
  let z = 0;
  let p = 0;
  let q = 1;
  let started = false;
  for (let i = 0; i < sales.length; i++) {
    if (stockout[i]) continue;
    const d = sales[i];
    if (d > 0) {
      if (!started) {
        z = d;
        p = q;
        started = true;
      } else {
        z += alpha * (d - z);
        p += alpha * (q - p);
      }
      q = 1;
    } else {
      q += 1;
    }
  }
  if (!started) return 0;
  return (1 - alpha / 2) * (z / p);
}

export type StockPlan = {
  rate: number;
  /** Days the current shelf lasts. */
  cover: number;
  /** Packs needed to reach the visit after next, plus safety days. */
  need: number;
  suggested: number;
  /** Day (from today) the shelf first hits zero, if before the horizon. */
  runsOutDay: number | null;
  /** Stock level at the start of each day, for days 0..horizon. */
  path: number[];
  horizon: number;
};

/**
 * Plan an order for the next salesman visit. The order arrives on `toVisit` and must last
 * until the visit after (`cycle` days later) plus `safety` days.
 */
export function planStock(opts: {
  rate: number;
  onShelf: number;
  toVisit: number;
  cycle: number;
  packSize: number;
  safety?: number;
  order?: number;
}): StockPlan {
  const { rate, onShelf, toVisit, cycle, packSize } = opts;
  const safety = opts.safety ?? 2;
  const horizon = toVisit + cycle;
  const need = Math.max(0, rate * (horizon + safety) - onShelf);
  const suggested = Math.max(0, Math.ceil(need / packSize - 0.05));
  const order = opts.order ?? suggested;
  const path: number[] = [];
  let level = onShelf;
  let runsOutDay: number | null = null;
  for (let day = 0; day <= horizon; day++) {
    if (day === toVisit) level += order * packSize;
    path.push(level);
    if (level <= 0 && runsOutDay === null) runsOutDay = day;
    const next = level - rate;
    if (next <= 0 && level > 0 && runsOutDay === null) runsOutDay = day + level / rate;
    level = Math.max(0, next);
  }
  return { rate, cover: rate > 0 ? onShelf / rate : Infinity, need, suggested, runsOutDay, path, horizon };
}

/* ───────── Raksha: rules a person can read ───────── */

export type PaymentCheck = {
  amount: number;
  newPayer: boolean;
  hour: number;
  cashBack: boolean;
  /** Opening and closing hour, so an early dairy isn't "late at night". */
  hours?: [number, number];
};

export type RakshaReason = { id: string; text: string; hit: boolean; weight: number };

export type RakshaVerdict = {
  score: number;
  level: "normal" | "check" | "stop";
  ratio: number;
  percentile: number;
  reasons: RakshaReason[];
};

/** What is usual for a shop: its middle payment, and the share of payments smaller than this one. */
export type Usual = { usual: number; percentile: number };
export const usualFor = (amount: number, history: number[]): Usual => ({ usual: median(history), percentile: history.filter((h) => h < amount).length / history.length });

export function raksha(p: PaymentCheck, { usual, percentile }: Usual): RakshaVerdict {
  const ratio = p.amount / usual;
  // The trick is played by strangers: a big amount from someone who has paid before counts for less.
  const amountW = ratio >= 10 ? (p.newPayer ? 2 : 1.5) : ratio >= 4 ? (p.newPayer ? 1 : 0.5) : 0;
  const [open, close] = p.hours ?? [7, 22];
  const rush = p.hour >= 19 && p.hour < Math.min(22, close);
  const late = p.hour >= close || p.hour < open;
  const reasons: RakshaReason[] = [
    {
      id: "amount",
      text: `${Math.round(ratio * 10) / 10 >= 2 ? Math.round(ratio) + " times" : "Close to"} this shop's usual UPI payment (${inr(usual)})`,
      hit: amountW > 0,
      weight: amountW,
    },
    {
      id: "new",
      text: p.newPayer ? "This number has never paid the shop before" : "This number has paid the shop before",
      hit: p.newPayer,
      weight: p.newPayer ? (amountW > 0 ? 1 : 0.25) : 0,
    },
    {
      id: "cash",
      text: p.cashBack ? "They want cash back for a payment \u201csent by mistake\u201d" : "Nobody is asking for cash back",
      hit: p.cashBack,
      weight: p.cashBack ? 2 : 0,
    },
    {
      id: "hour",
      text: rush ? "Evening rush, when nobody has time to check" : late ? "Late at night, outside the shop's usual hours" : "A quiet hour, easy to check",
      hit: rush || late,
      weight: rush || late ? 0.5 : 0,
    },
  ];
  const score = reasons.reduce((s, r) => s + r.weight, 0);
  const level = score >= 4 ? "stop" : score >= 2.5 ? "check" : "normal";
  return { score, level, ratio, percentile, reasons };
}

/* ───────── Orders: reading a Hinglish WhatsApp order ───────── */

export type CatalogueItem = {
  id: string;
  name: string;
  /** "kg" items are priced per kilo; everything else per pack or piece. */
  unit: "kg" | "pack" | "piece";
  price: number;
  aliases: string[];
  /** A generic word ("sabun") that needs the household's usual brand. */
  category?: string;
};

export type OrderLine = {
  key: string;
  item: CatalogueItem;
  qty: number;
  qtyLabel: string;
  amount: number;
  note?: string;
  /** Token indexes in the message that produced this line. */
  tokens: number[];
  explicitQty: boolean;
};

export type OrderQuestion = { key: string; text: string; tokens: number[]; options?: CatalogueItem[]; category?: string };

export type Token = { text: string; norm: string; start: number; end: number };

export type ParsedOrder = { tokens: Token[]; lines: OrderLine[]; questions: OrderQuestion[]; total: number };

const NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  tin: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  sat: 7,
  aath: 8,
  ath: 8,
  nau: 9,
  das: 10,
  aadha: 0.5,
  adha: 0.5,
  half: 0.5,
  dedh: 1.5,
  dhai: 2.5,
  dhaai: 2.5,
};

const UNITS: Record<string, "kg" | "g" | "pack" | "dozen" | "piece" | "litre"> = {
  kg: "kg",
  kgs: "kg",
  kilo: "kg",
  kilos: "kg",
  kilogram: "kg",
  g: "g",
  gm: "g",
  gms: "g",
  gram: "g",
  grams: "g",
  packet: "pack",
  packets: "pack",
  pkt: "pack",
  pack: "pack",
  paket: "pack",
  dozen: "dozen",
  darjan: "dozen",
  darzan: "dozen",
  piece: "piece",
  pieces: "piece",
  pc: "piece",
  pcs: "piece",
  nag: "piece",
  litre: "litre",
  liter: "litre",
  ltr: "litre",
  l: "litre",
};

const FILLER = new Set([
  "bhaiya",
  "bhaiyya",
  "bhai",
  "bhejo",
  "bhej",
  "bhejna",
  "bhejiye",
  "dena",
  "dijiye",
  "de",
  "dedo",
  "chahiye",
  "please",
  "plz",
  "pls",
  "ji",
  "jaldi",
  "abhi",
  "ghar",
  "pe",
  "par",
  "ka",
  "ki",
  "ke",
  "se",
  "bhi",
  "to",
  "hai",
  "hain",
  "namaste",
  "sir",
  "uncle",
  "aunty",
  "send",
  "the",
  "a",
  "me",
  "mein",
  "humko",
  "mujhe",
  "kar",
  "karna",
  "wale",
  "waale",
  "packing",
]);

const SEPARATORS = new Set(["aur", "and", "phir", "or", "plus", "n"]);
const RECALL = new Set(["vo", "woh", "wo", "wahi", "vahi", "wala", "waala", "same", "hamesha"]);

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  const re = /[\p{L}\p{N}]+(?:[.'-][\p{L}\p{N}]+)*/gu;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    out.push({ text: m[0], norm: m[0].toLowerCase().replace(/-/g, ""), start: m.index, end: m.index + m[0].length });
  }
  return out;
}

function numberOf(norm: string): number | null {
  if (/^\d+(\.\d+)?$/.test(norm)) return parseFloat(norm);
  return NUMBER_WORDS[norm] ?? null;
}

/** Longest catalogue alias that starts at token i: returns the item and how many tokens it spans. */
function aliasAt(tokens: Token[], i: number, catalogue: CatalogueItem[]) {
  let best: { item: CatalogueItem; span: number } | null = null;
  for (const item of catalogue) {
    for (const alias of item.aliases) {
      const parts = alias.split(" ");
      if (parts.every((p, k) => tokens[i + k]?.norm === p) && (!best || parts.length > best.span)) {
        best = { item, span: parts.length };
      }
    }
  }
  return best;
}

function hasBreak(text: string, a: Token | undefined, b: Token | undefined) {
  if (!a || !b) return false;
  return /[,;\n+&]/.test(text.slice(a.end, b.start));
}

/**
 * Turn a message into a packing list. `usual` maps a category ("soap") to the item this
 * household usually buys; without it, a generic word becomes one question.
 */
export function readOrder(
  text: string,
  catalogue: CatalogueItem[],
  usual: Record<string, string> = {},
  answers: Record<string, string> = {},
): ParsedOrder {
  const tokens = tokenize(text);
  const lines: OrderLine[] = [];
  const questions: OrderQuestion[] = [];

  let qty: number | null = null;
  let unit: (typeof UNITS)[string] | null = null;
  let recall = false;
  let pending: number[] = [];
  let unknown: number[] = [];
  let lastLine: OrderLine | null = null;

  const flushUnknown = () => {
    const words = unknown.map((i) => tokens[i].text);
    if (words.length) {
      questions.push({
        key: `q${unknown[0]}`,
        text: `\u201c${words.join(" ")}\u201d: which item is this?`,
        tokens: [...unknown],
      });
    }
    unknown = [];
  };

  const reset = () => {
    qty = null;
    unit = null;
    recall = false;
    pending = [];
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (hasBreak(text, tokens[i - 1], t)) {
      flushUnknown();
      reset();
    }
    // "bhej do", "de do": the "do" is a verb here, not the number two.
    if (t.norm === "do" && ["bhej", "de", "kar"].includes(tokens[i - 1]?.norm ?? "")) continue;
    if (SEPARATORS.has(t.norm)) {
      flushUnknown();
      reset();
      continue;
    }
    const n = numberOf(t.norm);
    if (n !== null) {
      // A number right after an item with no quantity of its own belongs to that item ("maggi 2 packet").
      const isEnd = (j: number) =>
        j >= tokens.length || SEPARATORS.has(tokens[j].norm) || hasBreak(text, tokens[j - 1], tokens[j]);
      const u = UNITS[tokens[i + 1]?.norm ?? ""] ?? null;
      const postfix =
        lastLine &&
        !lastLine.explicitQty &&
        lastLine.tokens[lastLine.tokens.length - 1] === i - 1 &&
        (isEnd(i + 1) || (u !== null && isEnd(i + 2)));
      if (postfix && lastLine) {
        const updated = priceLine(lastLine.item, n, u, lastLine.note, [...lastLine.tokens, i, ...(u ? [i + 1] : [])], true);
        lines[lines.length - 1] = { ...updated, key: lastLine.key };
        lastLine = lines[lines.length - 1];
        if (u) i++;
        continue;
      }
      qty = n;
      pending.push(i);
      continue;
    }
    const u = UNITS[t.norm];
    if (u && (qty !== null || aliasAt(tokens, i + 1, catalogue))) {
      unit = u;
      pending.push(i);
      continue;
    }
    if (RECALL.has(t.norm)) {
      recall = true;
      pending.push(i);
      continue;
    }
    const hit = aliasAt(tokens, i, catalogue);
    if (hit) {
      const span = Array.from({ length: hit.span }, (_, k) => i + k);
      const used = [...pending, ...span];
      let item = hit.item;
      let note: string | undefined;
      if (item.category) {
        const chosen = answers[item.category] ?? usual[item.category];
        const resolved = chosen ? catalogue.find((c) => c.id === chosen) : undefined;
        if (resolved) {
          item = resolved;
          note = answers[item.category ?? ""] ? "you chose" : recall ? "his usual, from his last 3 orders" : "his usual brand";
        } else {
          questions.push({
            key: `c${i}`,
            text: `Which ${t.text}?`,
            tokens: used,
            category: item.category,
            options: catalogue.filter((c) => !c.category && c.aliases.some((a) => a === item.category)),
          });
          i += hit.span - 1;
          lastLine = null;
          flushUnknown();
          reset();
          continue;
        }
      }
      const line = priceLine(item, qty ?? 1, unit, note, used, qty !== null);
      line.key = `l${i}`;
      lines.push(line);
      lastLine = line;
      i += hit.span - 1;
      unknown = [];
      reset();
      continue;
    }
    if (FILLER.has(t.norm) || t.norm.length < 2) continue;
    unknown.push(i);
  }
  flushUnknown();

  const total = lines.reduce((s, l) => s + l.amount, 0);
  return { tokens, lines, questions, total };
}

function priceLine(
  item: CatalogueItem,
  rawQty: number,
  unit: (typeof UNITS)[string] | null,
  note: string | undefined,
  tokens: number[],
  explicitQty = false,
): OrderLine {
  let qty = rawQty;
  let qtyLabel: string;
  if (item.unit === "kg") {
    if (unit === "g") qty = rawQty / 1000;
    qtyLabel = qty < 1 ? `${Math.round(qty * 1000)} g` : `${fmtQty(qty)} kg`;
  } else {
    if (unit === "dozen") qty = rawQty * 12;
    qtyLabel = `${fmtQty(qty)} ×`;
  }
  return { key: "", item, qty, qtyLabel, amount: Math.round(qty * item.price), note, tokens, explicitQty };
}

const fmtQty = (q: number) => (Number.isInteger(q) ? String(q) : q.toFixed(1).replace(/\.0$/, ""));
