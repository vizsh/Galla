# Tour

The app from opening to closing. Every linked sentence opens the app with a **sample shop** and says it for you, so you can
follow along. Nothing you do there touches a real shop, and nothing needs a sign-up.

Replies are quoted in Hinglish, as the app gives them. Ask in English, Hindi, Marathi or Gujarati and it answers in that.

- [The first look](#the-first-look)
- [At the counter: udhaar](#at-the-counter-udhaar)
- [A delivery, and what the shop owes](#a-delivery-and-what-the-shop-owes)
- [Asking](#asking)
- [Payments](#payments)
- [Closing the day](#closing-the-day)
- [Talking instead of typing](#talking-instead-of-typing)
- [Languages](#languages)
- [Any kind of shop](#any-kind-of-shop)
- [A second phone](#a-second-phone)
- [Your own shop](#your-own-shop)
- [When it doesn't know](#when-it-doesnt-know)

## The first look

<p align="center"><img src="images/a-day.png" width="100%" alt="Three phones: the morning's three jobs, a delivery with its bill, and the day told in one breath."></p>

The app opens on the conversation. On top is today's sale so far, compared with a usual day like this one. Below it are at
most three things that need the owner: a bill that is due, an odd payment, a regular who has stopped coming. Each has one
thing to tap that deals with it, and "Later".

Two colours to know. **Blue can be tapped.** **The red button is for talking.** Everything else is words and figures, the
way a khata is.

There are only three tabs:

| Tab | For |
| --- | --- |
| **Galla** | Telling and asking. This is where the work is done |
| **Khata** | Looking things up: udhaar, what the shop owes, stock, money, regulars |
| **Shop** | Settings: language, voice, items, suppliers, import, backup, other phones |

A sample shop also has **Make something happen**. A regular pays by UPI, a doubtful payment comes in, the stockist delivers,
an order comes on WhatsApp, or it is tomorrow morning. It is the quickest way to see what Galla does by itself. All of it is
made up, and WhatsApp isn't connected to anything.

## At the counter: udhaar

<p align="center"><img src="images/tour-udhaar.png" width="100%" alt="Three phones. A part-paid bill where only the rest goes in the khata. The list of who owes and for how long. One customer's page with a reminder ready to copy."></p>

| Say | What comes back |
| --- | --- |
| [Sharma ji 240 udhaar](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Sharma%20ji%20240%20udhaar) | "Sharma ji ke khate mein ₹240 udhaar likh doon?" with the balance after it |
| [Sharma ji ne 500 ka saamaan liya, 200 diye, baaki udhaar](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Sharma%20ji%20ne%20500%20ka%20saamaan%20liya%2C%20200%20diye%2C%20baaki%20udhaar) | ₹300, and why: "₹500 ka bill tha, ₹200 mil gaye" |
| [Sharma ji ne 2 Maggi 1 doodh udhaar liya](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Sharma%20ji%20ne%202%20Maggi%201%20doodh%20udhaar%20liya) | ₹58, worked out from the shop's own prices, with the goods on the page |
| [Kal Sharma ji ko 200 udhaar diya tha](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kal%20Sharma%20ji%20ko%20200%20udhaar%20diya%20tha) | Written under yesterday, and it says so |
| [302 wale ko 120 udhaar](https://galla-lemon.vercel.app/app/?shop=kirana&ask=302%20wale%20ko%20120%20udhaar) | A new page for "302 wale", since many customers are known by flat |
| [Gupta ji ne 500 diye](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Gupta%20ji%20ne%20500%20diye) | Paid back: ₹270 left |
| [Gupta ji ka 900 baaki hai](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Gupta%20ji%20ka%20900%20baaki%20hai) | The khata says ₹770, so it offers only the ₹130 between them |

A reminder is a message to **copy**. Galla never sends one, and it stays quiet about anyone who promised to pay on a later
day: [Gupta ji 5 tarikh ko 770 denge](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Gupta%20ji%205%20tarikh%20ko%20770%20denge).

## A delivery, and what the shop owes

<p align="center"><img src="images/tour-suppliers.png" width="100%" alt="Three phones. Goods arrived and Galla asks whose they are. What the shop owes each supplier, with dates. The order for tomorrow's visit."></p>

| Say | What comes back |
| --- | --- |
| [HUL se 20 Surf aaye 2500 ke](https://galla-lemon.vercel.app/app/?shop=kirana&ask=HUL%20se%2020%20Surf%20aaye%202500%20ke) | One question: on credit, or paid? |
| [HUL se 20 Surf aaye 2500 ke, 1000 diye baaki 5 tarikh ko](https://galla-lemon.vercel.app/app/?shop=kirana&ask=HUL%20se%2020%20Surf%20aaye%202500%20ke%2C%201000%20diye%20baaki%205%20tarikh%20ko) | No question. Stock +20, ₹1,000 paid, ₹1,500 owed by the 5th, and "₹125 each, it was ₹120" |
| [20 Maggi 10 Surf aaye 3400 ke](https://galla-lemon.vercel.app/app/?shop=kirana&ask=20%20Maggi%2010%20Surf%20aaye%203400%20ke) | Two suppliers could have brought these, so it asks whose bill it is |
| [HUL ko 5000 diye](https://galla-lemon.vercel.app/app/?shop=kirana&ask=HUL%20ko%205000%20diye) | Takes it off what the shop owes them |
| [Kisko kitna dena hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kisko%20kitna%20dena%20hai%3F) | Every supplier, and which bill is late |
| [Kal kya mangana hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kal%20kya%20mangana%20hai%3F) | The order for tomorrow's visit, in whole cases, to agree to or copy |
| [naya item Sting 20, 16 mein aata hai](https://galla-lemon.vercel.app/app/?shop=kirana&ask=naya%20item%20Sting%2020%2C%2016%20mein%20aata%20hai) | A new item, with its selling and buying price |

## Asking

<p align="center"><img src="images/tour-answers.png" width="100%" alt="Three phones. Today's earnings as one figure with a small chart. A payment trick answered with a warning. The stock list with what is running out."></p>

One question gets one figure first. Under it is what the figure is made of, and then **How I know**: the entries it came from.

| Ask | Answer |
| --- | --- |
| [Aaj kitna kamaya?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Aaj%20kitna%20kamaya%3F) | Sale so far, bills, how that compares with a usual day, and the estimated profit |
| [aaj cash kitna aaya?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=aaj%20cash%20kitna%20aaya%3F) | Only the cash |
| [Is mahine kitna munafa hua?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Is%20mahine%20kitna%20munafa%20hua%3F) | An estimate: sales, less the goods, less the costs |
| [Paisa kahan phansa hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Paisa%20kahan%20phansa%20hai%3F) | Old udhaar and slow stock, in rupees |
| [Kaun nahi aa raha?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kaun%20nahi%20aa%20raha%3F) | Regulars who have been away longer than their own habit |
| [372 hua 500 diye](https://galla-lemon.vercel.app/app/?shop=kirana&ask=372%20hua%20500%20diye) | "₹128 wapas dijiye." |
| [20 ka chini](https://galla-lemon.vercel.app/app/?shop=kirana&ask=20%20ka%20chini) | 435 grams, at the shop's price |

## Payments

| Say, or paste | What comes back |
| --- | --- |
| [Usne galti se 5000 bheja, wapas maang raha hai](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Usne%20galti%20se%205000%20bheja%2C%20wapas%20maang%20raha%20hai) | Look in the bank app first. Even if the money is there, don't send it back yourself: ask them to go to their bank |
| [5000 ka payment sahi hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=5000%20ka%20payment%20sahi%20hai%3F) | No such UPI payment in the last two weeks. If someone says they sent it, look in the bank app |
| [Rs 240.00 credited to a/c XX1234 by a/c linked to VPA patel@okaxis (UPI Ref No 635712345678)](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Rs%20240.00%20credited%20to%20a%2Fc%20XX1234%20by%20a%2Fc%20linked%20to%20VPA%20patel%40okaxis%20%28UPI%20Ref%20No%20635712345678%29) | The bank's SMS becomes a payment. The same SMS twice is still one payment |

An unusual payment, such as a large one from a new number late at night, is in the morning's list, with the reasons.
Galla only points it out. It can't see the bank account and it can't stop or return money.

## Closing the day

| Say | What is written |
| --- | --- |
| [Aaj galle mein 8400 hai, Sharma ji 250 udhaar, Maggi khatam, light bill 900 diya, Raju ko 500 advance](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Aaj%20galle%20mein%208400%20hai%2C%20Sharma%20ji%20250%20udhaar%2C%20Maggi%20khatam%2C%20light%20bill%20900%20diya%2C%20Raju%20ko%20500%20advance) | Five entries on one checklist. Any line can be corrected or dropped. One "haan" saves the rest |
| [Aaj ki sale 8400](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Aaj%20ki%20sale%208400) | The whole day's sale in one line |
| [6 ande toot gaye](https://galla-lemon.vercel.app/app/?shop=kirana&ask=6%20ande%20toot%20gaye) | Off the shelf as breakage, at buying price, not as a sale |
| [ghar ke liye 2000 nikale](https://galla-lemon.vercel.app/app/?shop=kirana&ask=ghar%20ke%20liye%202000%20nikale) | Money taken home, kept apart from the shop's costs |
| [Yaad dilana kal bijli ka bill](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Yaad%20dilana%20kal%20bijli%20ka%20bill) | A reminder for tomorrow morning |

Reminders, expiry dates and the bank's own messages are saved at once, with an undo beside them. Everything about udhaar,
stock and costs waits for a "haan".

## Talking instead of typing

<p align="center"><img src="images/tour-trust.png" width="100%" alt="Three phones. Listening. Five entries saved with one yes, with an undo beside them. The list of entries, where each one can be taken back."></p>

Tap the red microphone once and talk. Galla waits for you to finish, longer when you are telling it a lot, and reads its
answer aloud. "Haan", "nahi", "nahi, 150" and "Gupta ji ko" work by voice as they do by hand. **Keep listening** leaves the
microphone open between answers.

Customers stand at the counter. **Quiet mode**, under **Shop > Voice**, never says an amount or a name aloud.

Undo is beside everything that was saved, and **Entries**, at the top right, lists it all. Nothing is erased: an undo is an
entry too, and can itself be undone.

## Languages

<p align="center"><img src="images/tour-languages.png" width="100%" alt="The same day in Hindi, Marathi and Gujarati. Each phone is in that language throughout, from the question to the buttons."></p>

English, Hindi, Hinglish, Marathi and Gujarati work on their own, in any mix of scripts:
[शर्मा जी को 250 उधार, मैगी खत्म](https://galla-lemon.vercel.app/app/?shop=kirana&ask=%E0%A4%B6%E0%A4%B0%E0%A5%8D%E0%A4%AE%E0%A4%BE%20%E0%A4%9C%E0%A5%80%20%E0%A4%95%E0%A5%8B%20250%20%E0%A4%89%E0%A4%A7%E0%A4%BE%E0%A4%B0%2C%20%E0%A4%AE%E0%A5%88%E0%A4%97%E0%A5%80%20%E0%A4%96%E0%A4%A4%E0%A5%8D%E0%A4%AE), [મેગી કેટલી બાકી છે?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=%E0%AA%AE%E0%AB%87%E0%AA%97%E0%AB%80%20%E0%AA%95%E0%AB%87%E0%AA%9F%E0%AA%B2%E0%AB%80%20%E0%AA%AC%E0%AA%BE%E0%AA%95%E0%AB%80%20%E0%AA%9B%E0%AB%87%3F), [मॅगी किती उरली?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=%E0%A4%AE%E0%A5%85%E0%A4%97%E0%A5%80%20%E0%A4%95%E0%A4%BF%E0%A4%A4%E0%A5%80%20%E0%A4%89%E0%A4%B0%E0%A4%B2%E0%A5%80%3F).

Tamil, Telugu, Bengali, Kannada, Malayalam and Punjabi need the [optional local AI](UNDERSTANDING.md#the-optional-local-ai).
Without it Galla says that it can't read the sentence instead of guessing.

## Any kind of shop

<p align="center"><img src="images/tour-shops.png" width="100%" alt="Three phones. Choosing what you sell from nine kinds of shop. A medical store's day. A hardware shop's day."></p>

Nine kinds of shop come with their own goods, suppliers, seasons and words:

| Shop | Try |
| --- | --- |
| Kirana and grocery | [Kal kya mangana hai?](https://galla-lemon.vercel.app/app/?shop=kirana&ask=Kal%20kya%20mangana%20hai%3F) |
| Stationery | [A4 paper kitna bacha hai?](https://galla-lemon.vercel.app/app/?shop=stationery&ask=A4%20paper%20kitna%20bacha%20hai%3F) |
| Chemist, over the counter | [Kiski expiry paas hai?](https://galla-lemon.vercel.app/app/?shop=medical&ask=Kiski%20expiry%20paas%20hai%3F) |
| Hardware and paint | [Fevicol khatam ho raha hai kya?](https://galla-lemon.vercel.app/app/?shop=hardware&ask=Fevicol%20khatam%20ho%20raha%20hai%20kya%3F) |
| Mobile and accessories | [Screen guard kitne bache hain?](https://galla-lemon.vercel.app/app/?shop=mobile&ask=Screen%20guard%20kitne%20bache%20hain%3F) |
| Bakery and sweets | [Kal ke liye kya banana hai?](https://galla-lemon.vercel.app/app/?shop=bakery&ask=Kal%20ke%20liye%20kya%20banana%20hai%3F) |
| Dairy | [Kal kitna doodh mangana hai?](https://galla-lemon.vercel.app/app/?shop=dairy&ask=Kal%20kitna%20doodh%20mangana%20hai%3F) |
| Fruit and vegetables | [Tamatar ka bhav kya hai?](https://galla-lemon.vercel.app/app/?shop=fruitveg&ask=Tamatar%20ka%20bhav%20kya%20hai%3F) |
| General and variety store | [Balti kitni bachi hai?](https://galla-lemon.vercel.app/app/?shop=general&ask=Balti%20kitni%20bachi%20hai%3F) |

## A second phone

<p align="center"><img src="images/tour-phones.png" width="100%" alt="Three phones. The owner sees which phones have joined and can remove one. The helper's phone opens without the shop's money. Asked for today's sale, it says only the owner's phone shows that."></p>

With the optional [shop server](../server/README.md) a helper writes udhaar, deliveries and finished goods on their own
phone. Sale amounts, payments, cash and buying prices are not hidden on that phone. They are **never sent to it**. An
accountant's phone sees everything and changes nothing.

## Your own shop

1. Choose a language and what you sell.
2. Give the shop a name and tap **Open my shop**. The goods such shops sell most are on the list already, at usual prices. Or
   tap **Choose items first** to go through them, and through the days your suppliers come.
3. Carry over old dues by saying them: "Gupta ji ka 770 baaki hai".

A list from Excel, Tally or Vyapar comes in as a CSV file under **Shop > Bring in a list**.
[Data](DATA.md#bringing-in-what-you-have) has the headings it knows.

A new shop has no history, so the pace of each item starts from what is typical for that kind of shop, **labelled as
typical**. It is blended with the shop's own from the 14th day, and from the 28th only the shop's own counts.

## When it doesn't know

- **Two meanings are close:** it offers both as buttons, and remembers which one you meant for next time.
- **Two people could be meant:** it asks which. "B-204 wale" or "doosra" is a fine answer.
- **Goods it hasn't met:** it asks for the price and puts them on the list, or offers the nearest name.
- **It wrote the wrong thing:** say what is right. "Nahi, 150" or "udhaar nahi, jama" corrects the line that is waiting.
- **It can't help:** medicine, tax, loan and legal questions get a polite no, and the reason.
