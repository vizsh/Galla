# Extending

How to change something without breaking something else. Each part says which files to touch and which check proves it.

- [Before you start](#before-you-start)
- [Add a sentence it got wrong](#add-a-sentence-it-got-wrong)
- [Change what Galla says](#change-what-galla-says)
- [Add a kind of shop](#add-a-kind-of-shop)
- [Add a kind of entry](#add-a-kind-of-entry)
- [Add a language](#add-a-language)
- [Retake the pictures](#retake-the-pictures)

## Before you start

```sh
npm ci
npm run dev
npm run check
```

Three rules keep the brain usable everywhere, and Node will complain if you break them. In `src/app/brain/` and `src/app/data/`:

- import with a relative path that ends in `.ts`, and use `import type` for types;
- no React, no browser objects, no `@/` paths;
- no enums or other TypeScript that needs compiling.

## Add a sentence it got wrong

The most useful thing anybody can do here. Take a real one that is still open: "500 diye 372 kate", they gave 500 and 372 came off
it. The answer should be ₹128 back.

**1. See it.** Open the app with that sentence in a sample shop:

```
http://localhost:5173/app/?shop=kirana&ask=500 diye 372 kate
```

**2. Write it down as a test first.** All tables are in `src/app/brain/eval/`. Take the one that fits:

| Table | For | A row looks like this |
| --- | --- | --- |
| `cases.ts` | One question, one meaning | `\| gupta ji ko 500 udhaar likho \| udhaar.add \| cust=gupta amt=500` |
| `direction.ts` | Who gave whom | `"Suresh 200 le gaya",` under `GAVE`, `GOT` or `EITHER` |
| `desk.ts`, `BREATHS` | Several things in one breath | `["gupta ji ko 180 udhaar, bread khatam", "credit gupta 180 + soldout bread"],` |
| `desk.ts`, `HURRIED` | A few short messages, one after another | `["gupta ji 300 / wapas mile", "credit gupta -300"],` |
| `replies.ts` | A reply while something waits for "haan" | `["nahi, Gupta ji", "credit gupta 200"],` |
| `which.ts` | Answering a question that Galla asked | `["kirana", "sharma ji ko udhaar / 250, maggi khatam", "credit Sharma ji 250 + soldout maggi"],` |

Ours is a sum, and those are in `HURRIED`: `["500 diye 372 kate", "sum 128"],`.

A slash means "and then they said". A minus means money that came back. A question mark is what still waits. In `cases.ts` the first
column is the kind of shop, and empty means kirana.

**3. See it fail.** `npm run eval` names your sentence, what was wanted and what came.

**4. Find the reason.**

| What went wrong | Where to look |
| --- | --- |
| A word isn't known: a verb, a way of saying "finished" | `lexicon.ts` |
| A person was taken for goods, or a flat number for rupees | `people.ts`, `goods.ts` |
| A figure was read as the wrong kind of figure | `bill.ts`, `cash.ts`, `numbers.ts` |
| Yesterday and tomorrow were mixed up | `later.ts` |
| The words are fine, but the way of putting it is new | A pattern in `train/corpus3.ts`, then `npm run train` |
| Two entries became one, or one became two | `many.ts` |
| The meaning is right and the answer isn't | `respond.ts`, `owner.ts` |

A practice pattern stands for many sentences. `/` means "one of these", `_` joins words, `-` means nothing at all, and capitals are
slots:

```
PERSON ko/ne/- MONEY udhaar/udhari diya/likho/likh_do/-
```

The slots are `ITEM PERSON SUP NUM MONEY LANG FEST TO BY`.

**5. Prove it.** `npm run train` if you changed a pattern, then `npm run check`. A fix that breaks another sentence is not a fix yet.

> [!IMPORTANT]
> Never make one sentence pass by naming it in the code. Ask what kind of sentence it is, and try five others of that kind.

## Change what Galla says

- **Answers** are in `src/app/brain/phrases/`. The older ones have one file for each language. `desk.ts` has all five on one line, in
  the order English, Hinglish, Hindi, Marathi, Gujarati.
- **Screens** are in `src/app/ui/strings.ts`, in the order English, Hindi, Hinglish, Marathi, Gujarati.

`{name}` is filled in. `{count|thing|things}` picks a word by the number. The type check fails if a language is missing.

Keep it short and plain, the way one person at the counter tells another. Galla never calls itself he or she, never scolds, and never
says "successfully".

## Add a kind of shop

1. **Its goods and people:** copy a small one such as `src/app/data/packs/mobile.ts`. The tables are plain text with bars between the
   columns:

   | Table | Columns |
   | --- | --- |
   | Items | `id`, name, unit, price, category, supplier, sold in a day, how many in a case, other names, then the name in Hindi, Marathi and Gujarati, group, flags |
   | Suppliers | `id`, name, name in Devanagari, visiting days (0 is Sunday), kind, other names |
   | Customers | `id`, name, name in Devanagari, kind, usual bill, days between visits, usual goods, takes udhaar (`y` or `n`), days since they stopped, UPI address |

2. **Its name:** `ShopTypeId` in `src/app/data/types.ts`, then `PACKS` and `PACK_ORDER` in `src/app/data/packs/index.ts`.
3. **The landing page:** a shopfront in `src/components/art/Front.tsx`, and its texts in `src/content/copy.ts`.
4. **The tests:** add it to a team in `src/app/brain/eval/run.ts`, and write twenty questions its owner would ask into `cases.ts`.
5. `npm run train`, which also learns from the new questions, and then `npm run check`.

`npm run eval:shops` takes the new shop by itself and delivers every one of its items in five languages. Most mistakes in a new list
show up there: two goods that sound alike, or a name that is also a verb.

Names of people and shops are made up. Never use a real customer list, not even your own.

## Add a kind of entry

Say the shop should record a cheque that came in.

1. `src/app/data/ledger.ts`: its fields in `EntryData`, its name in `ENTRY_KINDS`, and what makes it valid in `checkEntry()`. If a
   helper may write it, `HELPER_KINDS`.
2. `src/app/data/generate.ts`: what it does to the shop when the entries are replayed.
3. `src/app/brain/`: how it is said (`lexicon.ts`, `train/corpus3.ts`), what is read back (`respond.ts` or `owner.ts`), and its one line
   in the list of entries (`entryText()` in `respond.ts`, `ownerEntry()` in `owner.ts`, and the `e_…` phrases).
4. `src/app/data/exports.ts`: which table the accountant finds it in.
5. `server/app.ts`: **may a helper's phone see it?** Only what is named in `SHOWN` is ever sent there, so a new kind stays with the
   owner until you decide otherwise.
6. Tests: a row for saying it, one for undoing it, and one in `server/test.ts` if a helper must not see it.

An old entry must stay readable for ever. Add fields, and never change what an existing one means.

## Add a language

The largest job here, about as much as all the others together:

| Where | What |
| --- | --- |
| `data/types.ts` | `FullLang` and `FULL_LANGS`. The type check then lists most of what is missing |
| `brain/phrases/`, `ui/strings.ts` | Every sentence and every label |
| `brain/lexicon.ts`, `brain/nlu.ts`, `brain/people.ts` | Its verbs, its words for yes and no, and how it marks "to" and "by". That is what decides who gave whom |
| `brain/format.ts` | Days, months, and how amounts are read aloud |
| `brain/train/` | Practice patterns, and the language in `train.ts` |
| `voice.ts` | Which voice speaks it |
| `brain/eval/` | At least 25 questions of its own, and its row in `direction.ts` |
| `store.ts`, `ui/Shop.tsx`, `components/sections/Breath.tsx` | Where it can be chosen |

Ask a native speaker before it goes live. Tamil, Telugu, Bengali, Kannada, Malayalam and Punjabi already have their fonts, and work
through the [optional local AI](UNDERSTANDING.md#the-optional-local-ai) today.

## Retake the pictures

The pictures in these guides are taken from the built app, so they never show something it doesn't do. After a visible change:

```sh
npm run build
npm i --no-save playwright-core
npx playwright-core install chromium-headless-shell
node tools/pictures/take.mjs                  # all of them
node tools/pictures/take.mjs tour-udhaar      # just one
```

`tools/pictures/take.mjs` says what is typed into each phone, and `studio.html` lays the phones out. The moving picture in the README
also needs [ffmpeg](https://ffmpeg.org).
