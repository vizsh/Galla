# How it understands

From "Sharma ji ne 500 ka saamaan liya, 200 diye, baaki udhaar" to ₹300 in the right khata.

- [The path of a sentence](#the-path-of-a-sentence)
- [1. One spelling for many](#1-one-spelling-for-many)
- [2. People, goods, figures, days](#2-people-goods-figures-days)
- [3. What was meant](#3-what-was-meant)
- [4. Which way the money went](#4-which-way-the-money-went)
- [5. Asking](#5-asking)
- [6. Several things in one breath](#6-several-things-in-one-breath)
- [7. The answer](#7-the-answer)
- [What a shop teaches it](#what-a-shop-teaches-it)
- [The trained model](#the-trained-model)
- [The optional local AI](#the-optional-local-ai)
- [Known weak spots](#known-weak-spots)

## The path of a sentence

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#17181c", "primaryBorderColor": "#8a8a82", "lineColor": "#8a8a82", "clusterBkg": "#f2f2ee", "clusterBorder": "#9b1c25", "titleColor": "#17181c", "edgeLabelBackground": "#f2f2ee"}}}%%
flowchart TD
  a["Sentence, typed or spoken"] --> b["One spelling for many<br/>text.ts"]
  b --> c["People, goods, figures, days<br/>people.ts, goods.ts, numbers.ts, later.ts"]
  c --> d["Rules score each kind of request<br/>nlu.ts, lexicon.ts"]
  c --> e["Trained model scores the same<br/>model.ts"]
  d --> f{"Agreed, and<br/>nothing missing?"}
  e --> f
  f -- yes --> g["Answer or draft entry<br/>respond.ts, owner.ts"]
  f -- "two meanings are close" --> h["Did you mean one of these?"]
  f -- "a name, price or direction is missing" --> i["One short question<br/>which.ts"]
  h --> g
  i --> g
  g --> j["Read back. Saved after a yes"]
```

There are 65 kinds of message, from `udhaar.add` to `profit`. All of this runs on the phone, in about 3 ms.

## 1. One spelling for many

Owners write "maggi", "megi", "मैगी" and "મેગી". `text.ts` turns every script into the same rough Latin sounds. The Indian
scripts share one layout in Unicode, so Gujarati, Marathi and the others map onto Devanagari by position, and Devanagari
onto sounds. Words are compared by sound, with small mistakes allowed for longer ones.

Numbers are read as they are said: "250", "dhai sau", "saade teen sau", "do Maggi", "aadha kilo", "२५०" (`numbers.ts`).

## 2. People, goods, figures, days

**People** come first, because shops name them in ways that look like something else. "302 wale", "B-204 Sharma ji",
"Pinky ki mummy" and "auto wala Ramesh" are folded into one name before anything else is read. After that, the 302 can no
longer be taken for ₹302 (`people.ts`).

**Goods** match by any part of their name, in any order, and the rarest part counts most. That finds "Natraj 621 HB" or
"7Up 250" in a list that came from Excel. Digits inside a name are not a quantity (`goods.ts`).

**Figures** are sorted into quantities, prices and money by the words around them: "20 Surf aaye **2500 ke**" is a bill, "20
Surf aaye **125 ke**" is the price of one (`bill.ts`).

**Days** depend on the direction of the sentence. "Kal" is yesterday in "kal 200 diya tha" and tomorrow in "kal dena hai"
(`later.ts`).

## 3. What was meant

Two judges look at the sentence with its names and figures replaced by `PERSON`, `ITEM` and `MONEY`:

- **The rules** (`lexicon.ts`, `nlu.ts`) know the shop and what was said before. They can be read and traced.
- **The trained model** (`model.ts`) has met far more ways of putting things.

A meaning whose parts are missing is ruled out first: nobody can have paid if no person and no money is mentioned. Then the
two scores are combined, with a bonus for the rules that grows when they are sure. If the model has met too few of the
words, its opinion is left out.

Kinds that are saved without a question, such as reminders, need a clear majority from the model. A weak guess is not enough
to write something down.

## 4. Which way the money went

This is the mistake that hurts most, so it is grammar, not probability:

| Sentence | Read as |
| --- | --- |
| Gupta ji **ko** 300 diye | Given to Gupta ji: udhaar |
| Gupta ji **ne** 300 diye | Gupta ji paid |
| 300 **mile** | Money came. Galla asks from whom, or whether it was a sale. **Never an expense** |
| HUL **ko** 5000 diye | The shop paid a supplier |
| Gupta ji 300 | Not said. Galla asks |

How a bill was paid is decided in one place (`settled()` in `bill.ts`): all of it, a part, half, later, by a date, or not
said, and then it asks. Only the unpaid rest goes in the khata.

This is also where the tests are strictest:

- 61 sentences written out by hand go the right way, or lead to a question when they don't say.
- 42 ways of saying it, in five languages, with each of 50 common names, most of them new to the shop. Said on their own and
  as a reply that makes 4,200 sentences, and none goes the wrong way. When this check was new it had 1,000 of each: 905 were
  right on their own, and 742 as a reply.
- 86 ways of answering "given, or paid back?", from "diye" to "unhone diye". 48 were right on the first try.

## 5. Asking

Galla asks at most one short thing at a time, and the answer can be tapped or said:

- **Two Sharma jis:** "B-204 wale", "doosra", "naye wale" and "koi aur" all work (`which.ts`).
- **On credit or paid?** "udhaar par", "de diye", "aadha diya".
- **Whose delivery?** The suppliers who could have brought those goods.
- **A coin toss between two meanings:** "Did you mean one of these?" The pick is remembered for this shop.

A reply counts as an answer only if nothing is left over in it. "Gupta ji ko 100 diye" while a question is open starts
something new, and the question waits.

## 6. Several things in one breath

"Aaj galle mein 8400 hai, Sharma ji 250 udhaar, Maggi khatam, light bill 900 diya" is four entries. `many.ts` cuts the
sentence wherever a new thing could begin, then joins the pieces again in the way that leaves the most complete entries and
the fewest loose ends. So "500 ka saamaan liya, 200 diye" stays one story, and "Maggi khatam, bread 5" becomes two entries.

The result is a **sheet**: one line per entry, each of which can be changed or dropped. Things said one after another gather on
the same sheet until the owner says "haan". What Galla couldn't finish, such as goods the shop has never listed, waits on the
sheet as an open line. It is never dropped without a word.

## 7. The answer

Every answer has the same shape (`answer.ts`):

| Part | Example |
| --- | --- |
| One line, first | "Sharma ji ke khate mein ₹300 udhaar likh doon?" |
| At most a card or two | The amount and the balance after it |
| How I know | The entries the figure came from |
| What next | Up to three questions that make sense now |
| What to say aloud | The same, written for a voice: Hinglish is spoken from Hindi text, so it doesn't sound like English |
| Drafts | What a "haan" would save |

The words come from `phrases/`, written out in each language, not translated while the app runs. Native speakers of Marathi and
Gujarati have not checked them yet.

## What a shop teaches it

These are saved as entries in that shop only, and nowhere else:

- **Words:** when Galla asks which item was meant and one is picked, the word belongs to that item from then on (`word`).
- **Ways of asking:** what was picked at "did you mean" (`phrase`).
- **New goods and people,** by saying them.

## The trained model

It is small on purpose: one weight per word pattern and meaning, added up. Technically it is softmax regression over words,
word beginnings, pairs of words and slots.

| | |
| --- | --- |
| Practice material | Sentence patterns written by hand (`train/corpus*.ts`), spun into 96,405 phrases, plus the labelled test sentences that have already been scored |
| Training | About 20 seconds on a laptop, no graphics card, no outside service |
| Result | `weights.ts`, 423 KB, readable as text. The same input gives the same file, byte for byte |
| Alone, on sentences it has practised | 97% |

Run `npm run train` after changing the patterns, then `npm run eval`. Don't edit `weights.ts` by hand.

No shop's data is ever used for training. There is no channel for it: the model ships with the app and learns nothing on
the phone.

## The optional local AI

If [Ollama](https://ollama.com) runs on the same computer as the browser, the app can use it. It is off the path unless it is
needed, and it has only two jobs (`llm.ts`):

1. **Clear up a sentence** the rules and the model aren't sure about. The language model picks one request from a fixed list and
   copies the names in it. That is turned back into a plain sentence, which goes through the normal path.
2. **Put a finished answer into another language:** Tamil, Telugu, Bengali, Kannada, Malayalam or Punjabi. Llama 3.1 and
   Phi 3 got meanings wrong when we checked, so only Gemma 3 and Aya models are allowed to do it. We have not tested those two
   ourselves yet. If any number changed on the way, the translation is thrown away.

It never sees the books. A number that the owner didn't say is removed from its reply. Without it everything in the five main
languages works the same.

To try it:

```sh
ollama pull llama3.1:8b
npm run dev
```

On `localhost` the app finds Ollama by itself. **Shop > How it understands** shows which model it uses and has the switch.
For a page on another address Ollama has to be told to trust it, through its `OLLAMA_ORIGINS` setting.

## Known weak spots

Real gaps, found by trying them. They are listed so nobody has to find them twice:

- "Crocin aur Dolo khatam", when neither is on the list, asks only about the first. "Crocin khatam aur Dolo khatam" keeps both.
- "500 diye 372 kate" isn't worked out as change. "372 hua 500 diye" is.
- "Maal kitna aaya aaj" and "aaj kya khatam hua" show what is running low, not today's list.
- "Ek recharge 299 ka kiya" isn't read as a sale.
- Income that isn't a sale, such as recharge commission, has no entry of its own. Galla asks who gave it, or whether it was a
  sale.
- "Sharma ji ne 2 maggi 1 doodh 50 ka liya udhaar" uses the shop's prices and ignores the ₹50.
- "Paytm wala QR badalne aaya hai", a known trick, only gets the list of payments.
- "धन्यवाद" is the same word in Hindi and Marathi, so the reply may be in the other one.

Found another? There is [a form for that](https://github.com/vizsh/Galla/issues/new?template=misunderstood.yml).
[Extending](EXTENDING.md#add-a-sentence-it-got-wrong) shows how to turn it into a test.
