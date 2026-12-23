# Contributing

Thank you for looking. You don't have to write code to help: the most useful thing is a sentence that a real shopkeeper said and Galla got
wrong.

## A sentence it got wrong

[Fill in this short form](https://github.com/vizsh/Galla/issues/new?template=misunderstood.yml): what was said, what Galla made of it, and what
was meant. **Change names, numbers and amounts first.** Issues are public, and a khata is private.

## A change to the code

1. Fork the repository and make a branch.
2. `npm ci`, then `npm run dev`. You need Node 22.18 or newer.
3. Change one thing. [Extending](docs/EXTENDING.md) goes through the usual ones, and [Architecture](docs/ARCHITECTURE.md) says where things are.
4. `npm run check`. It takes about a minute.
5. Open a pull request. Say what was wrong before, in one sentence a shopkeeper would understand.

For anything large, open an issue first, so nobody works for nothing.

## What we ask of a change

- **A test that failed before and passes now.** For understanding, that is one row in a table.
- **Nothing is saved without a "haan"** if it touches udhaar, stock or money.
- **If the sentence doesn't say it, ask.** Never guess who gave whom.
- **Sums stay in ordinary code.** No number in an answer comes from a model.
- **Entries are added, never changed.**
- **All five languages.** If you can't write one, say so in the pull request instead of leaving it to a translation service.
- **No new dependency** without a reason in the pull request.
- **It looks like the rest.** [Design](docs/DESIGN.md) is short.

## Private things

No real customer names, phone numbers, UPI addresses, bank messages or shop records, not in issues, tests, pictures or commits. The sample shops are
made up, and new examples should be too.

## Licence

No licence has been chosen yet. Until there is one, please ask before you reuse the code elsewhere. By opening a pull request you agree that your
change may be published here as part of Galla.

Weaknesses that could harm a shop go through [Security](SECURITY.md), not through a public issue.
