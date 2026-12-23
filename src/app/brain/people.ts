/** What shops really call their customers: "Flat 302", "B-204 Sharma ji", "Pinky ki mummy", "auto wala Ramesh", "second floor
    aunty", "Riya class 10". Such a name is found before anything else is read and folded into one made-up word of the same
    length. The number in it is then never money, the trade in it never an expense, and the rest of the brain meets a plain name. */
import { HONORIFICS } from "./lexicon.ts";
import { normalize, phon } from "./text.ts";

const W = (s: string) => new Set(s.split(" ").map((w) => normalize(w)));

/* A number may stand right after these… */
const PLACE = W(
  "flat room wing block blok quarter qtr kholi chawl plot bungalow tower building bldg sector gali galli lane फ्लैट फ्लेट फ्लॅट रूम कमरा विंग ब्लॉक क्वार्टर खोली चाल प्लॉट टावर टॉवर बिल्डिंग सेक्टर गली गल्ली ફ્લેટ રૂમ ખોલી વિંગ બ્લોક પ્લોટ ટાવર બિલ્ડીંગ બિલ્ડિંગ ગલી",
);
/* …and after these only with "number" between: "ghar 500 le gaya" is money. */
const HOUSE = W("house ghar makaan makan shop dukaan dukan office kamra table gate door site घर मकान दुकान ऑफिस साइट ઘર મકાન દુકાન ઓફિસ");
const NO_ = W("no number nambar numbar num nr नंबर नम्बर नं નંબર નં");
const WALA = /^(w|v)(ala|ale|ali|aala|aale|aali|allah)$|^(वाला|वाले|वाली|वाल्या|વાળા|વાળો|વાળી)$/;
const FLOOR = W("floor flr manzil manjil mala male maala maale मंजिल माला माले मजला मजल्यावर મજલા મજલો માળ માળે માળા");
const CLASS = W("class standard std kaksha कक्षा क्लास इयत्ता ધોરણ કક્ષા ક્લાસ");
const ORDINAL: Record<string, string> = Object.fromEntries(
  (
    [
      ["g", "ground"],
      ["1", "first pehla pehle pehli pahla pahle pahli पहला पहले पहली पहिला पहिल्या પહેલો પહેલા પહેલી પહેલે"],
      ["2", "second doosra doosre doosri dusra dusre dusri दूसरा दूसरे दूसरी दुसरा दुसऱ्या બીજો બીજા બીજી બીજે"],
      ["3", "third teesra teesre teesri tisra tisre tisri तीसरा तीसरे तीसरी तिसरा तिसऱ्या ત્રીજો ત્રીજા ત્રીજી ત્રીજે"],
      ["4", "fourth chautha chauthe chauthi चौथा चौथे चौथी चौथ्या ચોથો ચોથા ચોથી ચોથે"],
      ["5", "fifth paanchva paanchve paanchvi panchva पांचवा पांचवे पांचवी पाचवा पाचव्या પાંચમો પાંચમા પાંચમી પાંચમે"],
      ["t", "top"],
    ] as const
  ).flatMap(([n, ws]) => ws.split(" ").map((w) => [normalize(w), n])),
);
const TH = /^(st|nd|rd|th)$/;

/* Family. Which of them it is matters: "Pinky ke papa" may keep a khata of their own. */
const KIN: Record<string, string> = Object.fromEntries(
  (
    [
      ["mother", "mummy mumy mammi mommy mom mum mumma maa mother aai aayi मम्मी मम्मि मां आई મમ્મી મા"],
      ["father", "papa pappa dad daddy father pitaji abbu पापा पप्पा पिताजी बाबा वडील પપ્પા પિતાજી"],
      ["brother", "brother भाऊ"],
      ["sister", "sister bahen behen बहन बहीण બહેન"],
      ["wife", "wife biwi patni bahu biwi पत्नी बीवी बहू बायको પત્ની વહુ"],
      ["husband", "husband pati पति नवरा પતિ"],
      ["son", "son beta bete ladka बेटा बेटे मुलगा દીકરો દીકરા"],
      ["daughter", "daughter beti ladki बेटी मुलगी દીકરી"],
      ["granny", "dadi nani granny grandma दादी नानी आजी દાદી નાની"],
      ["grandpa", "dada nana grandpa दादा नाना आजोबा દાદા નાના"],
      ["uncle", "chacha mama uncle चाचा मामा काका કાકા મામા"],
      ["aunt", "chachi mami mausi bua bhabhi aunty चाची मामी मौसी बुआ भाभी काकू मावशी आत्या वहिनी કાકી મામી માસી ફોઈ ભાભી"],
    ] as const
  ).flatMap(([n, ws]) => ws.split(" ").map((w) => [normalize(w), n])),
);
const FEMALE = new Set(["mother", "sister", "wife", "daughter", "granny", "aunt"]);
const OF = /^(ki|ke|ka|kee|की|के|का|ची|चे|चा|च्या|ની|ના|નો|નું)$/;

