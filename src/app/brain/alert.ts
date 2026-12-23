/* Money on the phone, pasted into the talk or worried about aloud. A bank message is read, checked and written;
   the tricks played on shops (a request dressed up as a payment, "enter your PIN to receive", a screenshot
   instead of money) are named for what they are. */
import { moneyOut, newPayments, parseUpiSms, toPayment } from "../data/imports.ts";
import { isFull, type FullLang, type LangCode, type Payment, type ShopData } from "../data/types.ts";
import type { Answer } from "./answer.ts";
import * as F from "./format.ts";
import type { Key } from "./format.ts";
import type { Context } from "./nlu.ts";
import { customer, Reply, who, type Options } from "./reply.ts";
import { payCard } from "./respond.ts";
import * as K from "./skills.ts";
import { tokenize } from "./text.ts";

/** Marks only a bank or a UPI app leaves. "₹500 received from Gupta ji" is the owner speaking. */
const BANK = /\ba\/?c\b|\bacct\b|\baccount\b.{0,40}\b(?:credited|debited)\b|\bvpa\b|\b(?:utr|rrn|refno|ref(?:erence)?\.?\s*(?:no|number|id))\b|\bupi\b.{0,24}\d{9,}|[x*]{2,}\s?\d{3,4}\b|\b[\w.-]{2,60}@[a-z]{2,}\b|\bavl\.?\s?bal/i;
const MOVED = /\b(?:credited|debited|received|recd|deposited|withdrawn|spent|sent|paid|transferred)\b/i;
const IN = /\b(?:credited|received|recd|deposited|paid you)\b/i;

const ASKS = /\b(?:collect|payment|money|upi|pay)\s+request|\brequest\s+(?:aaya|aayi|aya|ayi|aala|aali|aavi)\b|\b(?:has|is)\s+(?:requested|requesting)\b|\brequests?\s+(?:rs|inr|₹|money|payment)|(?:पेमेंट|पैसे|यूपीआई|पैशांची|પેમેન્ટ|પૈસાની?)\s*(?:की |ची |ની )?(?:रिक्वेस्ट|विनंती|રિક્વેસ્ટ)|(?:रिक्वेस्ट|રિક્વેસ્ટ)\s*(?:आई|आया|आली|આવી)/iu;
const CODE = /\botp\b|\bone[- ]time (?:password|code|pin)\b|\bverification code\b|ओटीपी|ઓટીપી/iu;
const PIN = /(?:\bupi\s*pin\b|\b(?:m)?pin\b|पिन|પિન)/iu;
const TO_ENTER = /\b(?:enter|type|put|daal\w*|dal\w*|maang\w*|mang\w*|puch\w*|pooch\w*|bata\w*|asking|asks|taak\w*|tak[au]\w*|nakh\w*|naakh\w*)\b|डाल|माँग|मांग|पूछ|बता|टाक|विचार|નાખ|માગ|માંગ|પૂછ/iu;
const SCAN = /\bqr\b|\bscan\b|स्कैन|स्कॅन|क्यूआर|સ્કૅન|સ્કેન|ક્યૂઆર/iu;
const TO_GET = /\breceiv\w*|\brefund\b|\bcashback\b|\bto get\b|\bmil(?:e?ga|enge|egi|tay|til|she)\b|\baa(?:ye|e)?(?:ga|enge|egi)\b|\bmalse\b|\baavse\b|मिलेग|मिलेंग|आएग|आएँग|आएंग|आयेग|मिळतील|मिळेल|येतील|येईल|रिफंड|મળશે|આવશે|રિફંડ/iu;
const MONEY = /\b(?:pais[aeo]|paishe|payment|paise|rupa?y\w*|money|amount|rs|upi|bank)\b|₹|पैस|पेमेंट|रुपय|બૅંક|પૈસા|પેમેન્ટ|રૂપિયા/iu;
const MISTAKE = /\bgalti\s+se\b|\bgalati\s+se\b|\bby mistake\b|\bmistakenly\b|\bwrong(?:ly)? (?:sent|number|transfer|person)\b|\bchuk(?:un|ine)\b|\bbhul\s?thi\b|ग़लती से|गलती से|चुकून|ભૂલથી|ભૂલ થી/iu;
const BACK = /\bwapas\b|\bwaapas\b|\breturn\b|\brefund\b|\bback\b|\bparat\b|\bpaachh?a\b|वापस|परत|પાછ/iu;
/** "Galti se 500 likh diya, hatao": the owner's own slip, which is an undo. */
const OWN_SLIP = /\blikh\w*|\bentry\b|\bhata\w*|\bdelete\b|\bundo\b|\bwrote\b|\bentered\b|लिख|हटा|काढ|લખ|કાઢ/iu;
const SHOT = /\bscreen\s?shot\b|स्क्रीनशॉट|स्क्रीन शॉट|સ્ક્રીનશૉટ|સ્ક્રીનશોટ/iu;
const CLAIMS = /(?:\b(?:payment|paise|paisa|money|upi)\b|पेमेंट|पैसे|पैसा|પેમેન્ટ|પૈસા).{0,40}(?:\b(?:ho gay[aei]|ho gya|kar diy[ae]|bhej diy[ae]|bhej chuka|done|sent|kela|kele|karyu|karyo)\b|हो गया|हो गई|कर दिया|भेज दिया|भेज दिए|झालं|केलं|पाठवल|થઈ ગયું|કરી દીધું|મોકલ્યા).{0,30}(?:\b(?:bol|keh|kah|says?|saying|claims?|dikha|mhan|kahe)\w*|बोल|कह|दिखा|म्हण|दाखव|કહે|બતાવ)/iu;

