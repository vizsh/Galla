# Galla · landing page

The landing page for **Galla** (गल्ला), an AI assistant for kirana shops. It reads the UPI alerts, supplier bills, WhatsApp orders and khata a shop already has, and sends the owner three decisions on WhatsApp every morning. Galla is an entry in Bharat AI Launchpad 2027, in the Retail and Local Markets track.

The page is a static site with no backend, no analytics and no cookies. Every shop, person, phone number and amount on it is sample data, and the page says so.

## What's on the page

- **Hero:** yesterday's ledger, the three decisions as stamps, and the 8 AM WhatsApp briefing on a phone. Tap an underlined number in the phone to see the record it came from.
- **How it works:** pick a source (UPI alert, supplier bill, WhatsApp order, khata, closing voice note) to see the ledger record Galla writes from it and which khate it feeds.
- **One day:** five moments, from a bill photographed at 11:05 to the reminder at 8:02 the next morning, with a running total of the owner's work.
- **Four khate, each a small working tool** on a sample shop:
  - *Regulars*: the chance a household is still a regular (BG/NBD), with a draggable curve.
  - *Stock*: a Croston/SBA forecast and a reorder plan you can change.
  - *Raksha*: a payment check with rules a person can read.
  - *Orders and udhaar*: a Hinglish order reader that writes a packing list, and udhaar reminders.
- **Limits, the pilot plan, and back pages** for the jury and investors: market figures with sources, how the AI works, and how the pilot will be measured.

The tools run in the browser; their arithmetic is in `src/lib/models.ts`. In the product a language model reads the messages; on this page a small word list does, and the page says so.

## Stack

- [Vite 8](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com), with design tokens in `src/index.css`
- [Motion](https://motion.dev) for animation (it respects the visitor's reduced-motion setting)
- Two components from [React Bits](https://reactbits.dev): `CountUp` and `RotatingText`
- Self-hosted fonts from [Fontsource](https://fontsource.org): Anek Latin, Anek Devanagari, Kalam, Roboto

## Run it locally

You need Node 20.19 or newer; `.nvmrc` pins 22.

```sh
npm ci
npm run dev        # http://localhost:5173
```

```sh
npm run build      # type-checks, then writes the static site to dist/
npm run preview    # serves dist/ to check the production build
```

## Settings

| Variable | What it does |
|---|---|
| `VITE_GALLA_WHATSAPP` | The team's WhatsApp number, digits only with country code (for example `91` followed by the 10-digit number). Every "Start on WhatsApp" button opens a chat with a prefilled message. Left empty, the buttons scroll to the "Open a fresh page" section, which says the line isn't live yet. |
| `BASE_PATH` | Only for GitHub Pages project sites, for example `/Galla/`. Defaults to `/`. |

Copy `.env.example` to `.env.local` for local work, or set the variables in your host's dashboard. Vite bakes them in at build time, so rebuild after changing them. The build prints a warning when `VITE_GALLA_WHATSAPP` is missing.

## Deploy

The build output is plain static files in `dist/`, so any static host works.

**Vercel:** import the repository; `vercel.json` sets the install command, build command and output folder. Add `VITE_GALLA_WHATSAPP` under Project Settings > Environment Variables.

**Netlify:** import the repository; `netlify.toml` sets the build command, publish folder and Node version. Add `VITE_GALLA_WHATSAPP` under Site configuration > Environment variables.

**GitHub Pages:** in the repository's Settings > Pages, set the source to "GitHub Actions". Optionally add `VITE_GALLA_WHATSAPP` as a repository variable (Settings > Secrets and variables > Actions > Variables). Then run **Deploy to GitHub Pages** from the Actions tab. It runs only when started by hand and builds with the right base path for `https://<user>.github.io/<repo>/`.

**Any other host:** run `npm run build` and upload the contents of `dist/`.

On every push to `main` and on pull requests, the **Build check** workflow runs `npm ci` and `npm run build`.

## Editing the page

- **Words and sample data:** `src/content/copy.ts` holds the navigation, the ledger rows, the three decisions, the WhatsApp briefing, where each briefing number came from, the day's five moments, the market figures and their sources, and the roadmap. `src/content/tools.ts` holds the tools' sample shop: households, stock history, payments, the catalogue and its prices, and udhaar.
- **The models behind the tools:** `src/lib/models.ts` (BG/NBD, Croston/SBA, the payment rules, the order reader).
- **WhatsApp link and prefilled message:** `src/lib/cta.ts`.
- **Colours, type and spacing:** the `@theme` block at the top of `src/index.css`. Section and tool styles are in `src/styles/`.
- **Sections:** `src/components/Hero.tsx` and `src/components/sections/` (Story is the why, Pipeline is how it works, Day, Khate, Back).
- **The working tools:** `src/components/tools/`; `kit.tsx` has the shared controls and chart helpers.
- **The phone:** `src/components/Phone.tsx`.
- **Hand-drawn ink marks (circles, ticks, strike-throughs):** `src/components/Ink.tsx`.
- **More React Bits components:** `components.json` registers the React Bits catalogue, so `npx shadcn@latest add @react-bits/<Name>-TS-TW` pulls one in. Move it into `src/components/reactbits/` afterwards, and check that `motion` stays on its current major version.

Keep the page's rule: no invented customers, testimonials, pilot results, prices or logos. Market figures carry their source on the page.

## Project layout

```
public/              favicon.svg, robots.txt
src/
  main.tsx           fonts + app entry
  App.tsx            page order
  index.css          tokens, page frame, hero and phone styles
  styles/            tools.css (controls, charts, the four tools), sections.css
  content/           copy.ts (copy and sample data), tools.ts (the tools' sample shop)
  lib/               models.ts, WhatsApp link, source colours
  components/        binding (header), hero, phone, ink, state
    sections/        why, how it works, one day, four khate, limits, start, investors, fine print
    tools/           Regulars, Stock, Raksha, Orders, and their shared kit
    reactbits/       CountUp, RotatingText (with their licence)
```

## Credits and licences

- React Bits components (`src/components/reactbits/`) are by David Haz, used under MIT + Commons Clause; the licence is in `src/components/reactbits/LICENSE.md`. `CountUp` was changed to add Indian digit grouping, and `RotatingText` to fix its split and join strings.
- Motion: MIT. lucide-react: ISC.
- Anek Latin, Anek Devanagari, Kalam and Roboto: SIL Open Font License 1.1, through Fontsource.
- Galla is not affiliated with WhatsApp, Meta, NPCI or any UPI app. Product names in the samples belong to their owners.