/** Work that people are known by: "auto wala Ramesh", "sabzi wale bhaiya". */
const TRADES = new Set(
  "auto rickshaw riksha rikshaw doodh dudh milk sabzi sabji bhaji chai tea paper press istri dhobi kabadi kabaddi gas cable wifi internet tempo truck taxi cab paan pan fruit phal machhi machli fish chicken mutton anda egg biryani panipuri vadapav samosa juice kulfi flower phool mali gardener watchman security guard plumber electrician carpenter painter tailor darzi barber nai mochi cobbler driver delivery courier school bus van maid bai safai kachra mandir temple masjid church hotel dhaba tiffin mess bank gym bakery cycle garage mobile jutta sweeper light bijli paani pani dudhwala"
    .split(" ")
    .map(phon),
);
/** Common first names and surnames, by sound, so that all the scripts share them. */
const GIVEN = new Set(
  "ramesh suresh mahesh ganesh dinesh rakesh mukesh naresh rajesh kamlesh umesh yogesh nilesh jignesh hitesh ritesh raju rajan ravi ravindra rohit rohan rahul raj ram shyam mohan sohan sonu monu golu chintu pintu bablu babloo guddu munna kallu lallu vijay ajay sanjay jay amit sumit ankit rohini lalit anil sunil vinod pramod manoj arun varun tarun kiran deepak dipak ashok santosh prakash vikas vikram arjun karan nitin sachin vishal vivek abhishek akash aakash aman imran salman irfan farhan salim javed aslam akram asif arif wasim iqbal rashid abdul ali khan sheikh ansari qureshi pinky pinki rinku rinki tinku sunita anita kavita savita geeta gita seeta sita meena mina reena rina seema sima neha pooja puja priya riya ria kajal komal jyoti asha usha lata rekha sushma sangeeta manisha nisha shanti laxmi lakshmi parvati radha meera mira fatima ayesha shabana kabir aryan aarav krishna shiva gopal govind hari balu balaji bala sandeep pradeep kuldeep harpreet gurpreet manpreet jaspreet sharma verma varma gupta patel shah mehta desai joshi kulkarni deshpande patil pawar jadhav shinde more kadam gaikwad chavan yadav singh kumar mishra tiwari dubey pandey shukla tripathi chauhan rathod solanki parmar thakur naik nair nayar menon iyer ayyar reddy rao pillai das ghosh roy sen bose banerjee mukherjee chatterjee agarwal agrawal jain bansal goyal mittal khanna kapoor malhotra arora chopra bhatia sethi gill sandhu dsouza fernandes pereira pinto john joseph thomas mathew george raja rani chawla kamla sheela sheila shila nirmala urmila sharmila leela manjula birla vaghela bhola mane dave anjali rupali sonali pallavi swati archana vandana sarita babita mamta renu shweta sneha tanvi shruti aarti bharti jaya maya chhaya vidya sandhya kusum pushpa hema nita bhavna kalpana sapna shobha vimla kanta chanda champa gauri durga saraswati gaurav saurabh harsh harshad jayesh paresh bhavesh alpesh mitesh ketan chetan kunal jatin nikhil akhil ajit sujit ranjit baldev ramdas tukaram eknath vitthal pandurang shankar ganpat mangesh satish girish jagdish harish manish ashish avinash subhash shailesh mayur mayank tushar omkar siddharth aditya ayush piyush yash kartik murugan laxman balram kanhaiya madhav keshav uday sanket ashwin pravin naveen kishor rajkumar rajendra surendra narendra mahendra jitendra dharmendra virendra devendra hemant vasant jayant anant sudhir sushil sudhakar dilip pawan pavan anwar shahid zahid sajid nasir yusuf yunus ibrahim ismail mustafa hussain hasan usman umar rehman pathan mirza siddiqui khatri soni modi parekh trivedi bhatt pandya vyas thakkar gandhi doshi kothari mehra kohli dhawan saxena sinha srivastava chaturvedi rawat rana rajput chaudhary biswas mondal sarkar dutta hegde shetty gowda naidu venkatesh srinivas nagaraj manjunath rathore bhosale salunkhe kamble jagtap deshmukh nikam sawant gawde"
    .split(" ")
    .map(phon),
);
/** Of those, the ones that end in a long "a": the "गुप्त" of "गुप्तांना" is Gupta, the "राव" of "रावांना" is Rao. */
const LONG_A = new Set(
  "gupta sharma verma varma mehta mishra shukla khanna malhotra arora chopra bhatia chawla birla vaghela pandya sinha saxena rana dutta mirza sunita anita kavita savita geeta gita seeta sita meena mina reena rina seema sima neha pooja puja priya riya ria asha usha lata rekha sushma sangeeta manisha nisha radha meera mira fatima ayesha shabana krishna shiva bala munna raja kamla sheela sheila shila nirmala urmila sharmila leela manjula sarita babita mamta shweta sneha jaya maya chhaya vidya sandhya pushpa hema nita bhavna kalpana sapna shobha vimla kanta chanda champa ganga jamuna durga archana vandana bhola"
    .split(" ")
    .map(phon),
);
/** A common name, in any script. */
export const givenName = (word: string) => GIVEN.has(phon(word)) || LONG_A.has(phon(word));

/** Marathi and Gujarati join "to" and "by" to the name: "सुरेशला" is to Suresh and "सुरेशने" by Suresh; "સુરેશને" is to and
    "સુરેશે" by. What is left is the name as the khata writes it, and `name + end` is always the word itself. */
