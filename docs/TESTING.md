# Testing

What is checked, how to run it, and how to read the scores without fooling yourself.

- [The commands](#the-commands)
- [Two kinds of number](#two-kinds-of-number)
- [What it scored at first sight](#what-it-scored-at-first-sight)
- [What has to be perfect](#what-has-to-be-perfect)
- [Every shop, every item](#every-shop-every-item)
- [The server](#the-server)
- [When a check fails](#when-a-check-fails)
- [What these checks can't tell](#what-these-checks-cant-tell)

## The commands

```sh
npm run check        # everything below, one after another
```

| Command | What it checks | On a laptop |
| --- | --- | --- |
| `npm run build` | Types everywhere, and that the site builds | a few seconds |
| `npm run eval` | Understanding, sums, the direction of money, replies, new shops | about 25 s |
| `npm run eval:shops` | Every choice said aloud, and every item delivered with its bill, in nine kinds of shop | about 25 s |
| `npm run test:server` | The shop server, through real requests | about 5 s |
| `npm run check:docs` | Links, headings and pictures in these guides | under a second |

The same five run on GitHub for every push and pull request. None of them needs a network, a key or an AI service.

The tests are plain TypeScript files that Node runs as they are. There is no test framework to learn. Each row of a table is a
sentence and what should come of it.

## Two kinds of number

A sentence can only be new once. So the project keeps two kinds of number apart:

- **First sight.** A new set of sentences is written and scored once, **before** anything is changed for it. This is the only
  honest answer to "how well does it understand?"
- **After fixing.** From then on the set is a safety net: its sentences must keep working. It scores close to 100%, and that says
  nothing about new sentences.

`npm run eval` prints mostly the second kind. Quote the first.

## What it scored at first sight

The last general set, `final.ts`, 113 sentences in five languages:

| | Right |
| --- | --- |
| What was meant | **86.7%** |
| Names, amounts and dates | **93.6%** |

The sets aimed at weak spots went much worse, which is why they were written. Answering "which Sharma ji?" scored 4 of 54.
Goods that come with a bill scored 6 of 41. Each number is in the [list of every set](../src/app/brain/eval/README.md), with
notes on where our own expectation turned out to be wrong.

## What has to be perfect

`npm run eval` fails if any of these is off by one:

| Check | How many | How it is checked |
| --- | --- | --- |
| Figures match the records | 180 | A second, much simpler count goes through the raw entries. Both must agree |
| Who gave whom | 61 | Written by hand. Where the sentence doesn't say, Galla has to ask |
| "Given, or paid back?" | 86 | The question, answered in a word or two, in five languages |
| Replies to an open draft | 101 | "Nahi, 150" changes it, "Raju ko 100 diye" starts another |
| Several entries in one breath | 20 | Every entry, and nothing else |
| Said in a hurry | 54 | Half sentences, two messages, goods the shop never listed |
| Bank messages and payment tricks | 43 | Only money that really came in counts |
| New and half-filled shops | 9,896 | Every suggested question, in a shop with no suppliers, no prices or no records |
| Answers in good order | 16,256 | No empty text, no broken number, no symbol read aloud |

Fifty common names are tried with 42 ways of saying who gave whom, 4,200 sentences in all. Asking once more is allowed there,
up to one in a hundred. **Writing it the wrong way round never is.** Today all 4,200 are right.

For general understanding the bar is 90% on the last set, and 85% in each language.

## Every shop, every item

`npm run eval:shops` goes through all nine kinds of shop:

1. **1,672 questions that offer a choice.** Each choice is also answered aloud, by its place ("doosra wala") and by its own words:
   8,424 answers. Each must give exactly what tapping gives.
2. **3,320 deliveries with a bill.** Every item arrives in five languages, once on credit and once paid. The stock, the
   supplier's page and the buying price must all come out right.

The first run of the spoken answers had 7 wrong of 8,618. This check has since caught others that no one had thought to write
down: in Hindi, "Shimla mirch" (capsicum) had become green chilli, because "Shimla" was read as "to Seema".

## The server

`npm run test:server` starts a real server on a free port with an empty folder and talks to it as a phone would: 119 checks. Among
them:

- Sending the same entries twice, or in pieces, changes nothing.
- A helper's phone never receives the takings, in any form.
- Shops can't see each other, and a removed phone is cut off at once.
- The database itself refuses to rewrite an entry.
- 20,000 entries are sent, read back and answered from in about a second.
- Records survive a crash, and an older copy can be put back without losing anything.
- The server and the phone give the same answers.

## When a check fails

The output names the sentence, what was wanted and what came:

```
- [hinglish/kirana] [hurried] maggi khatam, paper boat aaya 20
    wanted soldout maggi ? Paper boat aaya 20, got soldout maggi + in maggi 20
```

That one was real: 20 packets of a drink had been added to the Maggi. To see the sentence in the app, open
`http://localhost:5173/app/?shop=kirana&ask=` with the sentence after it. [Extending](EXTENDING.md#add-a-sentence-it-got-wrong)
goes through the fix step by step.

`npm run eval` lists two known misses that don't fail it. "धन्यवाद" is the same word in Hindi and Marathi, and a request for a joke
about cats is taken for small talk.

## What these checks can't tell

- **How real owners talk.** We wrote every sentence. The first ten shops will teach us more than the next thousand rows.
- **Real voices.** The conversation by voice was tried with a stand-in for the microphone, not with speech in a noisy shop.
- **The wording in Hindi, Marathi and Gujarati.** It was written with care, and native speakers have yet to check it.
- **How it looks.** Screens were checked by eye on phone, tablet and desktop sizes, in five languages, in Chromium. There is no
  automatic check for that in this repository, and no iPhone has been tried.
- **A cheap phone.** All times here were measured on a laptop.
