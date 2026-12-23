# How well does it understand?

`npm run eval` scores the assistant on every set below and checks its sums against the raw records. It takes less than half a minute.
[Testing](../../../../docs/TESTING.md) explains how to read what it prints.

Each set was written fresh and scored once **before** any change, so the first score shows how it does on
sentences it has never met. After that the set joins the training data and stops counting.

| Set, in the order written | Questions | Understood at first sight | Names, amounts, dates right |
| --- | --- | --- | --- |
| `cases.ts` (rules only) | 415 | 79.5% | 87.3% |
| `heldout.ts` (rules only) | 173 | 86.1% | 96.1% |
| `unseen.ts` (rules only) | 170 | 74.7% | 94.6% |
| `fresh.ts` (rules + trained model; freer, longer sentences) | 179 | 79.9% | 94.1% |
| `final.ts` (rules + model + wider training) | 113 | **86.7%** | **93.6%** |

Quote the last row. The 99-100% that `npm run eval` prints today is on sentences the model has since learned from. `cases.ts` has
grown to 489 rows, and the 74 later ones have no first score.

The other checks have no such caveat, because they compare against the shop's own records:

- 180 of 180 figures match a separate re-count of the raw entries.
- 61 of 61 "who gave whom" sentences (`direction.ts`) go the right way, or make Galla ask when the sentence
  doesn't say. On the first run 6 were wrong; direction is now a grammar rule, never a guess.
- **Fifty common names, most of them new to the shop,** go through 42 ways of saying who gave whom, on their own and as a reply:
  4,200 sentences. None goes the wrong way. When the check was new it had 1,000 of each: 905 were right on their own, 742 as a reply.
- 86 of 86 short answers to "given, or paid back?" are taken the right way. 48 were at first.
- 101 of 101 replies to an open draft (`replies.ts`) change the right thing. "Nahi, 150", "Gupta ji ko" and "udhaar nahi,
  jama" correct the draft; "Raju ko 100 diye" starts a new one. It used to land on the person before.
- 9,896 of 9,896 questions to brand-new and half-filled shops (no stockist, no prices, no history) get an answer
  instead of an error. Real shops start like that, and the sample shops hid a crash there.
- A new shop's own goods (`goods.ts`): 94 questions about 82 names as Excel writes them, such as "Natraj 621 HB" or
  "Pampers L 18", in six kinds of shop. **85 of 94 (90%) were found at first sight.** All 94 are now, after fixes.
- Every suggested question and every item name is understood in all five languages and nine shop types.
- `npm run eval:shops` goes through all nine kinds of shop once more. Every choice that is offered is also answered aloud (8,424
  answers, 7 of 8,618 wrong at first), and every item arrives with its bill in five languages (3,320 deliveries).

## Sets aimed at weak spots

After the general sets we put ourselves behind the counter and wrote down what an owner would really say about one
thing at a time. We expected these to go badly, and scored each one **once before building anything**. They show what
was missing, not how well Galla does overall. Everything here is right today, which says little, because the rules were
written knowing the sentences.

| Set | About | Right at first sight |
| --- | --- | --- |
| `desk.ts`, `DESK` | reminders, supplier dues, sums, losses, helper, profit (107) | 82.2% understood, 88.8% details |
| `desk.ts`, `BREATHS` | several entries in one breath (20) | 14 of 20 |
| `newgoods.ts` | new goods and buying prices, told by talking (60) | 35 of 60 |
| `people.ts` | flat numbers, family names, trades, two people of one name (54) | 8 of 54 |
| `spending.ts`, `SPENDING` | the shop's own bills, rent and costs (56) | 22 of 56 |
| `spending.ts`, `SPENDING_LATER` | the same, written after building (26) | 18 of 26 |
| `which.ts`, `WHICH` | answering "which one?" (54) | 4 of 54 |
| `which.ts`, `SUPPLIER` | a supplier's goods, paid or on credit (33) | 4 of 33 |
| `which.ts`, `UNNAMED` | money, and nobody named (32) | 7 of 32 |
| `which.ts`, `TAKINGS` | the day's sale told as one figure (26) | 5 of 26 |
| `which.ts`, `FIRST_DAY` | people nobody has written yet (22) | 10 of 22 |
| `which.ts`, `WHOSE` | old dues, and whose money came (31) | 6 of 31 |
| `which.ts`, `PARTS` | cash, or udhaar given or back, today (30) | 2 of 30 |
| `counts.ts` | how many bills, what the stock is worth, the biggest payment (76, of which 12 are guards) | 29 of 76 |
| `which.ts`, `TOOK` | several goods taken on credit (29) | 9 of 29 |
| `which.ts`, `BESIDE` | a part paid, another day, something else beside an udhaar (36) | 3 of 36 |
| `which.ts`, `BILLED` | goods that came with their bill, and what they now cost the shop (41) | 6 of 41 |
| `which.ts`, `SETTLED` | how that bill was settled: all, a part, on a date, not yet (45) | 9 of 45 |
| `which.ts`, `PAID_BILL` | a bill told without its goods (25) | 7 of 25 |

Notes, so the numbers can be trusted:

- A few rows were added while building: 25 in `BILLED`, 8 in `people.ts`, 7 in `SETTLED`, 6 in `TAKINGS`, 6 in `BESIDE`, 4 in
  `newgoods.ts`, 3 each in `UNNAMED`, `FIRST_DAY` and `PAID_BILL`, 2 in `PARTS`, 1 each in `WHOSE` and `TOOK`. They have no first
  score. Neither have `AND_MORE` (13), `HURRIED` (54) and `ALERTS` (43).
- Where our own expectation was wrong we changed it: two in `people.ts`, one in `newgoods.ts`, four print names in `FIRST_DAY`,
  two questions in `WHOSE`, one sentence in `PARTS`, one label in `counts.ts` and two expense names in `BESIDE`.
- `PAID_BILL` was too strict at first. Two expected lines were badly worded, and in four rows the test shop owed that supplier
  nothing. Counted by what was understood it was 13 of 25. The test shop now starts with ₹10,000 owed.
- `counts.ts` is checked against the raw records of the sample shop, not against a figure we typed in.
- Two misses are known and left: "धन्यवाद" is the same word in Hindi and Marathi, and a joke about cats is taken for small talk.

## Still true of all of it

The sets were written by the makers, not collected from shopkeepers. Real voices from real shops are the next test.
To add a sentence, see [Extending](../../../../docs/EXTENDING.md#add-a-sentence-it-got-wrong).