export type Towards = "to" | "by" | "from";
export function unjoin(word: string): { name: string; end: string; mark: Towards } | undefined {
  const gu = /[\u0a80-\u0aff]$/.test(word);
  // "गोपालला" and "દેસાઈએ" sound like Gopal and Desai themselves.
  if ((!gu && !/[\u0900-\u097f]$/.test(word)) || (givenName(word) && !/(लला|એ)$/.test(word))) return undefined;
  const cut = (name: string, mark: Towards) => {
    const short = name.length < 3 && !(name.length === 2 && givenName(name));
    return short ? undefined : { name, end: word.slice(name.length), mark };
  };
  if (gu) {
    if (/(બે|બહે)ને$/.test(word)) return cut(word.slice(0, -1), "by");
    const to = /^(.+)ને$/.exec(word);
    // "ઇમરાને", "ખાને": Imran and Khan gave. The "ન" is their own.
    if (to) return givenName(`${to[1]}ન`) && !givenName(to[1]) ? cut(`${to[1]}ન`, "by") : cut(to[1], "to");
    const by = /^(.+)(એ|ે)$/.exec(word);
    return by ? cut(by[1], "by") : undefined;
  }
  const m = /^(.+?)(यांना|यांनी|यांच्याकडून|ांच्याकडून|ांकडून|ंकडून|ांना|ांनी|ंना|ंनी|कडून|ला|ने)$/.exec(word);
  if (!m) return undefined;
  const mark = m[2].endsWith("कडून") ? "from" : /^(ने|.*नी)$/.test(m[2]) ? "by" : "to";
  if (/^ां/.test(m[2])) return cut(LONG_A.has(phon(`${m[1]}ा`)) || KIN[`${m[1]}ा`] || HONORIFICS.has(`${m[1]}ा`) ? `${m[1]}ा` : m[1], mark);
  // "रामाला" is to Ram, "पूजाला" to Pooja.
  const bent = /^(.+)ा$/.exec(m[1]);
  return cut(bent && GIVEN.has(phon(m[1])) && !LONG_A.has(phon(m[1])) ? bent[1] : m[1], mark);
}

/** "Maine Ramesh ko 340 diye": the first word says who gave. */
export const ME = /^(main|mai|maine|mene|mainne|humne|hamne|hum|ham|i|we|मैं|मैंने|मैने|हम|हमने|मी|आम्ही|મેં|મે|અમે|mi|amhi|ame)$/;
export const TO_ME = /^(mujhe|mujhko|mereko|humko|hamko|मुझे|मुझको|हमको|हमें|मला|आम्हाला|મને|અમને|mala|mane)$/;
const ALL_OF_THEM = /^(dono|donon|sab|sabhi|sabne|sabko|saare|both|दोनों|दोनो|सब|सबने|सबको|सभी|दोघे|दोघां(ना|नी)|सगळे|सगळ्यां(ना|नी)|બંને|બન્ને|બંને(ને|એ)|બધા|બધા(ને|એ)|banne|badha)$/;
/** "આજે" is today, and sounds just like Ajay. */
export const TIME_OF_DAY = /^(aaj|aj|aaje|today|abhi|now|subah|savere|sham|shaam|dopahar|raat|आज|आजच|अभी|आत्ता|सुबह|शाम|दोपहर|रात|सकाळी|दुपारी|संध्याकाळी|रात्री|આજે|આજ|હમણાં|હમણા|અત્યારે|સવારે|બપોરે|સાંજે|રાત્રે)$/;
export const nobodysName = (t: string) => ME.test(t) || TO_ME.test(t) || ALL_OF_THEM.test(t) || TIME_OF_DAY.test(t);
/** Names that are a number or a measure far more often. */
const NOT_ALONE = W("das dus more दस दास मोरे દસ દાસ મોરે");
const OWED = /(^|\s)(udhaar|udhar|udhari|credit|khata|khate|khaate|उधार|उधारी|खाता|खाते|खात्यात|खात्यावर|ઉધાર|ખાતે|ખાતામાં|owe|owes|owed)(\s|$)/;
/** Said of a customer, never of money spent. */
export const ON_CREDIT = /^(udhaar|udhar|udhari|credit|उधार|उधारी|ઉધાર|ઉધારી)$/;
/** The same with an ending on it ("उधारीवर"), or the khata itself. */
export const IN_KHATA = /^(udh?aa?ri?|credit|उधार(ी|ीवर|ीने|ीत|ीमध्ये)?|ઉધાર(ી|માં|ે)?|khaa?t[ae]|खात[ाे]|खात्यात|खात्यावर|ખાત[ેા]|ખાતામાં)$/;
const RENT = /(^|\s)(rent|kiraya|kiraaya|bhada|bhaada|deposit|emi|किराया|भाडे|भाडं|भाडा|ભાડું|ભાડુ)(\s|$)/;
const SUM = /^(hisaab|hisab|udhaar|udhar|khata|khate|baaki|baki|bakaya|kitna|kitne|total|balance|paisa|paise|account|हिसाब|उधार|खाता|बाकी|बकाया|कितना|कितने|हिशोब|किती|હિસાબ|ઉધાર|ખાતું|બાકી|કેટલું|કેટલા)$/;
/** After a name: to, by, from. */
const TOWARDS = /^(ko|ne|se|ला|को|ने|से|नी|कडून|यांना|यांनी|ને|એ|પાસેથી)$/;
const VERB = /^(paid|pays|owes|owe|gave|gives|took|takes|bought|returned|has|had|will)$/;
const PRICE = /^(rs|rupaye|rupay|rupees|rupee|rupaiya|रुपये|रुपए|रुपया|રૂપિયા)$/;
const LETTERS: Record<string, string> = { "ए": "a", "बी": "b", "सी": "c", "डी": "d", "एफ": "f", "એ": "a", "બી": "b", "સી": "c", "ડી": "d", "એફ": "f" };

