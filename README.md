<p align="center">
  <a href="https://galla-lemon.vercel.app/">
    <img src="docs/images/banner.png" width="100%" alt="Galla, the khata you talk to. On a phone, a shop's whole day has been told in one sentence and is read back as a list of entries.">
  </a>
</p>

<h1 align="center">Galla</h1>

<p align="center">
  <strong>The khata you talk to.</strong><br>
  An AI assistant for India's kirana and other small shops.<br>
  Say what happened in your own words. It writes the books, and answers from them.
</p>

<p align="center">
  <a href="https://galla-lemon.vercel.app/app/"><strong>Open the app</strong></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://galla-lemon.vercel.app/">See the page</a>
  &nbsp;&nbsp;&nbsp;
  <a href="docs/TOUR.md">Take the tour</a>
  &nbsp;&nbsp;&nbsp;
  <a href="docs/README.md">Read the guides</a>
</p>

<p align="center">
  <a href="https://github.com/vizsh/Galla/actions/workflows/ci.yml"><img src="https://github.com/vizsh/Galla/actions/workflows/ci.yml/badge.svg?branch=main" alt="Status of the automatic checks"></a>
</p>

One person sells, orders, collects, counts and remembers, often with three people waiting. Nobody fills in forms at that
counter. A *galla* (गल्ला) is the shop's cash box. This one also keeps the shop's memory: who took udhaar, what ran out,
whom to pay and when.

## Say it once

<p align="center">
  <img src="docs/images/demo.gif" width="100%" alt="Moving picture. An owner types the whole day in one line: cash, an udhaar, Maggi finished, the light bill and the helper's advance. Galla shows five entries. One tap on yes saves all five, and a question about today's costs is answered from them.">
</p>

**Try one.** Each sentence below opens the app with a sample shop and says it for you. No sign-up, nothing to install.

