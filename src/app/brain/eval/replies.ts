/* Replies while a draft is open. "Nahi, 150" changes that draft; "Raju ko 100 diye" must never land on Sharma ji:
   it waits beside the first entry, and one "haan" saves both.
   Each reply is tried on its own, straight after the opening message. The result is what the draft holds,
   or "commit" / "discard", or "- intent" when the reply was about something else. */
const amounts = (what: string) =>
  [
    "nahi, 150", "150 karo", "nahi 150 likho", "galat hai 150", "200 nahi 150", "sorry 150", "arre 150 tha", "150 rupaye", "dedh sau", "nahi nahi 150", "woh 150 the", "ruko 150 hai", "bhai 150 tha", "yaar 150",
    "ek second, 150", "sirf 150", "200 ki jagah 150", "actually 150", "make it 150", "change to 150", "no 150", "not 200, 150", "150 not 200", "oh sorry it was 150", "correction 150", "mistake 150",
    "change it to 150 please", "150 only", "wait 150", "wrong, 150", "instead of 200 put 150", "नहीं 150 लिखो", "अरे 150 था", "नको, 150", "अहो 150 होते", "फक्त 150", "ના, 150 લખો", "ભૂલ થઈ 150 હતા", "ફક્ત 150",
  ].map((q) => [q, `${what} 150`] as [string, string]);

export const REPLIES: [string, [string, string][]][] = [
  [
    "Sharma ko 200 udhaar",
    [
      ...amounts("credit sharma"),
      ["haan", "commit"], ["haan 200 likh do", "commit"], ["haan ji likh do", "commit"], ["हाँ", "commit"], ["nahi rehne do", "discard"], ["200 nahi", "discard"], ["cancel", "discard"],
      ["nahi, Gupta ji", "credit gupta 200"], ["Gupta ji ko", "credit gupta 200"], ["Sharma nahi Gupta ji", "credit gupta 200"], ["Sharma ji nahi, Gupta ji ko", "credit gupta 200"], ["no, gupta ji", "credit gupta 200"],
      ["नहीं गुप्ता जी को", "credit gupta 200"], ["नको, गुप्तांना", "credit gupta 200"], ["ના, ગુપ્તાજીને", "credit gupta 200"], ["nahi Gupta ji ko 300", "credit gupta 300"],
      ["nahi, Raju ko", "new Raju 200"], ["Raju ko 100 diye", "credit sharma 200 + new Raju 100"], ["Raju ko 100 udhaar likho", "credit sharma 200 + new Raju 100"], ["gave raju 100", "credit sharma 200 + new Raju 100"], ["raju took 100", "credit sharma 200 + new Raju 100"],
      ["Raju 100", "- udhaar.pay"], ["light bill 900", "credit sharma 200 + noted + expense Light Bill 900"], ["bijli bill 1200 diya", "credit sharma 200 + noted + expense Bijli Bill 1200"], ["rent 5000", "credit sharma 200 + expense Rent 5000"], ["chai ka 40 kharcha", "credit sharma 200 + expense Chai 40"],
      ["maggi kitni bachi", "- stock.level"], ["aaj ki sale", "- sales.total"], ["Gupta ji ka udhaar kitna hai", "- udhaar.get"],
    ],
  ],
  [
    "Patel bhai ko 200 udhaar",
    [
      ["nahi, jama kiya", "credit patel -200"], ["udhaar nahi, jama", "credit patel -200"], ["jama hai udhaar nahi", "credit patel -200"], ["nahi wapas diye the", "credit patel -200"], ["nahi, usne diye", "credit patel -200"],
      ["नहीं, जमा किए", "credit patel -200"], ["ના, જમા", "credit patel -200"], ["no, he paid", "credit patel -200"], ["no he paid back 150", "credit patel -150"], ["udhaar 150 likho", "credit patel 150"],
    ],
  ],
  ["Patel bhai ne 200 diye", [["nahi, udhaar", "credit patel 200"], ["jama nahi, udhaar", "credit patel 200"], ["usko diye", "credit patel 200"], ["nahi 150", "credit patel -150"], ["haan", "commit"]]],
  ["Maggi ka rate 16 kar do", [["nahi 17", "price maggi 17"], ["16 nahi 17", "price maggi 17"], ["rate 17 rakho", "price maggi 17"], ["arre 18", "price maggi 18"], ["Raju ko 100 diye", "price maggi 16 + new Raju 100"], ["haan", "commit"]]],
  ["Maggi 40 hai shelf par", [["nahi 45", "count maggi 45"], ["40 nahi 45", "count maggi 45"], ["45 bache hain", "count maggi 45"], ["nahi, parle g", "count parleg 40"], ["haan", "commit"]]],
  ["chai ka 40 kharcha", [["nahi 50", "expense Chai 50"], ["50 tha", "expense Chai 50"], ["40 nahi 50", "expense Chai 50"], ["haan", "commit"]]],
  ["galle mein 8400, doodh khatam, oreo maang rahe the", [["nahi 8200", "close 8200 + soldout milk + asked Oreo"], ["8400 nahi 8200", "close 8200 + soldout milk + asked Oreo"], ["haan", "commit"]]],
];
