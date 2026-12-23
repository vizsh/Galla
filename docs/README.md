# Guides

Start with the [tour](TOUR.md) if you want to see it, or with [Architecture](ARCHITECTURE.md) if you want to change it.

| Guide | What you get from it | Reading time |
| --- | --- | --- |
| [The shopkeeper's day](PROBLEM.md) | Twelve moments when a shop loses time or money, what Galla does in each, and how strong the evidence is | 7 min |
| [Tour](TOUR.md) | The app from opening to closing, with pictures and sentences that open live | 8 min |
| [Architecture](ARCHITECTURE.md) | The parts, how they fit, and the decisions behind them | 9 min |
| [How it understands](UNDERSTANDING.md) | From a sentence to entries: rules, the trained model, asking, and the optional local AI | 9 min |
| [Data](DATA.md) | The ledger, its 26 kinds of entry, undo, import, export and backup | 7 min |
| [Privacy](PRIVACY.md) | What is stored, where, who can see it and how to delete it | 4 min |
| [Testing](TESTING.md) | What is checked, how to run it, and how to read the scores | 7 min |
| [Extending](EXTENDING.md) | Step by step: a sentence, a phrase, a shop type, an entry kind, a language | 7 min |
| [Design](DESIGN.md) | One look for the app, the page and the pictures: a shop's own cash memo. Colours, type, layout and wording | 5 min |
| [Deploying](DEPLOY.md) | Vercel, Netlify, GitHub Pages or your own computer, and what to check afterwards | 4 min |
| [Roadmap](ROADMAP.md) | What works, what is next, and what we will not build | 3 min |

Beside the code:

- [The shop server](../server/README.md): starting it, who may do what, bank SMS, copies, and every call it answers.
- [Every test set and its first score](../src/app/brain/eval/README.md).

## By reader

- **You run a shop.** [Open the app](https://galla-lemon.vercel.app/app/), then look at the [tour](TOUR.md) and
  [Privacy](PRIVACY.md).
- **You are judging or reviewing it.** [The shopkeeper's day](PROBLEM.md), the [tour](TOUR.md), then
  [Testing](TESTING.md) for what the numbers mean and what they don't.
- **You write code.** [Architecture](ARCHITECTURE.md), [How it understands](UNDERSTANDING.md), [Extending](EXTENDING.md) and
  [Contributing](../CONTRIBUTING.md).

## A few words used everywhere

| Word | Meaning |
| --- | --- |
| Kirana | A small neighbourhood grocery shop |
| Galla (गल्ला) | The shop's cash box |
| Khata | The ledger, and also one person's page in it |
| Udhaar | Goods taken now, to be paid for later |
| Haan / nahi | Yes / no. Udhaar, stock and costs are saved only after a "haan" |
| Stockist, distributor | The supplier's local agent, who visits on fixed days |
| UPI | India's instant bank-to-bank payment system |
| Hinglish | Hindi written in English letters: "Maggi kitna bacha hai?" |