type Piece = { w: string; k: string; raw: string; at: number; end: number; /** What the ending says, when it was joined to the word. */ mark?: string; /** Taken into the folded word, so that nothing moves. */ by?: Towards };
const ENDINGS = ["ंना", "ना", "ला", "ंनी", "नी", "ने", "कडून", "च्या", "ची", "चे", "चा", "ને", "એ", "નો", "ની", "ના", "નું"];
const MARK: Record<string, string> = { "ंना": "ला", "ना": "ला", "ंनी": "ने", "नी": "ने" };
const about = (w: string) => !!KIN[w] || HONORIFICS.has(w) || WALA.test(w) || FLOOR.has(w);

/** `goods` tells the shop's own words: "शिमला मिर्च" is no message to Seema. */
function pieces(text: string, goods?: (w: string) => boolean): Piece[] {
  const out: Piece[] = [];
  const put = (raw: string, at: number, mark?: string, by?: Piece["by"]) => {
    const w = normalize(raw);
    if (w || by) out.push({ w, k: phon(w), raw, at, end: at + raw.length, mark, by });
  };
  for (const m of text.matchAll(/\p{N}+(?:[.,:]\p{N}+)*|[\p{L}\p{M}]+/gu)) {
    let raw = m[0];
    let tail: [string, number, string, Piece["by"]?] | undefined;
    if (/^\p{N}/u.test(raw)) {
      put(raw, m.index);
      continue;
    }
    const indic = /[\u0900-\u0aff]/.test(raw);
    if (indic) {
      // "आईला", "વાળાને", "काकूंना": the ending is a word of its own.
      const e = about(normalize(raw)) ? undefined : ENDINGS.find((x) => raw.endsWith(x) && about(normalize(raw.slice(0, -x.length))));
      const cut = e || goods?.(normalize(raw)) ? undefined : unjoin(raw);
      if (e) {
        raw = raw.slice(0, -e.length);
        tail = [e, m.index + raw.length, MARK[e] ?? e];
      } else if (cut && givenName(cut.name)) {
        // "गणेशने", "ખાને"
        raw = cut.name;
        tail = [cut.end, m.index + raw.length, /[\u0a80-\u0aff]/.test(raw) ? (cut.mark === "to" ? "ને" : "એ") : { to: "ला", by: "ने", from: "कडून" }[cut.mark], cut.mark];
      }
    }
    // "रिक्षावाळा", "autowala"; "पिंकीची आई" is met as it stands.
    const man = /^(.{3,}?)(वाला|वाले|वाली|वाल्या|વાળા|વાળો|વાળી|wala|wale|wali|vala|vale|vali)$/i.exec(raw);
    if (man) {
      put(man[1], m.index);
      put(man[2], m.index + man[1].length);
    } else put(raw, m.index);
    if (tail) put(...tail);
  }
  return out;
}

/** The parts of such a name that tell one person from the next. */
type Shape = { code?: string; floor?: string; grade?: string; names: string[]; kin?: string; trade?: string };
export type Person = { id: string; shapes: Shape[]; full: string[][] };

const same = (a?: string, b?: string) => a !== undefined && b !== undefined && a === b;
const digits = (c: string) => c.replace(/\D/g, "");
const codeFits = (a: string, b: string) => digits(a) === digits(b) && (a === b || a === digits(a) || b === digits(b));

/** Does what was said name this customer? 2: yes, 1: it may, 0: no. */
function fits(said: Shape, c: Shape): 0 | 1 | 2 {
  if (said.code && c.code && !codeFits(said.code, c.code)) return 0;
  if (said.floor && c.floor && !same(said.floor, c.floor)) return 0;
  if (said.grade && c.grade && !same(said.grade, c.grade)) return 0;
  const shared = said.names.filter((n) => c.names.includes(n)).length;
  if (said.names.length && c.names.length && !shared) return 0;
  const part = (a?: string, b?: string) => (a === undefined ? 0 : a === b ? 2 : 1);
  const codes = said.code ? (c.code ? 2 : 1) : 0;
  const rest = [codes, part(said.floor, c.floor), part(said.grade, c.grade), part(said.kin, c.kin), part(said.trade, c.trade)].filter(Boolean);
  // "Auto wale" alone is any of them.
  if (said.trade && !said.names.length && !said.code) return c.trade === said.trade && !c.names.length ? 2 : 0;
  if (said.kin && c.kin && said.kin !== c.kin) return shared ? 1 : 0;
  if (said.names.length && !c.names.length && !(said.code && c.code)) return 0;
  if (!said.names.length && !said.code && !rest.includes(2)) return 0;
  if (!shared && !rest.includes(2)) return 0;
  return rest.every((x) => x === 2) ? 2 : 1;
}

