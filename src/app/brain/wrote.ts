/* "Aaj kya kya likha gaya?", "Raju ne kya likha?": the book's own entries read back, with who wrote each one.
   Imports nothing from the parser, so it can be asked first. */
import type { Entry } from "../data/ledger.ts";
import { normalize, tokenize } from "./text.ts";

const W = (s: string) => new Set(s.split(/\s+/).map((w) => normalize(w)).filter(Boolean));

/** Already written, not "to be written": "likha", never "likho" or "likhna". */
const WROTE = W(
  `likha likhi likhe likhwaya likhvaya likhaya chadhaya chadhaye chadhai darj entry entries entri entriyan history itihaas written wrote entered recorded logged saved
   write enter log records changes
   लिखा लिखी लिखे लिखवाया चढ़ाया चढ़ाए दर्ज एंट्री एंट्रियाँ एंट्रीज इतिहास लिहिलं लिहिले लिहिली लिहिलंय लिहिल्या नोंद नोंदी नोंदवलं नोंदवले
   લખ્યું લખ્યા લખી લખાયું લખાયા લખાઈ નોંધ નોંધો નોંધ્યું એન્ટ્રી એન્ટ્રીઓ ઇતિહાસ`,
);
/** "Write" is only a question about the past after "did": "what did Raju write". */
const PRESENT = W("write enter");
const ASKS = W(
  `kya kitna kitni kitne dikhao dikha dikhaao batao bata what which show list see how many read tell
   क्या कितना कितनी कितने दिखाओ दिखा बताओ बता काय किती दाखव दाखवा सांग सांगा वाच શું કેટલી કેટલું કેટલા બતાવો બતાવ કહો કહે વાંચો`,
);
const NOUNS = W("entry entries entri entriyan history itihaas log records changes एंट्री एंट्रियाँ एंट्रीज इतिहास नोंदी એન્ટ્રી એન્ટ્રીઓ ઇતિહાસ");
const HELPERS = W(
  `helper helpers staff ladka ladke ladki chhotu chotu naukar worker boy assistant हेल्पर स्टाफ लड़का लड़के लड़की छोटू नौकर मुलगा मुलाने पोऱ्या मदतनीस मदतनीसाने मदतनीसानं हेल्परने पोऱ्याने હેલ્પર હેલ્પરે સ્ટાફ છોકરો છોકરાએ છોટુ નોકર મદદનીશ`,
);
const MINE = W("maine mene hamne humne tumne tune aapne galla i we you मैंने हमने तुमने आपने गल्ला मी आम्ही तू तुम्ही મેં અમે તમે ગલ્લા");
/** Everything else such a question is made of. */
const ROUND = W(
  `aaj kal parso today yesterday todays yesterdays whats now so far ab abhi tak till this morning subah shaam din day ka ki ke ko mein me main hai hain tha thi the gaya gayi gaye hua hui huye kya sab saari saara saare
   poora poori pura puri hisaab kitaab book books khata khate mere mera meri apna is it was were has have been did do does all every everything in to of on by from any new my our the a last recent and aur bhi to baje se
   आज कल परसों अब अभी तक सुबह शाम दिन का की के को में है हैं था थी थे गया गई गए हुआ हुई हुए सब सारा सारी सारे पूरा पूरी हिसाब किताब खाता खाते मेरे और भी तो
   आजच्या आजची आजचं कालच्या कालची आत्तापर्यंत आहे आहेत झालं झाली झाल्या सगळं सगळ्या वहीत वही मध्ये काल पर्यंत
   આજે આજની આજનું ગઈકાલે કાલે ગઈકાલની અત્યાર સુધી છે હતું ગયું થયું થઈ બધું બધી ચોપડામાં ચોપડે માં ની નું ના`,
);
/** The word that marks who did it: "Raju ne", "राजूने", "રાજુએ". */
const DID = W("ne ने");
const NAME_TAIL = /(ने|એ)$/u;

export type Written = {
  /** Only the helper's own entries. */
  helper?: boolean;
  /** "Maine kya likha": the one who asks. */
  mine?: boolean;
  /** The name that was said, as said. */
  name?: string;
};

/** Is this asking what has been put in the books? Any other word in it makes it another question. */
export function asksWritten(text: string): Written | undefined {
  const toks = tokenize(text).map((x) => normalize(x));
  if (!toks.length || toks.length > 12 || toks.some((x) => /\d/.test(x))) return undefined;
  const past = toks.some((x) => WROTE.has(x) && !PRESENT.has(x));
  const did = toks.includes("did") && toks.some((x) => PRESENT.has(x));
  if (!past && !did) return undefined;
  const noun = toks.some((x) => NOUNS.has(x));
  if (!noun && !toks.some((x) => ASKS.has(x))) return undefined;
  const out: Written = {};
  const raw = tokenize(text);
  for (const [i, x] of toks.entries()) {
    if (WROTE.has(x) || ASKS.has(x) || ROUND.has(x) || DID.has(x)) continue;
    if (HELPERS.has(x)) out.helper = true;
    else if (MINE.has(x)) {
      if (/^(maine|mene|i|मैंने|मी|મેં)$/.test(x)) out.mine = true;
    }
    else if (!out.name && (DID.has(toks[i + 1] ?? "") || NAME_TAIL.test(x) || toks[i - 1] === "did" || toks[i - 1] === "has" || toks[i - 1] === "by" || PRESENT.has(toks[i + 1] ?? "") || /^(wrote|entered|saved|written)$/.test(toks[i + 1] ?? ""))) out.name = raw[i];
    // "Raju bhai ne kya likha".
    else if (/^(ji|bhai|bhau|bhaiya|जी|भाई|भाऊ|ભાઈ|જી)$/.test(x)) continue;
    else return undefined;
  }
  return out;
}

/** Entries worth reading back: not the app's own, and not what was taken back. */
export function readable(entries: Entry[], helper: boolean): Entry[] {
  const gone = new Set(entries.flatMap((e) => (e.kind === "undo" ? [e.data.id] : [])));
  return entries.filter((e) => !gone.has(e.id) && !["decision", "undo", "phrase", "word", "checked"].includes(e.kind) && e.by !== "system" && !(helper && (e.kind === "sale" || e.kind === "delivery")));
}

/** A helper gives their name when joining: "Raju (Android phone)" is Raju. */
export const personOn = (device: string | undefined): string | undefined => /^(.{1,24}) \([^()]+\)$/.exec(device ?? "")?.[1];
