# Privacy

What Galla keeps, where, who can see it, and how to get rid of it. This describes how the software works today. It is not a
legal document.

**In short:** the records stay on your phone. There is no account, no analytics and no cookie. Two things can send something
elsewhere, and both are your choice: voice typing, and a shop server that you run yourself.

- [What is kept, and where](#what-is-kept-and-where)
- [What leaves the phone](#what-leaves-the-phone)
- [Who sees what in the shop](#who-sees-what-in-the-shop)
- [Your customers](#your-customers)
- [Deleting](#deleting)
- [What is not protected](#what-is-not-protected)

## What is kept, and where

| What | Where |
| --- | --- |
| The shop's entries, settings, and today's conversation | The browser's storage on that phone |
| The words and ways of asking that a shop has taught Galla | The same place, as entries of that shop |
| With a shop server: the entries, the list of phones, bank messages for 30 days, and a record of who opened or changed what | One file on the computer that runs the server, and its copies |

The website's host sees what every website's host sees: which files were asked for, and from which address. The entries are not
part of that.

## What leaves the phone

| When | What goes where |
| --- | --- |
| You tap the microphone | The browser's own speech service turns speech into text. In most browsers the sound goes to the browser's maker, such as Google for Chrome. Typing avoids this |
| You link a shop server | Entries go to that server. You choose the computer |
| You copy a reminder or an order | Nothing, until you paste and send it yourself |
| The optional local AI is running | Unclear sentences go to Ollama **on the same computer**. It never gets the books |

Nothing else. The model that understands sentences runs on the phone and learns nothing from your shop's data, except what that
shop has taught it, which stays in that shop.

## Who sees what in the shop

A helper's phone is never sent sale amounts, payments, cash, expenses, buying prices, supplier dues, staff pay or the owner's
reminders. This is decided on the server, before anything is sent. The [full table](DATA.md#who-may-see-what) is in the data
guide.

Customers stand at the counter too. **Quiet mode** (**Shop > Voice**) never says an amount or a name aloud.

## Your customers

A khata has always held names and debts. Galla keeps the same: a name or a flat number, what was taken, what was paid, and
when they usually come. It asks for no phone number, address or ID.

- It never messages a customer. It writes the text, and the owner sends it or doesn't.
- There is no shared list. One shop can't see another shop's customers or their dues.
- UPI addresses in the samples are masked.

India's Digital Personal Data Protection Act sets duties for anyone who decides how personal records are used. Before a real
pilot we will write down in plain words what the owner agrees to, and how long each kind of record is kept.

## Deleting

| To remove | Do this |
| --- | --- |
| A shop from this phone | **Shop > Shop details > Delete this shop** |
| A shop from the server and from every other phone | **Shop > Backup and other phones > Delete the shop from the server**. Its name has to be typed first |
| One phone's access | The same screen, **Remove** beside that phone |
| Everything on this phone | Clear the site's data in the browser |

An undo is not a deletion. It takes an entry out of every figure, and the entry stays on the list. Only deleting the shop
removes it.

After a shop is deleted from the server, its hourly copies still hold it until they are replaced: the last 24, and then one a
day for 14 days.

## What is not protected

- **The phone's storage and the server's file are not encrypted by Galla.** Use a screen lock on the phone, and a locked login
  and an encrypted disk on the computer.
- **Anyone who holds the unlocked phone can open the app.** There is no PIN of its own yet.
- **On a shop's Wi-Fi without a certificate, the traffic between phone and server is not encrypted.**
  [The server's guide](../server/README.md) shows how to add one.

Found a weakness? See [Security](../SECURITY.md).
