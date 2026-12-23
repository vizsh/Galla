# Design

Galla looks like something a shop already owns: a **cash memo**. White paper, one column of black figures down the right-hand side,
a red cover. No picture has to be decoded and nothing has to be learnt.

- [Why it looks like this](#why-it-looks-like-this)
- [Colour](#colour)
- [Type and figures](#type-and-figures)
- [Layout](#layout)
- [Words](#words)
- [Movement](#movement)
- [For everybody](#for-everybody)
- [What we leave out](#what-we-leave-out)
- [Where it is in the code](#where-it-is-in-the-code)

<p align="center"><img src="images/tour-udhaar.png" width="100%" alt="Three app screens in the same look: red cover, white page, black figures in one column, blue for everything that can be tapped."></p>

## Why it looks like this

The person using it has one free hand, a customer waiting and light from the street on the screen. They have kept a khata for years.
So:

- **Figures are what people come for.** They are large, black, and always in the same column.
- **Words instead of icons.** "Sold out" needs no guessing, in any of five languages. A little box with an arrow does.
- **One colour, one meaning.** If it is blue, it can be tapped. That holds on every screen.
- **The look is the same everywhere:** in the app, on the landing page, and in the pictures of these guides.

## Colour

| Colour | Hex | Meaning |
| --- | --- | --- |
| Paper | `#ffffff` | The page |
| Ink | `#17181c` | Words and figures |
| Soft ink | `#595b61` | The second line of a row |
| Cover red | `#9b1c25` | The cover on top of every screen, and **the one button for talking** |
| Pen blue | `#1b3f9c` | Whatever can be tapped, and nothing else |
| Grey band | `#f2f2ee` | What the owner said |
| Green, brown, red | `#0a6847` `#7a4b00` `#b21f12` | Good, careful, late. Always with words, never colour alone |

There is exactly one solid red button on a screen, the microphone. Something that can't be undone, such as deleting a shop, gets a red
**outline**.

## Type and figures

- **Anek**, one family by Ek Type that was drawn for Indian scripts together, so a Hindi word and a Gujarati one sit on the line like
  the English beside them. The app loads only the scripts it shows.
- 17 px for reading, up to 40 px for the day's sale. Weight and size make the order, not colour.
- **Figures line up.** They all have the same width (`tabular-nums`) and stand at the right edge. ₹1,00,000 is written the Indian way.

## Layout

Borrowed from bookkeeping:

| Sign | Meaning |
| --- | --- |
| A thick black line | A list begins |
| A thin grey line | The next row |
| A double line | A total stands below it, as in any account book |
| A grey band across the page | The owner said this. The answer is below it, on white |

- One column on a phone. A name and its figure share a line, and hardly anything else does.
- **Never more than two buttons** next to each other: one solid, one outlined. Anything further is a blue word.
- Everything that can be tapped is at least 44 px high, most of it 48 or more, and in reach of the thumb.
- On a computer the red cover becomes the spine of the khata at the left, and the open page is a white tab in it.

## Words

- Short, and the way people talk at the counter: "Khatam", "Baaki", "Likh do".
- The button says what happens: "Haan, likh do", "Delete this shop". Not "OK".
- The same thing has the same name everywhere. The list of everything written is "Entries" on the button, on the panel and in these
  guides.
- An error says what to do next. If the server can't be reached, "Entries are safe on this phone."
- No exclamation marks, and no praise for having tapped something.

## Movement

An answer slides up a little when it arrives, so the eye finds it. A panel comes from below. That is nearly all of it. With "reduce
motion" switched on in the phone's settings, nothing moves.

The landing page has one large moment: on it you can pull the day's sentence apart into entries.

## For everybody

- Text stands out from its background by at least 4.5 to 1. This was measured on ten app screens and the landing page.
- Everything works from the keyboard, with a visible ring around what is chosen.
- Screen readers hear the figure with its name, and a new answer is announced.
- Everything still fits on a page 320 pixels wide, which is what a computer shows at 400% zoom.
- Colour is never the only sign.

## What we leave out

The first version of the app and its page had most of these. They are gone, and shouldn't come back:

- icons in coloured circles, and emoji as decoration;
- pastel cards, gradients, glows and see-through panels;
- pill-shaped buttons, and rows of small labels to swipe through;
- chat bubbles;
- patterns behind the text.

They make it look like every other app with an assistant in it, and none of them helps anybody find what Sharma ji owes.

## Where it is in the code

| What | File |
| --- | --- |
| The app's colours, sizes and every rule above | `src/app/ui/app.css`, with the tokens at the top |
| The parts screens are made of: bar, row, sheet, field | `src/app/ui/kit.tsx` |
| The six signs that are left: microphone, back, close, tick, more, erase | `src/app/ui/icons.tsx` |
| Every word on a screen | `src/app/ui/strings.ts` |
| Colours shared with the landing page | `src/styles/tokens.css` |
| The pictures in these guides | `tools/pictures/studio.html` |

Look at every change on pages 320, 390, 820 and 1280 pixels wide, and in Marathi and Gujarati, whose words are longer. Then
[retake the pictures](EXTENDING.md#retake-the-pictures).