/** Is this the bank's own message? */
export function isAlert(text: string): boolean {
  return BANK.test(text) && MOVED.test(text) && /\d/.test(text);
}

function warning(text: string): Key | undefined {
  if (CODE.test(text)) return "safe_otp";
  if (ASKS.test(text)) return "safe_request";
  if (PIN.test(text) && TO_ENTER.test(text) && MONEY.test(text)) return "safe_pin";
  if (PIN.test(text) && /\bupi\s*pin\b/i.test(text)) return "safe_pin";
  if (SCAN.test(text) && TO_GET.test(text)) return "safe_pin";
  if (MISTAKE.test(text) && BACK.test(text) && !OWN_SLIP.test(text) && (MONEY.test(text) || /\d{2,}/.test(text))) return "safe_wrong";
  if (SHOT.test(text)) return "safe_shot";
  // With an amount it can be looked up; without one, the rule is all there is.
  if (CLAIMS.test(text) && !/\d{2,}/.test(text)) return "safe_shot";
  return undefined;
}

export function alert(text: string, s: ShopData, ctx: Context, opt: Options, asked: LangCode): Answer | undefined {
  const bank = isAlert(text);
  // A bank writes in English whatever the owner speaks.
  const lang: LangCode = opt.fixed ?? (bank ? (ctx.lang ?? "en") : asked);
  const L: FullLang = isFull(lang) ? lang : "en";
  const R = new Reply({ lang, L, s, intent: "pay.check", confidence: 1 });
  const tr = R.tr.bind(R);

  const read = bank ? parseUpiSms(text, s.today, s.hour) : [];
  // What went out is told, never written by itself: it could be a purchase, a loan paid back, or the house.
  const out = bank ? moneyOut(text) : [];
  const left = opt.role === "helper" ? 0 : out.reduce((a, x) => a + x.amount, 0);
  if (left) R.facts.out = left;
  const writeIt = left > 0 && out.length === 1 && spentAs(out[0], s, L);
  if (!read.length) {
    const k = warning(text) ?? (bank && !left && (out.length || !IN.test(text)) ? "sms_out" : undefined);
    if (!k && left) return R.say("sms_left", { amount: F.rupees(left) }).ask(writeIt, tr("f_payments")).build();
    return k && R.say(k).ask(opt.role === "helper" ? undefined : tr("f_payments")).build();
  }
  if (opt.role === "helper") return R.say("owner_only").build();

  const fresh = newPayments(read, s);
  if (!fresh.length) {
    const p = read[0];
    R.facts.amount = p.amount;
    R.say("sms_have", (l) => ({ amount: F.rupees(p.amount), when: F.moment(l, s, p.ts) }));
    if (left) R.say("sms_left_too", { amount: F.rupees(left) });
    return R.ask(writeIt, tr("f_check_amount", { amount: F.rupees(p.amount) }), tr("f_payments")).build();
  }
  const drafts = fresh.map((p) => toPayment(p, s));
  const checks = drafts.map((d, i) => K.checkPayment(s, { ...d.data, id: `new-${i}` } as Payment));
  const odd = checks.filter((c) => c.verdict.level !== "normal");
  const total = fresh.reduce((a, p) => a + p.amount, 0);
  R.pending = { intent: "pay.check", drafts, yes: "", no: "", auto: true };
  Object.assign(R.facts, { total, count: fresh.length });

  if (fresh.length === 1) {
    const c = checks[0];
    const p = c.payment;
    R.facts.amount = p.amount;
    const known = p.customerId ? customer(s, p.customerId) : undefined;
    if (odd.length) R.say(`pay_${c.verdict.level}` as Key, (l) => ({ amount: F.rupees(p.amount), when: F.moment(l, s, p.ts) }));
    else R.say("sms_in", (l) => ({ name: known ? who(l, known) : p.vpa.startsWith(`${p.payer}@`) ? p.vpa : p.payer, amount: F.rupees(p.amount), when: F.moment(l, s, p.ts) }));
    if (left) R.say("sms_left_too", { amount: F.rupees(left) });
    R.card(payCard(s, L, c));
    return R.ask(writeIt, odd.length > 0 && tr("f_check_amount", { amount: F.rupees(p.amount) }), tr("f_payments"), tr("f_sales_today")).build();
  }
  R.say("sms_many", { n: fresh.length, total: F.rupees(total) });
  if (odd.length) R.say("pay_list_flag", { flagged: odd.length });
  if (left) R.say("sms_left_too", { amount: F.rupees(left) });
  R.card({
    kind: "rows",
    title: tr("l_payments"),
    rows: [...odd, ...checks.filter((c) => !odd.includes(c))].slice(0, 8).map((c) => {
      const known = c.payment.customerId ? customer(s, c.payment.customerId) : undefined;
      const level = c.verdict.level;
      return { label: known ? who(L, known) : c.payment.newPayer && c.payment.vpa ? c.payment.vpa : c.payment.payer, sub: F.moment(L, s, c.payment.ts), value: F.rupees(c.payment.amount), tone: level === "normal" ? undefined : level === "stop" ? ("bad" as const) : ("warn" as const), ask: level === "normal" ? undefined : tr("f_check_amount", { amount: F.rupees(c.payment.amount) }) };
    }),
    more: fresh.length > 8 ? tr("l_more", { n: fresh.length - 8 }) : undefined,
  });
  return R.ask(writeIt, odd.length > 0 && tr("f_check"), tr("f_payments"), tr("f_sales_today")).build();
}

/** Money that went out, as one tap would say it: to a supplier the shop has, or as an expense. */
function spentAs(x: { amount: number; to: string }, s: ShopData, L: FullLang): string {
  const amount = F.rupees(x.amount);
  const paid = tokenize(x.to).filter((w) => w.length > 2);
  const sup = s.suppliers.find((y) => tokenize(y.name).some((w) => w.length > 2 && !TRADE.test(w) && paid.includes(w)));
  if (sup) return F.t(L, "f_paid_to", { amount, supplier: F.supplierName(L, sup) });
  return x.to ? F.t(L, "f_spent_on", { amount, what: x.to }) : F.t(L, "f_spent", { amount });
}
/** Words any wholesaler's name may have. */
const TRADE = /^(agency|agencies|distributor|distributors|wholesale|wholesaler|wholesalers|traders|trader|trading|company|store|stores|mart|enterprise|enterprises|supplier|suppliers|sales|salesman|dealer|market|mandi|and|the)$/;
