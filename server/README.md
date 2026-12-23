# The shop's server

Optional. Galla works fully on one phone without it. The server adds four things:

1. **A copy** of the shop's records, off the phone.
2. **A second phone.** A helper, another owner or the accountant, each with their own rights.
3. **Bank SMS by themselves.** Payments appear without pasting anything.
4. **The same answers over the web,** for whatever is built next.

It is one Node.js program with one database file, and it runs the same code as the phone, so both always give the same answer.

## Start it

Needs Node.js 22.18 or newer.

```
npm install
npm run build      # so the server can hand out the app too
npm run server
```

It prints an address and an eight-letter setup code. On the owner's phone open **Shop > Backup and other phones** and type both.
The code changes every time the server starts.

| Option | What it does |
| --- | --- |
| `--lan` | Lets other phones on the same Wi-Fi in. Without it only this computer can connect |
| `--port 8787` | Another port |
| `--data <folder>` | Where the records are kept. Default: `server/data` |
| `--backup <folder>` | Where the hourly copies go. Best on another disk or a synced folder |
| `--cert <file> --key <file>` | Serve over https |
| `--allow https://example.com` | Let a Galla page hosted there talk to this server |

Example: `npm run server -- --lan --backup D:/galla-copies`

**Voice on phones needs https.** Browsers give the microphone only to secure pages. On `http://192.168.…` everything works
except speaking. Give the server a certificate the phone trusts, or put it behind a host that adds https.

## Who can do what

| | Owner | Helper | Accountant |
| --- | --- | --- | --- |
| Udhaar, stock, deliveries, sold out | write | write | read |
| Sale amounts, payments, cash, expenses, buying prices, supplier dues, helper's pay | write | **never sent to the phone** | read |
| Whose phone wrote an entry, by name | yes | **never sent to the phone** | yes |
| Prices, new items, undo others' entries | yes | no | no |
| Add or remove phones, delete the shop | yes | no | no |

A fourth kind of login, the **bank SMS key**, can only drop messages in. It can't read anything.

## Bank SMS

On the owner's phone: **Shop > Backup and other phones > Bank SMS**, then **Make a key**. Put the address and key in any
SMS-forwarding app that can send this:

```
POST <address>/v1/inbox
Authorization: Bearer <key>
Content-Type: application/json

{"text": "<the SMS>"}
```

- The same SMS twice is one payment.
- One-time passwords are never saved, and messages that aren't about money coming in are ignored.
- New wording waits under **Needs a look** instead of being guessed.
- Bank messages are erased after 30 days, once dealt with. Only the payment stays.

Forward **only your bank's messages**. Set that filter in the forwarding app.

## Copies, and getting back

The server copies its database every hour that something changed, and once when it stops. It keeps the last 24 copies, then one a day for 14 days.

To restore: stop the server, delete `galla.db`, `galla.db-shm` and `galla.db-wal` in the data folder, copy the file you want there
as `galla.db`, and start again. **Entries written after that copy come back by themselves:** each phone notices the server is behind
and sends them again. A copy that holds more is never replaced by one that holds less. It stays, with `-before` in its name.

## How it stays right

- **Nothing is ever changed.** Every sale, udhaar or count is a new entry. A mistake is cancelled by another entry. The database itself refuses edits.
- **Sending twice is harmless,** so a patchy network can't double a sale.
- **The phone writes first.** If the server is off, entries wait on the phone.
- **Each login sees one shop.** The shop comes from the login, never from the request.
- **Tokens and codes are stored only as fingerprints** (SHA-256). Six wrong codes lock an address for ten minutes.

`npm run test:server` checks all of this against a real server in about three seconds.

## The calls

All answers are JSON. Except `/health` and `/v1/link`, every call needs `Authorization: Bearer <token>`.

| Call | What it does |
| --- | --- |
| `GET /health` | Is it running? |
| `POST /v1/link` | Turn a code into a login |
| `POST /v1/entries` | Save entries, up to 1,000 at a time |
| `GET /v1/entries?after=N&wait=25` | What is new since number N. Waits up to 25 seconds for news. Owner and accountant also get `names`, which phone is whose |
| `PATCH /v1/shop`, `DELETE /v1/shop` | Rename the shop, or erase it for good |
| `POST /v1/codes`, `GET /v1/devices`, `DELETE /v1/devices/:id` | Add, list and remove phones |
| `POST /v1/alerts-key` | Make a bank SMS key |
| `POST /v1/inbox`, `GET /v1/inbox`, `POST /v1/inbox/:id` | Drop a message in; list and settle the unclear ones |
| `POST /v1/ask` | Ask a question. It proposes entries but never saves them |
| `GET /v1/briefing` | Today's briefing |
| `GET /v1/export`, `GET /v1/export/sales.csv` | Everything, or one table for the accountant |

## Not there yet

- **No WhatsApp.** The briefing and orders by WhatsApp need a business number and Meta's approval.
- **No monitoring or alarms.** Someone has to notice if it stops.
- **One computer.** Records are safe if a disk dies only when `--backup` points somewhere else.
- **The database file isn't encrypted.** Keep it on a computer with a locked login and an encrypted disk.
- **The phone keeps everything too,** in the browser's database. 13,500 entries open in about a second; many years of them have not been tried.
