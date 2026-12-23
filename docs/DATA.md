# Data

A shop is a list of entries. Everything on the screen, every figure and every answer, is worked out from that list.

- [An entry](#an-entry)
- [The 26 kinds](#the-26-kinds)
- [From entries to a shop](#from-entries-to-a-shop)
- [Taking something back](#taking-something-back)
- [Who may see what](#who-may-see-what)
- [Stock in a real shop is an estimate](#stock-in-a-real-shop-is-an-estimate)
- [Bringing in what you have](#bringing-in-what-you-have)
- [Taking it out](#taking-it-out)
- [Where it is kept](#where-it-is-kept)

## An entry

```json
{
  "id": "my0bqats01hhir-7c1e9a",
  "shop": "my-shop",
  "device": "7c1e9ab2",
  "by": "owner",
  "at": "2026-12-23T16:05:12.400Z",
  "day": "2026-12-23",
  "kind": "credit",
  "data": { "customerId": "sharma", "amount": 300, "what": "goods" }
}
```

| Field | Meaning |
| --- | --- |
| `id` | Made on the phone that wrote it, unique for good. Saving the same entry twice changes nothing |
| `by` | `owner`, `helper`, `import` or `system` |
| `at` | When it was saved, in UTC. Entries are replayed in this order, then by id, so every device agrees |
| `day` | The business day it belongs to. "Kal 200 diya tha" is saved today and belongs to yesterday |
| `kind`, `data` | What happened |

Every entry that comes from outside, from a file or over the network, goes through `checkEntry()` first. Anything malformed
is turned away before it reaches the ledger.

## The 26 kinds

A tick means that a helper's phone may write it.

| Kind | What it records | Helper |
| --- | --- | --- |
| `credit` | Udhaar. A positive amount was given, a negative one paid back | ✓ |
| `sale` | Goods sold: quantity, amount, and cash, UPI or credit | ✓ |
| `purchase` | Goods that came, without a bill | ✓ |
| `delivery` | A supplier's bill with its lines and buying prices | ✓ |
| `count` | The shelf was counted | ✓ |
| `soldout` | An item finished | ✓ |
| `loss` | Broken, spoilt, expired, stolen or taken home | ✓ |
| `expiry` | Goods and the date they expire | ✓ |
| `customer` | A new name in the khata | ✓ |
| `word`, `phrase` | A word this shop uses; a way of asking it explained | ✓ |
| `asked` | Something people wanted that the shop didn't have | ✓ |
| `note`, `noted` | Something to remember, and what became of it | ✓ |
| `planned` | An order list that was agreed to | ✓ |
| `undo` | Takes back another entry | ✓ own entries |
| `close` | The day's cash, or the day's sale told as one figure | |
| `payment`, `checked` | A UPI payment, and whether the owner found it in order | |
| `owe` | What the shop owes a supplier. Positive: taken on credit. Negative: paid | |
| `expense` | What the shop spent, or money taken home | |
| `staff` | A helper's advance, salary or days off | |
| `price` | A new selling price, and the buying price if it was said | |
| `item`, `supplier` | Something added to the lists, or changed | |
| `decision` | One of the day's jobs, done or put off | |

`src/app/data/ledger.ts` has the exact fields.

## From entries to a shop

`buildShop()` in `generate.ts` does it in this order:

1. Sort by time saved, then by id.
2. Leave out what was undone, and anything dated after today.
3. Build the lists: items, suppliers, customers, the shop's own words and prices.
4. Go through the rest once, adding up stock, udhaar, dues, sales and costs by day.
5. Work out the pace of each item, and with it today's estimated stock.

The app does this after every change, the server for every question, and the tests thousands of times. There is no second
place where a balance is stored, so there is nothing that could disagree with the entries.

**Sample shops** have 90 days of invented history underneath, made from a fixed seed. The same day always shows the same
figures, and the entries you add go on top. They are labelled "Sample shop" throughout.

## Taking something back

An undo is an entry that points at another entry. It can itself be undone. When one "haan" saved five entries, one undo
takes back all five.

The server's database refuses to change or delete an entry. That rule is a trigger in the database, not a habit in the code.

## Who may see what

With a [shop server](../server/README.md), each phone has a role. A helper's phone is **never sent** the entries it may not
see, so there is nothing on it to find.

| | Owner | Helper | Accountant |
| --- | --- | --- | --- |
| Udhaar, stock, deliveries, finished goods | reads, writes | reads, writes | reads |
| Sales | yes | that they happened, with the amount removed | reads |
| Buying prices and bill totals | yes | removed from each entry | reads |
| `close`, `expense`, `payment`, `checked`, `decision`, `owe`, `staff` | yes | never sent | reads |
| The owner's own reminders | yes | never sent | reads |
| Whose phone wrote an entry | yes | never sent | reads |

## Stock in a real shop is an estimate

Nobody enters every sale, so Galla can't know the shelf exactly. It says what it knows:

- Stock is **the last count, plus what came, less the usual pace since then.**
- The pace starts from what is typical for such a shop. It is blended with the shop's own from day 14, and from day 28 only the
  shop's own counts. Each answer says which it is.
- An item that was never counted and never delivered is "not counted yet", not zero.
- A buying price that nobody told is the usual margin for such goods, and is **called a guess**. So is any profit that rests
  on it.

"Maggi khatam", or a quick count such as "Maggi 12 bache hain", puts the estimate right.

## Bringing in what you have

Under **Shop > Bring in a list**. The file is read in the browser and shown first; nothing is added until you agree.

| File | Recognised by these headings |
| --- | --- |
| A stock list as CSV, from Excel, Tally, Vyapar or any billing program | A **name** ("Item Name", "Particulars", "Stock Item", "वस्तु") with a **price** ("Sale Price", "MRP", "Rate") or a **quantity** ("Closing Stock", "Qty"). A buying price and unit are read if they are there |
| A bank statement as CSV | A **date**, a **narration** and a **credit** or deposit column. Only UPI credits are taken |
| A Galla backup | It is Galla's own file. Restoring one **merges** it: entries are never lost or doubled |

The heading may be anywhere in the first 30 rows, and commas, tabs, semicolons and bars all work. "MAGGI 70 GM" and "Maggi 70
g" are recognised as the same item; "Maggi 140 g" is a different one.

**Bank SMS** can be pasted into the conversation, several at once. Money going out, requests, offers and one-time passwords are
not payments and are ignored. The same message twice is one payment.

## Taking it out

Under **Shop > Download my data**, or from the server's `/v1/export`:

- **Everything,** as one JSON file. This is also the backup.
- **Eight tables** as CSV for the accountant: sales, udhaar, supplier dues, payments, expenses, staff, losses and stock. They open
  in Excel with Hindi names intact, and a name that begins like a formula is made harmless.

## Where it is kept

| Place | What |
| --- | --- |
| IndexedDB, `galla` | `log`: the entries, added at the end in slices. `main`: settings and what each shop is. `talk`: today's conversation |
| localStorage | One small mark that says there are records, so the app never starts empty by mistake. The whole ledger only in browsers that have no IndexedDB |
| The shop server | `galla.db`, one SQLite file, and its hourly copies |

Saving asks the browser to write to the disk before it answers. Two open tabs can't overwrite each other, because neither
of them overwrites anything.