export type Look = {
  /** A word that means nothing else to the brain. */
  plain: (w: string) => boolean;
  /** A word that names something in this shop. */
  goods: (w: string) => boolean;
  /** A word of a listed supplier's name. */
  supplier: (w: string) => boolean;
  /** The same by sound, so in any script. */
  sells: (k: string) => boolean;
  /** Somebody who works here: an advance is not udhaar. */
  helper: (w: string) => boolean;
};

type Found = { s: number; e: number; shape: Shape };

function find(text: string, ps: Piece[], look: Look, people: Person[]): Found[] {
  const out: Found[] = [];
  const said = ` ${ps.map((p) => p.w).join(" ")} `;
  const owed = OWED.test(said);
  const rent = RENT.test(said) && !owed;
  const numbers = ps.filter((p) => /^\d/.test(p.w));
  const w = (i: number) => ps[i]?.w ?? "";
  /** Nothing but spaces, a hyphen, a slash or a bracket between two words. */
  const near = (i: number) => i > 0 && i < ps.length && !/[,;।\n:₹]|\.\s/.test(text.slice(ps[i - 1].end, ps[i].at));
  const num = (i: number) => /^\d{1,4}$/.test(w(i)) && !/₹\s*$/.test(text.slice(0, ps[i].at)) && !PRICE.test(w(i + 1)) && !/^(rs|₹)$/.test(w(i - 1));
  const person = (k: string) => people.some((c) => c.shapes.some((x) => x.names.includes(k)));
  const given = (i: number) => GIVEN.has(ps[i]?.k ?? "") || person(ps[i]?.k ?? "");
  const nameWord = (i: number) => {
    const p = ps[i];
    if (!p || p.mark || nobodysName(p.w) || p.w.length < 2 || /\d/.test(p.w) || HONORIFICS.has(p.w) || PLACE.has(p.w) || FLOOR.has(p.w) || CLASS.has(p.w) || NO_.has(p.w) || WALA.test(p.w) || OF.test(p.w) || TOWARDS.test(p.w) || VERB.test(p.w) || ORDINAL[p.w]) return false;
    return given(i) || (look.plain(p.w) && !look.goods(p.w) && !KIN[p.w]);
  };
  const codes = (n: string) => people.some((c) => c.shapes.some((x) => x.code && codeFits(x.code, n)));
  const marked = (i: number) => !!ps[i]?.mark || TOWARDS.test(w(i)) || VERB.test(w(i)) || (OF.test(w(i)) && (SUM.test(w(i + 1)) || SUM.test(w(i + 2))));

  /** A house, a floor or a class that starts here. */
  const placeAt = (i: number): { e: number; part: Partial<Shape>; alone: boolean } | undefined => {
    const own = PLACE.has(w(i));
    if (own || HOUSE.has(w(i))) {
      let j = i + 1;
      const no = NO_.has(w(j));
      if (no) j++;
      let letter = "";
      if (/^[a-z]$/.test(w(j)) && num(j + 1)) letter = w(j++);
      if ((own || no) && num(j) && near(j)) {
        // "Room 5000 diya", "flat 500 udhaar": a lone round figure is money.
        const money = !no && !letter && numbers.length === 1 && Number(w(j)) % 50 === 0 && !marked(j + 1) && !WALA.test(w(j + 1)) && !codes(w(j));
        if (!money && !rent) {
          let e = j + 1;
          if (/^[a-z]$/.test(w(e)) && ps[e].at === ps[j].end) letter = w(e++);
          return { e, part: { code: letter + w(j) }, alone: true };
        }
      }
    }
    // "A wing 302"
    if (/^[a-z]$/.test(w(i)) && PLACE.has(w(i + 1)) && num(i + 2) && !rent) return { e: i + 3, part: { code: w(i) + w(i + 2) }, alone: true };
    // "B-204"
    const letter = /^[a-hk]$/.test(w(i)) ? w(i) : LETTERS[ps[i]?.raw ?? ""];
    if (letter && num(i + 1) && /^\d{2,4}$/.test(w(i + 1))) {
      const gap = text.slice(ps[i].end, ps[i + 1].at);
      const tight = /^[-/]?$/.test(gap);
      const full = letter + w(i + 1);
      const next = WALA.test(w(i + 2)) || HONORIFICS.has(w(i + 3)) || marked(i + 2);
      if ((tight || (gap === " " && ps[i].raw !== "a" && marked(i + 2))) && !look.goods(full) && (next || codes(full) || (owed && !look.goods(w(i + 2)))) && (w(i + 1).length > 2 || next)) return { e: i + 2, part: { code: full }, alone: true };
    }
    // "302 wale ko", and "302 ne" once somebody there is known.
    if (num(i) && !(i > 0 && (NO_.has(w(i - 1)) || PLACE.has(w(i - 1))))) {
      const n = w(i);
      let j = i + 1;
      if (NO_.has(w(j))) j++;
      if (n.length >= 3 && WALA.test(w(j)) && (ps[j + 1]?.mark || TOWARDS.test(w(j + 1)) || HONORIFICS.has(w(j + 1)) || given(j + 1) || (owed && numbers.length > 1)) && (Number(n) % 50 !== 0 || owed || codes(n))) return { e: j, part: { code: n }, alone: true };
      if (codes(n) && marked(i + 1)) return { e: i + 1, part: { code: n }, alone: true };
    }
    const th = /^\d{1,2}$/.test(w(i)) && TH.test(w(i + 1)) ? w(i) : ORDINAL[w(i)];
    const after = th === undefined ? i : /^\d/.test(w(i)) ? i + 2 : i + 1;
    if (th !== undefined && FLOOR.has(w(after))) return { e: after + 1, part: { floor: th }, alone: false };
    if (th !== undefined && CLASS.has(w(after))) return { e: after + 1, part: { grade: th }, alone: false };
    if (CLASS.has(w(i)) && num(i + 1) && Number(w(i + 1)) <= 12) return { e: i + 2, part: { grade: w(i + 1) }, alone: false };
    return undefined;
  };

  for (let i = 0; i < ps.length; i++) {
    const floor = out.length ? out[out.length - 1].e : 0;
    const q = placeAt(i);
    if (q) {
      let s = i;
      let e = q.e;
      const names: string[] = [];
      /* "Sharma ji 2nd floor", "Riya (Class 10)" */
      let b = i - 1;
      let polite = false;
      if (b >= floor && near(b + 1) && HONORIFICS.has(w(b))) {
        polite = true;
        b--;
      }
      for (let n = 0; n < 2 && b >= floor && near(b + 1) && nameWord(b); n++, b--) names.unshift(ps[b].k);
      if (names.length || polite) s = b + 1;
      /* "B-204 Sharma ji", "2nd floor wali aunty", "302 wale Ramesh" */
      let tied = names.length > 0 || polite;
      if (!ps[e]?.mark) {
        const man = WALA.test(w(e)) && near(e);
        let x = man ? e + 1 : e;
        const from = x;
        if (!names.length) while (x < ps.length && x - from < 2 && near(x) && nameWord(x) && (man || given(x) || HONORIFICS.has(w(x + 1)) || (nameWord(x + 1) && HONORIFICS.has(w(x + 2))))) names.push(ps[x++].k);
        while (x < ps.length && near(x) && HONORIFICS.has(w(x)) && !polite) x++;
        if (man || x > from) {
          e = x;
          tied = true;
        }
      }
      if (q.part.grade ? names.length > 0 : q.alone || tied || TOWARDS.test(w(e)) || ps[e]?.mark) {
        out.push({ s, e, shape: { ...q.part, names } });
        i = e - 1;
        continue;
      }
    }

    /* "Pinky ki mummy", "Pinky's mom", "पिंकीची आई" */
    if (nameWord(i) || (ps[i] && /(ची|चे|चा|च्या|ની|ના|નો)$/.test(w(i)) && KIN[w(i + 1)])) {
      const joined = /^(.{2,}?)(ची|चे|चा|च्या|ની|ના|નો)$/.exec(w(i));
      const two = !joined && nameWord(i + 1) && (OF.test(w(i + 2)) || w(i + 2) === "s") ? 1 : 0;
      const g = i + 1 + two;
      const owns = OF.test(w(g)) || (w(g) === "s" && /^['’]$/.test(text.slice(ps[g - 1].end, ps[g].at)));
      const at = joined && KIN[w(i + 1)] && !look.goods(w(i)) ? i + 1 : owns && KIN[w(g + 1)] ? g + 1 : -1;
      if (at > 0 && near(at)) {
        const names = joined && at === i + 1 ? [phon(joined[1])] : ps.slice(i, i + 1 + two).map((p) => p.k);
        // Sharma ji's own khata is what their son's shopping goes to.
        const family = people.some((c) => c.shapes.some((x) => !x.kin && x.names.some((n) => names.includes(n))) && !c.shapes.some((x) => x.kin));
        if (!family) {
          let e = at + 1;
          while (HONORIFICS.has(w(e)) && near(e)) e++;
          out.push({ s: i, e, shape: { names, kin: KIN[w(at)] } });
          i = e - 1;
          continue;
        }
      }
    }

    /* "Auto wala Ramesh", "Ramesh auto wala", "sabzi wale bhaiya" */
    const trade = (k: number) => !!ps[k] && !/\d/.test(w(k)) && TRADES.has(ps[k].k) && !look.supplier(w(k));
    const first = trade(i) && WALA.test(w(i + 1)) && near(i + 1);
    const last = !first && nameWord(i) && !trade(i) ? (HONORIFICS.has(w(i + 1)) ? i + 2 : i + 1) : -1;
    if (first || (last > 0 && trade(last) && WALA.test(w(last + 1)) && near(last) && near(last + 1))) {
      const t = first ? i : last;
      let e = t + 2;
      const names = first ? [] : [ps[i].k];
      if (first) while (e < ps.length && names.length < 2 && near(e) && !ps[e - 1].mark && nameWord(e) && (given(e) || HONORIFICS.has(w(e + 1)) || names.length === 0)) names.push(ps[e++].k);
      const before = e;
      while (e < ps.length && near(e) && HONORIFICS.has(w(e))) e++;
      const shape: Shape = { names, trade: ps[t].k };
      const known = people.some((c) => c.shapes.some((x) => fits(shape, x) === 2));
      const to = /^(ko|को|ला|ને)$/.test(ps[e]?.mark ?? w(e));
      if (known || (owed && !OF.test(ps[e]?.mark ?? w(e)) && (names.length > 0 || e > before || to))) {
        out.push({ s: i, e, shape });
        i = e - 1;
        continue;
      }
    }

    /* "Ram ne 340 diye", "Khan ko 200 udhaar", "got 340 from Ganesh": a common name beside "to", "by" or "gave" is somebody,
       though Ram is a greeting, Ganesh a festival and Khan sounds like lunch. */
    if (nameWord(i) && (numbers.length > 0 || owed)) {
      let e = i + 1;
      while (e < ps.length && e - i < 3 && near(e) && nameWord(e)) e++;
      const names = ps.slice(i, e).map((p) => p.k);
      const last = e;
      // "2 Paper Boat Kulkarni kaka ko": the goods come first. "Hotel Ganesh ko" opens the sentence.
      const opens = ps.slice(0, i).every((p) => nobodysName(p.w)) || ps.slice(i, last).every((p) => GIVEN.has(p.k));
      while (e < ps.length && near(e) && HONORIFICS.has(w(e))) e++;
      const lead = /^(from|to|for|by|gave|give|lent)$/.test(w(i - 1));
      const shared = people.filter((c) => c.shapes.some((x) => x.names.some((n) => names.includes(n))));
      const other = ps.slice(i, last).some((p) => !look.plain(p.w));
      const free = shared.length ? other && shared.some((c) => c.shapes.some((x) => names.every((n) => x.names.includes(n)))) : true;
      if (opens && names.some((n) => GIVEN.has(n)) && free && (marked(e) || lead) && !ps.slice(i, last).some((p) => look.goods(p.w) || look.sells(p.k) || look.helper(p.w) || NOT_ALONE.has(p.w))) {
        out.push({ s: i, e, shape: { names } });
        i = e - 1;
        continue;
      }
      i = last - 1;
    }
  }
  return out;
}

/** How a customer's name on the list reads. */
export function shapeOf(id: string, names: string[], look: Look): Person {
  const shapes: Shape[] = [];
  const full: string[][] = [];
  for (const name of names) {
    const ps = pieces(name);
    const found = find(`${name} ko`, pieces(`${name} ko udhaar`), look, []).find((f) => f.s === 0 && f.e >= ps.length);
    if (found) shapes.push(found.shape);
    const own = ps.filter((p) => !HONORIFICS.has(p.w));
    if (!found) shapes.push({ names: own.filter((p) => p.w.length > 1 && !/\d/.test(p.w)).map((p) => p.k) });
    if (own.length > 1) full.push(own.map((p) => p.w));
  }
  return { id, shapes, full };
}

/** Only the words that name the person: "wala", "flat" and "mummy" belong to everybody. */
export const ownWords = (name: string, look: Look): string[] | undefined => {
  const ps = pieces(name);
  const found = find(`${name} ko`, pieces(`${name} ko udhaar`), look, []).find((f) => f.s === 0 && f.e >= ps.length);
  return found && ps.filter((p) => found.shape.names.includes(p.k)).map((p) => p.w);
};

export type Called = { raw: string; name: string; id?: string; ties?: string[]; maybe?: string; /** "To", "by" or "from", said with an ending on the name. */ by?: Towards };

/** As it is written in the khata: "B-204 Sharma ji", "Pinky ki mummy". */
function tidy(text: string, ps: Piece[], f: { s: number; e: number }): string {
  const low = (p: Piece) => HONORIFICS.has(p.w) || !!KIN[p.w] || WALA.test(p.w) || OF.test(p.w) || NO_.has(p.w) || TH.test(p.w) || FLOOR.has(p.w) || CLASS.has(p.w) || (p.w === "s" && p.at > 0);
  let out = "";
  for (let i = f.s; i < f.e; i++) {
    const p = ps[i];
    let raw = p.raw;
    if (/^वाल्या$/.test(p.w)) raw = "वाले";
    const kin = KIN[ps[i + 1]?.w ?? ""];
    if (/च्या$/.test(raw) && kin && i + 1 < f.e) raw = raw.replace(/च्या$/, FEMALE.has(kin) ? "ची" : "चे");
    const show = /^[a-z]$/i.test(raw) && p.w !== "s" ? raw.toUpperCase() : (i > f.s && low(p)) || !/[a-z]/i.test(raw) ? (/^[A-Za-z]/.test(raw) && low(p) ? raw.toLowerCase() : raw) : raw.charAt(0).toUpperCase() + raw.slice(1);
    out += (i > f.s ? text.slice(ps[i - 1].end, p.at) : "") + show;
  }
  // "Riya (Class 10)" keeps its brackets when both were typed.
  const open = (out.match(/\(/g) ?? []).length;
  return (open > (out.match(/\)/g) ?? []).length ? out.replace(/\(/g, "") : out).replace(/\s+/g, " ").trim();
}

/* ───────── one word instead ───────── */

const FROM = 0x10d0;
const SIZE = 33;
const kept: (Called | undefined)[] = [];
const place = new Map<string, number>();
let next = 0;
const keyOf = (c: Called) => [c.raw, c.name, c.id, c.ties, c.maybe, c.by].join("|");
function wordFor(c: Called, length: number): string {
  const key = keyOf(c);
  let n = place.get(key);
  if (n === undefined) {
    n = next++ % SIZE ** 3;
    const old = kept[n];
    if (old) place.delete(keyOf(old));
    kept[n] = c;
    place.set(key, n);
  }
  const l = (x: number) => String.fromCharCode(FROM + x);
  return (l(Math.floor(n / SIZE ** 2)) + l(Math.floor(n / SIZE) % SIZE) + l(n % SIZE)).padEnd(length, l(0));
}

/** The name behind such a word. */
export function called(word: string): Called | undefined {
  if (!/^[\u10d0-\u10f0\u1c90-\u1cb0]{3,}$/.test(word)) return undefined;
  const at = [...word.slice(0, 3).toLowerCase()].map((x) => x.charCodeAt(0) - FROM);
  return kept[at[0] * SIZE ** 2 + at[1] * SIZE + at[2]];
}

/** The names put back, as they were said or as the khata writes them. */
export const unfold = (text: string, as: "raw" | "name" = "name"): string => (/[\u10d0-\u10f0]{2}/.test(text) ? text.replace(/[\u10d0-\u10f0\u1c90-\u1cb0]{3,}/g, (w) => called(w)?.[as] ?? w) : text);

export function unfoldAll<T>(x: T): T {
  if (typeof x === "string") return unfold(x) as T;
  if (Array.isArray(x)) return x.map(unfoldAll) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, unfoldAll(v)])) as T;
  return x;
}

