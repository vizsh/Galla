# Security

Galla is a prototype, and no real shop depends on it yet. It handles people's debts all the same, so we want to hear about anything that could leak
them, change them or lose them.

## Reporting

- If this repository's **Security** tab shows **Report a vulnerability**, please use that. Only the maintainers can read it.
- If it doesn't, open an issue that says only that you have found a security problem and how to reach you. **Leave out the details, and never include
  anybody's real records.**

Galla is a hackathon entry, not a company. We will answer as fast as we can, and tell you what we did about it.

## What counts

| Please report | For example |
| --- | --- |
| One shop reading another's records | A login that reaches a second shop |
| A helper's phone receiving what the owner keeps back | Sale amounts, payments, cash, buying prices |
| An entry that is changed or removed without leaving a trace | Anything that gets around the undo |
| Script that runs from a name, a file or a bank message | An item called `<img onerror=…>` |
| Guessing or stealing a code or a login | A way past the limit on wrong codes |
| Records that leave the phone without the owner's choice | A request nobody asked for |

Only the newest version on `main` is looked after.

## What is there today

- The app needs no account and sends the records nowhere. [Privacy](docs/PRIVACY.md) lists the two exceptions.
- The optional [shop server](server/README.md) keeps tokens and codes only as fingerprints. Six wrong codes lock an address for ten minutes, every login is
  tied to one shop, and the database refuses to change an entry.
- What a helper's phone may see is decided on the server, from a short list of what is allowed. Anything new stays with the owner.
- Anything that comes from a file, a message or the network is checked before it reaches the ledger.
- There are no keys or passwords in this repository. The tests make their own and throw them away.

## What isn't, and we know it

- The records on the phone and in the server's file **aren't encrypted by Galla**.
- The app has **no PIN** of its own.
- Without a certificate, traffic between a phone and the shop server on the same Wi-Fi **can be read by others on that Wi-Fi**.
