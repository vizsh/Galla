# Architecture

Galla is three things in one repository: a landing page, an app that runs entirely in the browser, and an optional server
for a second phone. All three run the same understanding and the same sums.

- [The parts](#the-parts)
- [One sentence, start to finish](#one-sentence-start-to-finish)
- [Decisions, and what they cost](#decisions-and-what-they-cost)
- [Map of the code](#map-of-the-code)
- [Without internet](#without-internet)
- [Two phones](#two-phones)
- [Speed and size](#speed-and-size)
- [Rules the code keeps](#rules-the-code-keeps)

## The parts

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#17181c", "primaryBorderColor": "#8a8a82", "lineColor": "#8a8a82", "clusterBkg": "#f2f2ee", "clusterBorder": "#9b1c25", "titleColor": "#17181c", "edgeLabelBackground": "#f2f2ee"}}}%%
flowchart TB
  subgraph phone["The owner's phone, in the browser"]
    ui["Screens and voice"] --> chat["Conversation"]
    chat --> brain["Brain<br/>understands and answers"]
    book["The shop<br/>rebuilt from its entries"] --> brain
    chat -- "entries, after a yes" --> disk["Records<br/>IndexedDB"]
    disk --> book
  end
  chat -. "only sentences it isn't sure of" .-> ai["Local AI, optional<br/>Ollama on the same computer"]
  disk <-. "sync, optional" .-> server["Shop server<br/>same brain, same sums, SQLite"]
  other["Helper's or<br/>accountant's phone"] <-.-> server
```

| Part | Folder | What it knows |
| --- | --- | --- |
| **Ledger** | `src/app/data/ledger.ts` | The 26 kinds of entry, and which ones a helper may write |
| **Shop** | `src/app/data/generate.ts` | Replays the entries into today's stock, udhaar, dues and sales |
| **Brain** | `src/app/brain/` | A sentence and a shop in, an answer out. No screen, no network, no storage |
| **Conversation** | `src/app/chat.ts` | What was said, what waits for a "haan", what was saved, what is read aloud |
| **Screens** | `src/app/ui/` | Three tabs and the panels that open over them |
| **Storage** | `src/app/disk.ts` | Records on the phone |
| **Sync** | `src/app/sync.ts` | Keeps a linked shop in step with its server |
| **Server** | `server/` | A copy of the ledger, logins, bank SMS. See [its guide](../server/README.md) |
| **Landing page** | `src/App.tsx`, `src/components/` | Uses the app's own brain for its live answers, and shows the app itself in a drawn phone |

## One sentence, start to finish

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#17181c", "primaryBorderColor": "#8a8a82", "lineColor": "#8a8a82", "actorBkg": "#f2f2ee", "actorBorder": "#8a8a82", "actorLineColor": "#8a8a82", "signalColor": "#17181c", "signalTextColor": "#17181c", "noteBkgColor": "#f2f2ee", "noteBorderColor": "#dddcd5", "noteTextColor": "#17181c"}}}%%
sequenceDiagram
  participant Owner
  participant Chat as Conversation
  participant Brain
  participant Shop
  participant Disk as Records

  rect rgb(255, 255, 255)
    Owner->>Chat: "Sharma ji 250 udhaar, Maggi khatam"
    Chat->>Brain: the words, the shop, what was said before
    Brain->>Shop: which Sharma ji? owes what?
    Brain-->>Chat: two entries, and "Sab likh doon?"
    Chat-->>Owner: reads it back, on screen and aloud
    Note over Chat,Disk: nothing has been saved yet
    Owner->>Chat: "haan"
    Chat->>Disk: two entries added
    Disk->>Shop: replay
    Shop-->>Owner: the new balance and stock, with an undo
  end
```

The brain is a plain function: `ask(sentence, shop, context, options)` returns an answer and the new context. It never
saves anything. An answer that would change the books carries **drafts**; the conversation turns them into entries when the
owner agrees. That is why the same function can serve the phone, the server, the landing page and the tests.

## Decisions, and what they cost

| Decision | Why | What it costs |
| --- | --- | --- |
| **Entries are added, never edited** | Undo, a full record, two phones and backup all come from one idea. Two copies can be merged without a conflict | Every figure has to be rebuilt from the entries. Opening a year of them takes about a third of a second |
| **All sums in ordinary code** | A shop's books can't have a number that a model made up | Each new kind of question needs code. There is no "ask anything about your data" |
| **Rules first, then a small trained model** | Instant, free, works offline, and a wrong answer can be traced to a line | More work than calling a large model. Unusual phrasing gets "did you mean" |
| **Ask when it isn't clear** | ₹400 on the wrong side costs a customer; a question costs a second | A little more tapping on ambiguous sentences |
| **The app needs no server** | A shop with a bad connection still works, and records stay with their owner | Clearing the browser clears the records, so a backup file or a server is needed for safety |
| **One TypeScript code base for phone and server** | The two cannot give different answers | The server needs Node 22.18 or newer, which runs TypeScript directly |
| **SQLite for the server** | One file, no database to manage, and one shop's load is tiny | One computer. The tables are written so that they fit Postgres later |
| **The browser's own speech service** | Nothing to install, good Hindi | Needs internet, differs between browsers, and the audio usually goes to the browser's maker |

## Map of the code

```
app/index.html                      the app's page
index.html                          the landing page
shell.ts                            puts the page's first sight into its HTML, before any script
offline.ts                          writes the service worker from the files that were built
tools/pictures/                     takes the pictures in these guides from the running app
tools/check-docs.mjs                checks every link and picture in them
server/
  main.ts                           starts the server: options, hourly copies, addresses
  app.ts                            logins, entries, bank SMS, questions
  db.ts                             the tables; the database itself refuses edits
  http.ts, test.ts                  requests, and 119 checks on all of it
src/
  App.tsx, components/              the landing page
  content/, styles/                 its words and its look
  lib/models.ts                     forecasts, regulars and payment rules
  app/
    main.tsx                        start: open the records, then draw
    store.ts                        shops, settings, saving
    chat.ts                         the conversation
    disk.ts, sync.ts                records on the phone, and with the server
    voice.ts, llm.ts                speech, and the optional local AI
    ui/                             screens; strings.ts has their words, app.css their look
    data/
      ledger.ts                     the kinds of entry
      generate.ts                   entries to shop, and the sample history
      imports.ts                    bank SMS, bank statements, stock lists
      exports.ts                    tables for the accountant
      packs/                        nine kinds of shop
    brain/
      index.ts                      ask(): the one way in
      nlu.ts, lexicon.ts            what was meant
      people.ts, goods.ts           names and things
      numbers.ts, cash.ts, bill.ts  figures, money, bills
      later.ts                      days
      many.ts, which.ts             several entries in one breath; "which one?"
      respond.ts, owner.ts          what to answer
      skills.ts, sums.ts            every sum
      phrases/                      what it says, in five languages
      model.ts, weights.ts, train/  the trained model
      eval/                         the tests
```

[How it understands](UNDERSTANDING.md) goes through the brain file by file. [Data](DATA.md) has the ledger.

## Without internet

After the first visit the app opens without a connection. The build writes a service worker (`offline.ts`) that knows every
file the app can ask for: 22 files, about 2 MB.

- The page itself comes from the network if it answers within 2.5 seconds, otherwise from the last visit. So updates
  arrive by themselves, and a weak signal never blocks the shop.
- Built files carry their content in their name, so a kept copy is always the right one.
- Calls to a shop server are never cached.
- Voice typing is the one thing that needs a connection.

Records are written to the disk before the app says "saved". When the browser's database won't open, the app says so
rather than starting with an empty shop.

## Two phones

Each entry gets its id on the phone that wrote it, so sending it twice changes nothing. The server numbers entries as they
arrive, and each phone asks for "everything after number N". It holds that request open for up to 25 seconds, so news shows
up quickly without constant asking.

If the server is off, entries wait on the phone. If the server is restored from an older copy, the phones notice that it is
behind and send the missing entries again.

What a helper's phone may see is decided **on the server**, before anything is sent. [Data](DATA.md#who-may-see-what) has
the list.

## Speed and size

Measured on a laptop on 23 and 24 December 2026. Phones will be slower, and a mid-range phone in a shop has not been measured yet.

| What | How much |
| --- | --- |
| An answer, middle value in the tests | 3 ms |
| 13,500 entries, a year at 37 a day, first opening | about 1 s |
| The same, later | about 0.3 s |
| The brain, compressed | 228 KB |
| The trained weights, compressed, loaded after the first screen | 177 KB |

Two things keep the start short. The landing page's headline is already in its HTML, and the app draws its first screen
before the trained weights arrive. Until then the rules answer alone.

## Rules the code keeps

- **The brain and the data import nothing from the screen.** No React, no DOM, no `@/` paths. Node runs those files as they
  are, which is how the server and the tests share them.
- **Relative imports with `.ts` at the end, `import type` for types, no enums.** Node needs that to run TypeScript directly.
- **No number without a source.** Figures come from `skills.ts` or `sums.ts`. An answer keeps its raw figures in `facts`, and
  the tests compare those with a separate count.
- **No dependency without a reason.** At run time there are React, Motion and fonts. The server has none.
- **Sample data is labelled as sample,** in the app and on the page.
