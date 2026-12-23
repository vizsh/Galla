/* Reading what a shop already has: bank SMS, bank statements and stock lists.
   Used by the app and by the sync server, so both read the same message the same way. */
import type { Draft } from "./ledger.ts";
import type { Customer, Item, Payment, ShopData, UnitId } from "./types.ts";

export type ReadPayment = { ts: string; amount: number; payer: string; vpa: string; ref?: string };

/* ───────── UPI messages ───────── */

const AMOUNT = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
const IN = /\b(credited|received|recd|deposited|credit alert|paid you|has sent|(?:paid|sent|transferred) to you(?:r)?|payment of .{1,24} from)\b/i;
const OUT = /\b(debited|spent|withdrawn|paid to|sent to|transferred to|debit alert|due|failed|declined)\b/i;
/** Money leaving, said outright. */
const LEFT = /\b(?:debited|spent|withdrawn|(?:paid|sent|transferred|trf) to(?! your?\b)|(?:paid|sent) (?:rs|inr)|debit alert)\b|\b(?:paid|sent)\s*₹/i;
/** Banks name both ends: "Acct XX12 debited for Rs 240; RAJESH STORE credited". The end named first is the shop's own account. */
function wentOut(b: string): boolean {
  const out = b.search(LEFT);
  const came = b.search(IN);
  return out >= 0 && (came < 0 || out < came);
}
/** Never a payment that has arrived: offers, requests, one-time codes, promises. */
const NOT_YET = /\b(will be|would be|if you|click|cashback offer|otp|one[- ]time password|requested|requests|collect request|pending)\b/i;
const VPA = /\b([a-z0-9][\w.\-]{1,60}@[a-z][a-z0-9]{1,24})\b/i;
const REF = /(?:upi(?:\s*ref(?:erence)?)?(?:\s*(?:no|number|id))?|ref(?:erence)?(?:\s*(?:no|number|id))?|refno|rrn|utr|txn(?:\s*id)?)[\s.:#/\-]*([0-9]{9,16})\b/i;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const pad = (n: number) => String(n).padStart(2, "0");
function readDate(t: string): string | undefined {
  // Amounts and reference numbers can look like dates.
  const plain = t.replace(new RegExp(AMOUNT, "gi"), " ").replace(/\d{9,}/g, " ");
  for (const m of plain.matchAll(/(?<!\d)(?:(\d{4})-(\d{2})-(\d{2})|(\d{1,2})(?:([-/.])(\d{1,2})\5|[-/. ]?([a-z]{3})[a-z]*[-/., ]{0,2})(\d{4}|\d{2}))(?!\d)/gi)) {
    const [d, mon, y] = m[1] ? [Number(m[3]), Number(m[2]), Number(m[1])] : [Number(m[4]), m[6] ? Number(m[6]) : MONTHS.indexOf(m[7].toLowerCase()) + 1, m[8].length === 2 ? 2000 + Number(m[8]) : Number(m[8])];
    if (mon >= 1 && mon <= 12 && d >= 1 && d <= 31 && y >= 2015 && y <= 2100) return `${y}-${pad(mon)}-${pad(d)}`;
  }
  return undefined;
}
function readTime(t: string): string | undefined {
  const m = /\b(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?\b/i.exec(t);
  if (!m) return undefined;
  let h = Number(m[1]);
  if (/pm/i.test(m[3] ?? "") && h < 12) h += 12;
  if (/am/i.test(m[3] ?? "") && h === 12) h = 0;
  return h < 24 && Number(m[2]) < 60 ? `${pad(h)}:${m[2]}` : undefined;
}
const tidyName = (n: string) =>
  n
    .replace(/\b(mr|mrs|ms|shri|smt|m\/s)\b\.?/gi, " ")
    .replace(/[^\p{L}\p{M}\s.&']/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .replace(/\p{L}[\p{L}\p{M}']*/gu, (x) => (x === x.toUpperCase() && x.length > 2 ? x[0] + x.slice(1).toLowerCase() : x));

const FROM = /\b(?:from|by)\s+(?!(?:a\/c|ac|acct|account|vpa|upi|rs|inr|your|the|on|in|at|using|neft|imps|cash|cheque)\b)(\p{L}[\p{L}\p{M} .&']{1,40}?)(?=\s*(?:\(|\b(?:on|via|upi|ref|refno|in|to|for|using|at|credited)\b|[.,;:/\-\d]|$))/giu;
/** Who paid: "from Salim Khan", or the name inside "UPI/P2A/6356…/PATEL STORES/". */
function payerIn(t: string): string {
  const slash = /\bupi\/(?:[a-z0-9]{2,3}\/)?\d{9,16}\/([^/]{2,40})/i.exec(t)?.[1];
  const names = [slash, ...[...t.replace(VPA, " ").matchAll(FROM)].map((m) => m[1])].map((x) => tidyName(x ?? ""));
  return names.find((n) => n.length > 1 && !/^(vpa|bank|upi|rs|inr)$/i.test(n)) ?? "";
}

/** One paste can hold several messages. */
const messagesIn = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .flatMap((b) => {
      const lines = b.split("\n").filter((l) => l.trim());
      // Several messages with no blank line between them.
      return lines.filter((l) => AMOUNT.test(l) && (IN.test(l) || OUT.test(l) || LEFT.test(l))).length > 1 ? lines : [b.replace(/\n/g, " ")];
    })
    .map((x) => x.trim())
    .filter(Boolean);

const PAYEE = /\b(?:to|at)\s+(?!(?:a\/c|ac|acct|account|vpa|upi|your?|the|on|block|report|know|avoid)\b)(\p{L}[\p{L}\p{M} .&']{1,40}?)(?=\s*(?:\(|\b(?:on|via|upi|ref|refno|from|for|using|at|credited|not)\b|[.,;:/\-\d]|$))/iu;
/** What the messages say went out: how much, and to whom when they tell. It is never written by itself. */
export function moneyOut(text: string): { amount: number; to: string }[] {
  const seen = new Map<string, { amount: number; to: string }>();
  for (const b of messagesIn(text)) {
    const said = b.replace(/\b(?:if|in case) (?:you|not|this)\b.*$/is, "");
    if (!wentOut(said) || NOT_YET.test(said) || /\b(?:failed|declined|reversed|refunded)\b/i.test(said)) continue;
    const amount = Number(AMOUNT.exec(said)?.[1]?.replace(/,/g, "") ?? /\b(?:debited|spent|withdrawn)\s+(?:by|for|of|with)?\s*([\d,]+(?:\.\d{1,2})?)\b/i.exec(said)?.[1]?.replace(/,/g, ""));
    if (!amount || amount > 1_00_00_000) continue;
    const vpa = VPA.exec(said)?.[1] ?? "";
    const name = PAYEE.exec(said.replace(VPA, " "))?.[1] ?? /[;.,]\s*(\p{L}[\p{L}\p{M} .&']{1,40}?)\s+credited\b/iu.exec(said)?.[1] ?? vpa.split("@")[0].replace(/[._-]+/g, " ");
    const to = /\d{3}/.test(name) ? "" : tidyName(name).replace(/^\p{Ll}/u, (c) => c.toUpperCase());
    seen.set(REF.exec(said)?.[1] ?? `${amount}|${to}|${readTime(said) ?? ""}`, { amount, to });
  }
  return [...seen.values()];
}

/** One or more messages, pasted together. Money going out, OTPs and requests are ignored. */
export function parseUpiSms(text: string, today: string, hour = 12): ReadPayment[] {
  const out: ReadPayment[] = [];
  for (const b of messagesIn(text)) {
    if (!IN.test(b) || NOT_YET.test(b) || wentOut(b) || (OUT.test(b) && !/\bcredited\b|\breceived\b/i.test(b))) continue;
    const amount = Number(AMOUNT.exec(b)?.[1]?.replace(/,/g, ""));
    if (!amount || amount > 1_00_00_000) continue;
    const vpa = VPA.exec(b)?.[1]?.toLowerCase() ?? "";
    const payer = payerIn(b);
    const day = readDate(b) ?? today;
    const time = readTime(b) ?? `${pad(Math.floor(hour))}:${pad(Math.floor((hour % 1) * 60 + 1e-6))}`;
    out.push({ ts: `${day > today ? today : day}T${time}`, amount, payer: payer || vpa.split("@")[0] || "UPI", vpa, ref: REF.exec(b)?.[1] ?? /\bupi\/(?:[a-z0-9]{2,3}\/)?(\d{9,16})\//i.exec(b)?.[1] });
  }
  return dedupe(out);
}

/** The same payment seen twice: by bank reference, else by amount, sender and minute. */
export const paymentKey = (p: Pick<Payment, "ref" | "amount" | "vpa" | "payer" | "ts">) => (p.ref ? `ref:${p.ref}` : `${p.amount}|${(p.vpa || p.payer).toLowerCase()}|${p.ts.slice(0, 16)}`);
const dedupe = (ps: ReadPayment[]) => [...new Map(ps.map((p) => [paymentKey(p), p])).values()];

const plain = (n: string) => n.toLowerCase().replace(/[^\p{L}\p{M} ]/gu, "").replace(/\s+/g, " ").trim();
/** Which customer paid: the UPI handle settles it, a full name is good evidence, a first name isn't. */
export function matchPayer(p: ReadPayment, customers: Customer[]): Customer | undefined {
  const byVpa = p.vpa && customers.find((c) => c.vpa && c.vpa.toLowerCase() === p.vpa);
  if (byVpa) return byVpa;
  const n = plain(p.payer);
  if (!n.includes(" ")) return undefined;
  const same = customers.filter((c) => plain(c.name) === n);
  return same.length === 1 ? same[0] : undefined;
}

/** Payments the books don't have yet. */
export function newPayments(ps: ReadPayment[], s: Pick<ShopData, "payments">): ReadPayment[] {
  const have = new Set(s.payments.map(paymentKey));
  return ps.filter((p) => !have.has(paymentKey(p)));
}

/** A payment that was read, as the ledger keeps it. */
export function toPayment(p: ReadPayment, s: Pick<ShopData, "payments" | "customers">): Extract<Draft, { kind: "payment" }> {
  const c = matchPayer(p, s.customers);
  const before = s.payments.some((x) => (p.vpa ? x.vpa === p.vpa : plain(x.payer) === plain(p.payer)));
  return { kind: "payment", day: p.ts.slice(0, 10), data: { ts: p.ts, amount: p.amount, payer: p.payer, vpa: p.vpa, ref: p.ref, customerId: c?.id, newPayer: !c && !before } };
}

/* ───────── tables: CSV and TSV ───────── */

export function readTable(text: string): string[][] {
  const t = text.replace(/^\ufeff/, "");
  const head = t.split(/\r?\n/).slice(0, 12).join("\n");
  const sep = [",", "\t", ";", "|"].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell.trim()) {
      quoted = true;
      cell = "";
    } else if (c === sep) {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
    if (rows.length > 20_000) break;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const COLS = {
  name: /^(item|items|item name|name|product|product name|particulars|description|stock item|item description|goods|वस्तु|वस्तू|नाम|नाव|વસ્તુ)$/i,
  price: /^(sale price|selling price|sales price|s\.?p\.?|mrp|rate|price|sell price|std\.? selling rate|दाम|किंमत|ભાવ)$/i,
  cost: /^(purchase price|cost|cost price|buying price|purchase rate|c\.?p\.?|landing cost|std\.? cost|खरीद)$/i,
  qty: /^(qty|quantity|stock|closing|closing stock|closing balance|current stock|stock quantity|current stock quantity|balance qty|opening stock|in stock|on hand|count|मात्रा|नग|स्टॉक|સ્ટૉક)$/i,
  unit: /^(unit|units|uom|base unit)$/i,
  date: /^(date|txn date|transaction date|value date|value dt|tran date|post date)$/i,
  text: /^(narration|description|particulars|remarks|transaction remarks|details|transaction details)$/i,
  credit: /^(credit|deposit|deposit amt\.?|deposits|cr|credit amount|deposit amount|amount credited|credit amt\.?|deposit amount \(inr ?\)|credit \(inr\))$/i,
};
const money = (x = "") => Number(x.replace(/[₹,\s]|rs\.?|inr/gi, "").replace(/(cr|dr)$/i, "")) || 0;

function columns(rows: string[][], want: (keyof typeof COLS)[]): { at: number; col: Partial<Record<keyof typeof COLS, number>> } | undefined {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const col: Partial<Record<keyof typeof COLS, number>> = {};
    for (const k of Object.keys(COLS) as (keyof typeof COLS)[]) {
      const j = rows[i].findIndex((c) => COLS[k].test(c.trim()));
      if (j >= 0) col[k] = j;
    }
    if (want.every((k) => col[k] !== undefined)) return { at: i, col };
  }
  return undefined;
}

const UNITS: [RegExp, UnitId][] = [
  [/^(kg|kgs|kilo|kilogram)/i, "kg"], [/^(l|ltr|litre|liter|lt)s?$/i, "l"], [/^(m|mtr|metre|meter)s?$/i, "m"], [/^(pkt|pack|packet)/i, "pack"], [/^(btl|bottle)/i, "bottle"],
  [/^(box|bx)/i, "box"], [/^(bag|bori)/i, "bag"], [/^(dz|doz|dozen)/i, "dozen"], [/^(strip)/i, "strip"], [/^(tube)/i, "tube"], [/^(ream)/i, "ream"], [/^(set)/i, "set"],
];

export type ReadItem = { name: string; price: number; cost: number; qty?: number; unit: UnitId };
export type ReadFile = { kind: "items"; items: ReadItem[] } | { kind: "payments"; payments: ReadPayment[] } | { kind: "none" };

/** A stock list or a bank statement, whichever its headings say it is. */
export function readFile(text: string, today: string): ReadFile {
  const rows = readTable(text);
  const bank = columns(rows, ["date", "text", "credit"]);
  if (bank) {
    const { date, text: say, credit } = bank.col;
    const payments: ReadPayment[] = [];
    for (const r of rows.slice(bank.at + 1)) {
      const amount = money(r[credit!]);
      const line = r[say!] ?? "";
      if (!amount || !/upi/i.test(line)) continue;
      const day = readDate(r[date!]);
      if (!day || day > today) continue;
      // "UPI/CR/6345…/SUNITA G/…" or "UPI-SUNITA GUPTA-sunita@okaxis-…"
      const all = line.split(/[/|-]/).map((x) => x.trim());
      const vpa = VPA.exec(all.find((x) => x.includes("@")) ?? "")?.[1]?.toLowerCase() ?? "";
      const parts = all.filter((x) => !x.includes("@")).filter((x) => x.length > 2 && !/\d/.test(x) && !/^(upi|cr|dr|credit|payment|from|to|p2m|p2a|collect|bank)$/i.test(x));
      payments.push({ ts: `${day}T${readTime(line) ?? "12:00"}`, amount, payer: tidyName(parts[0] ?? "") || vpa.split("@")[0] || "UPI", vpa, ref: /\b(\d{12})\b/.exec(line)?.[1] });
    }
    if (payments.length) return { kind: "payments", payments: dedupe(payments) };
  }
  const list = columns(rows, ["name", "price"]) ?? columns(rows, ["name", "qty"]);
  if (list) {
    const c = list.col;
    const items: ReadItem[] = [];
    for (const r of rows.slice(list.at + 1)) {
      const name = (r[c.name!] ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
      if (name.length < 2 || /^(total|grand total|sub total)$/i.test(name)) continue;
      const price = c.price === undefined ? 0 : money(r[c.price]);
      const cost = c.cost === undefined ? 0 : money(r[c.cost]);
      const q = c.qty === undefined ? undefined : /\d/.test(r[c.qty] ?? "") ? Math.max(0, parseFloat((r[c.qty] ?? "").replace(/,/g, ""))) : undefined;
      const u = (c.unit !== undefined ? r[c.unit] : (r[c.qty ?? -1] ?? "").replace(/[\d.,\s]/g, "")) ?? "";
      items.push({ name, price, cost, qty: q, unit: UNITS.find(([re]) => re.test(u.trim()))?.[1] ?? "pc" });
    }
    if (items.length) return { kind: "items", items };
  }
  return { kind: "none" };
}

const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

const SAME_UNIT: [RegExp, string][] = [
  [/^(g|gm|gms|gram|grams)$/, "g"], [/^(kg|kgs|kilo|kilogram|kilograms)$/, "kg"], [/^(l|lt|ltr|ltrs|litre|litres|liter|liters)$/, "l"], [/^(ml|mls)$/, "ml"],
  [/^(pc|pcs|piece|pieces|nos)$/, "pc"], [/^(pg|pgs|page|pages)$/, "page"], [/^(rs|inr|₹)$/, ""],
];
/** "MAGGI 70 GM" and "Maggi 70 g" are the same goods. "Maggi 140 g" is not. */
export function nameKey(n: string): string {
  return n
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, "$1")
    .replace(/(\d)(?=\p{L})/gu, "$1 ")
    .replace(/(\p{L}\.?)(?=\d)/gu, "$1 ")
    .split(/[^\p{L}\p{M}\p{N}₹.]+|₹/u)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .map((w) => SAME_UNIT.find(([re]) => re.test(w))?.[1] ?? w)
    .filter(Boolean)
    .join(" ");
}
const noNumbers = (key: string) => key.split(" ").filter((w) => !/^\d/.test(w) && !/^(g|kg|l|ml|pc|page)$/.test(w)).join(" ");

/** The goods a listed name stands for. A name without a size counts only when there is one such thing: "Parle-G" is "Parle-G ₹10". */
export function sameItem(name: string, known: Item[]): Item | undefined {
  const key = nameKey(name);
  const exact = known.find((k) => nameKey(k.name) === key);
  if (exact || /\d/.test(name)) return exact;
  const close = new Map(known.filter((k) => noNumbers(nameKey(k.name)) === key).map((k) => [k.id, k]));
  return close.size === 1 ? [...close.values()][0] : undefined;
}

/** What kind of thing a new name is, by the words this kind of shop uses: "Medimix Soap 75 g" sits with the soaps. */
export function kindOf(name: string, pack: { items: Item[]; groups: Record<string, string[]> }): { group?: string; cat?: string; supplier?: string } {
  const said = ` ${name.toLowerCase().replace(/[^\p{L}\p{M}]+/gu, " ").trim()} `;
  let best: { g: string; n: number } | undefined;
  for (const [g, words] of Object.entries(pack.groups))
    for (const w of words) if (w.length > (best?.n ?? 2) && (said.includes(` ${w.toLowerCase()} `) || said.includes(` ${w.toLowerCase()}s `))) best = { g, n: w.length };
  const like = best ? pack.items.filter((i) => i.group === best.g && !i.service) : [];
  if (!like.length) return {};
  const from = new Set(like.map((i) => i.supplier));
  return { group: best!.g, cat: like[0].cat, supplier: from.size === 1 ? like[0].supplier : undefined };
}

/** A listed item as this shop keeps it: known goods keep their supplier and other names. */
export function toItem(r: ReadItem, known: Item[], pack?: Parameters<typeof kindOf>[1]): Item {
  const same = sameItem(r.name, known);
  if (same) return { ...same, price: r.price || same.price, cost: r.cost || same.cost, costKnown: !!r.cost || same.costKnown };
  const kind = pack ? kindOf(r.name, pack) : {};
  return {
    id: `own-${slug(r.name)}`,
    name: r.name,
    aliases: [],
    unit: r.unit,
    group: kind.group,
    cat: kind.cat ?? "misc",
    price: r.price,
    cost: r.cost || Math.round(r.price * 0.85 * 100) / 100,
    costKnown: !!r.cost || undefined,
    supplier: kind.supplier ?? "",
    caseSize: 1,
    rate: 0.5,
    custom: true,
  };
}