/** Each such name in the sentence as one word of the same length. */
export function fold(text: string, look: Look, people: Person[]): string {
  if (!/[\p{L}\p{N}]/u.test(text) || text.length > 4000) return text;
  const ps = pieces(text, look.goods);
  const found = find(text, ps, look, people);
  let out = "";
  let from = 0;
  const put = (f: { s: number; e: number }, c: Omit<Called, "raw" | "name" | "by">) => {
    const a = ps[f.s].at;
    let z = ps[f.e - 1].end;
    const joined = ps[f.e]?.mark !== undefined && ps[f.e].at === z ? ps[f.e] : undefined;
    // "Riya (Class 10)": the bracket goes with the name.
    if (!joined && text[z] === ")" && text.slice(a, z).includes("(")) z++;
    if (joined?.by) z = joined.end;
    const raw = text.slice(a, z);
    const apart = joined && !joined.by ? joined : undefined;
    const size = apart ? Math.max(3, raw.length + apart.raw.length - apart.mark!.length - 1) : raw.length;
    if (size < 3) return;
    out += text.slice(from, a) + wordFor({ raw, name: tidy(text, ps, f), by: joined?.by, ...c }, size) + (apart ? ` ${apart.mark}` : "");
    from = joined ? joined.end : z;
  };
  for (const f of whole(ps, found, people)) {
    if ("id" in f) {
      put(f, { id: f.id });
      continue;
    }
    const sure = people.filter((c) => c.shapes.some((x) => fits(f.shape, x) === 2)).map((c) => c.id);
    const may = sure.length ? [] : people.filter((c) => c.shapes.some((x) => fits(f.shape, x) === 1)).map((c) => c.id);
    put(f, sure.length === 1 ? { id: sure[0] } : sure.length ? { ties: sure } : may.length === 1 ? { maybe: may[0] } : may.length ? { ties: may } : {});
  }
  return out + text.slice(from);
}

/** Customers named in full: "Ravi juice centre", "Riya (Class 10)". Their words mean nothing else, unless somebody else shares them. */
function whole(ps: Piece[], found: Found[], people: Person[]): (Found | { s: number; e: number; id: string })[] {
  const out: (Found | { s: number; e: number; id: string })[] = [];
  const own = ps.map((p, i) => ({ p, i })).filter((x) => !HONORIFICS.has(x.p.w));
  for (const c of people) {
    for (const f of c.full) {
      if (people.some((o) => o !== c && o.full.some((g) => g.length > f.length && f.every((w) => g.includes(w))))) continue;
      const at = own.findIndex((_, k) => f.every((w, n) => own[k + n]?.p.w === w));
      if (at < 0) continue;
      const s = own[at].i;
      let e = own[at + f.length - 1].i + 1;
      while (ps[e] && HONORIFICS.has(ps[e].w)) e++;
      if (!out.some((x) => x.s < e && s < x.e)) out.push({ s, e, id: c.id });
    }
  }
  return [...out, ...found.filter((f) => !out.some((x) => x.s < f.e && f.s < x.e))].sort((a, b) => a.s - b.s);
}