| Tell Galla | In English | What it does |
| --- | --- | --- |
| [Sharma ji ne 500 ka saamaan liya, 200 diye, baaki udhaar](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Sharma%20ji%20ne%20500%20ka%20saamaan%20liya%2C%20200%20diye%2C%20baaki%20udhaar) | Took goods for 500, gave 200, the rest on credit | Puts only the unpaid ₹300 in the khata |
| [HUL se 20 Surf aaye 2500 ke, 1000 diye baaki 5 tarikh ko](https://galla-lemon.vercel.app/app/?shop=kirana&ask=HUL%20se%2020%20Surf%20aaye%202500%20ke%2C%201000%20diye%20baaki%205%20tarikh%20ko) | 20 Surf came for 2,500. Gave 1,000, the rest on the 5th | Adds the stock, notes ₹1,500 owed with its date, and keeps the new buying price |
| [500 mile](https://galla-lemon.vercel.app/app/?shop=kirana&ask=500%20mile) | Got 500 | Asks who gave it, or whether it was a sale. It never guesses which way money went |
| [Usne galti se 5000 bheja, wapas maang raha hai](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Usne%20galti%20se%205000%20bheja%2C%20wapas%20maang%20raha%20hai) | They sent 5,000 by mistake and want it back | Says stop: look in the bank app first, and let their bank sort it out |
| [Kal kya mangana hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kal%20kya%20mangana%20hai%3F) | What should I order for tomorrow? | Lists the order for the stockist who comes tomorrow |
| [मॅगी किती उरली?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=%E0%A4%AE%E0%A5%85%E0%A4%97%E0%A5%80%20%E0%A4%95%E0%A4%BF%E0%A4%A4%E0%A5%80%20%E0%A4%89%E0%A4%B0%E0%A4%B2%E0%A5%80%3F) | How much Maggi is left? (in Marathi) | Answers in Marathi, from the shop's own count |

## A day with it

<p align="center">
  <img src="docs/images/a-day.png" width="100%" alt="Three phones. Morning: three things that need the owner today. A delivery: goods, bill, what was paid and what is left. Closing: five things told in one breath, on one checklist.">
</p>

- **Udhaar** as it is really told: part payments, yesterday's entry under yesterday, two Sharma jis kept apart, old dues
  carried over from the paper khata.
- **Suppliers:** each bill with its date, what was paid, what is left, and a list ready for the next visit.
- **Stock:** what is left, what is about to run out, breakage and expiry. In a real shop it is an estimate and says so.
- **Money:** sales, cash, shop costs, the helper's advance, money taken home, and an estimated profit.
- **Regulars:** who stopped coming, what they used to buy, and a message to copy. Galla never sends one itself.
- **Payments:** bank SMS read into entries, unusual payments pointed out, common tricks stopped with a plain warning.

It speaks English, Hindi, Hinglish, Marathi and Gujarati, by voice or typing, for nine kinds of shop from kirana to
hardware. After the first visit it opens without internet, and the records stay on the phone.

## How it works

<p align="center">
  <img src="docs/images/how-it-works.png" width="100%" alt="How a sentence becomes entries. The owner says it in Hinglish. Galla picks out goods, names and money and reads it back. One yes writes the entries. The phone, a helper's phone, the shop's server and the tests all replay the same entries.">
</p>

1. **AI finds the meaning. Ordinary code does every sum.** Grammar rules and a small model trained for this job work out
   what was said. No number in an answer ever comes from a model.
2. **When the sentence leaves it open, Galla asks.** Who gave whom, which Sharma ji, on credit or paid: one short question,
   answered by tap or voice. Udhaar, stock and costs are read back before they are saved, and anything saved can be undone.
3. **Entries are added, never edited.** A mistake is taken back by another entry. The app, the optional server and the
   tests replay the same entries, so they cannot disagree.

More in [Architecture](docs/ARCHITECTURE.md) and [How it understands](docs/UNDERSTANDING.md).

## How well it understands

| Measured | Result |
| --- | --- |
| Sentences it had never seen, understood | **87%** of 113 |
| Names, amounts and dates right in those | **94%** |
| Figures that match a separate count of the raw entries | 180 of 180 |
| Who gave whom, tried with 50 names in five languages | 4,200 of 4,200 the right way |
| Time to answer, middle value on a laptop | about 3 ms |

The first two rows are first tries. The others are checks we fixed Galla against until they passed. We wrote every sentence
ourselves, so real shopkeepers are the next test. [Testing](docs/TESTING.md) has the method, and
[every set's first score](src/app/brain/eval/README.md) is listed, the bad ones too.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
git clone https://github.com/vizsh/Galla.git
cd Galla
npm ci
npm run dev
```

The landing page is at <http://localhost:5173> and the app at <http://localhost:5173/app/>.

| Command | What it does |
| --- | --- |
| `npm run build` | Checks the types and writes the static site to `dist/` |
| `npm run eval` | Scores the understanding and checks the sums. Fails if a target is missed |
| `npm run eval:shops` | Orders, bills and choices in all nine kinds of shop |
| `npm run test:server` | 117 checks on the shop server |
| `npm run check` | All of the above, and the links in these guides |
| `npm run server` | Starts the [shop server](server/README.md): a copy of the records, and a second phone |
| `npm run train` | Rebuilds the small model from the practice sentences |

## Guides

| To | Read |
| --- | --- |
| See what it does, with sentences to try | [Tour](docs/TOUR.md) |
| Know which problems it answers, and how sure we are of them | [The shopkeeper's day](docs/PROBLEM.md) |
| Find your way in the code | [Architecture](docs/ARCHITECTURE.md), [How it understands](docs/UNDERSTANDING.md), [Data](docs/DATA.md) |
| Check our claims | [Testing](docs/TESTING.md) |
| Know what is stored and who sees it | [Privacy](docs/PRIVACY.md), [Security](SECURITY.md) |
| Change something | [Extending](docs/EXTENDING.md), [Design](docs/DESIGN.md), [Contributing](CONTRIBUTING.md) |
| Put it online | [Deploying](docs/DEPLOY.md), [The shop server](server/README.md) |
| See what comes next | [Roadmap](docs/ROADMAP.md), [Changelog](CHANGELOG.md) |

## Not there yet

- **No real shop uses it yet.** It is a working prototype on sample data.
- **Voice typing needs internet,** uses the browser's own speech service and works best in Chrome. It has not been tried in a
  noisy shop.
- **Clearing the browser's data clears the records,** so the app offers a backup file.
- **Not built:** reading photos of bills, reading bank SMS by itself on the phone (they are pasted in, or forwarded to the
  server), and WhatsApp.

## Credits

Galla is an entry in Bharat AI Launchpad 2027, in the Retail and Local Markets track. Every shop, person and amount shown
here and in the app is made up. The site has no analytics and no cookies.

One component in `src/components/reactbits/` is from [React Bits](https://reactbits.dev) by David Haz, under MIT + Commons
Clause; its licence is beside it. [Motion](https://motion.dev) is MIT, and the fonts, mostly the Anek family by Ek
Type, are under the SIL Open Font License, through [Fontsource](https://fontsource.org). Galla is not affiliated with
WhatsApp, Meta, NPCI or any UPI app.

No licence has been chosen for Galla's own code yet, so please ask before you reuse it.
