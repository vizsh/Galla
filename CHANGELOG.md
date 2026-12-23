# Changelog

What changed, newest first. Dates are in 2026.

## 24 December: the app

The first version of the working app and the shop server.

**The app**

- A conversation in English, Hindi, Hinglish, Marathi and Gujarati, by typing or voice, that writes the shop's books and answers from them.
- Udhaar with part payments, old dues and days; deliveries with their bill; stock, losses and expiry; costs, staff and home money; reminders; orders;
  estimated profit; bank SMS and payment warnings.
- Nine kinds of shop, sample shops to try, and import from CSV.
- Works without internet after the first visit. Undo for everything, a backup file, and tables for the accountant.
- One plain look, a cash memo instead of cards and icons. See [Design](docs/DESIGN.md).

**The shop server**

- A copy of the records, a second phone with its own rights, and bank SMS that arrive by themselves.

**Found and fixed while testing**

- "Raju ko 340 diye" and "Raju ne 340 diye" could be read the wrong way round when Raju was new to the shop. 50 names in five languages now go the right
  way.
- Goods the shop never listed were dropped without a word when they were told beside something else. They now wait as an open line.
- A joining code vanished at once on a phone whose clock was slow.
- A helper's phone is now sent only what is on a short list. Before, a new kind of entry would have been sent by default.
- A sample shop opened again after midnight showed ₹0 and an empty day. It now shows an evening's work, as on the first visit.
- Putting back an older copy on the server could cost a newer copy from the same hour. The fuller one now stays.
- With JavaScript turned off, the app showed a computer only a red strip. It now says what it needs on the first screen.

**The landing page**

- Rebuilt around things to try: the live app in a phone, a sentence to pull apart, a day to play through, and answers from the app's own brain.
- The ruled-paper background is gone.

**The repository**

- A new README, guides in [`docs/`](docs/README.md), and tests that run on every push.

## 22 December: the landing page

- First version of the landing page, and then a redesign around working tools.
