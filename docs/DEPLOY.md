# Deploying

The landing page and the app are plain files. After `npm run build` they are in `dist/`, and any web host can serve them. The
[shop server](../server/README.md) is separate and optional.

- [Vercel](#vercel)
- [Netlify](#netlify)
- [GitHub Pages](#github-pages)
- [Your own computer](#your-own-computer)
- [Settings](#settings)
- [After every release](#after-every-release)
- [Things that need https](#things-that-need-https)

## Vercel

Import the repository. `vercel.json` has the build command, the folder and the cache rules, so there is nothing to fill in. Every push to
`main` then goes live by itself.

## Netlify

Import the repository. `netlify.toml` has the settings.

## GitHub Pages

1. In **Settings > Pages**, choose **GitHub Actions** as the source.
2. In the **Actions** tab, open **Deploy to GitHub Pages** and choose **Run workflow**.

It runs only when somebody starts it. The site then lives under `/Galla/`, and the workflow sets `BASE_PATH` for that.

## Your own computer

```sh
npm run build
npm run server
```

The server hands out the app as well, at the address it prints. With `--lan`, phones on the same Wi-Fi can open it.
[Its guide](../server/README.md) has the options, certificates and copies.

To look at the built site without the server: `npm run preview`.

## Settings

Both are optional, and are written into the files when they are built. Put them in `.env.local` or in your host's settings.

| Name | What it does |
| --- | --- |
| `VITE_GALLA_WHATSAPP` | A WhatsApp number, digits only, with the country code. Adds a "Talk to us on WhatsApp" link to the landing page. Empty means no link |
| `BASE_PATH` | For a site that lives in a folder, such as `/Galla/`. Default `/` |

There are no keys and no secrets. Whatever is in these settings is visible to everybody who opens the page.

## After every release

1. Open `/` and `/app/`. Both should answer.
2. Say one sentence: `/app/?shop=kirana&ask=Kal kya mangana hai?`
3. Open the app once more **with the internet switched off**.
4. Open it on a phone that had the version before. It should show the new one by the second opening, with its records in place.

An open tab keeps running the version it started with. The new one is fetched in the background, and one older copy is kept, so that a tab
that is still open doesn't lose its files.

## Things that need https

- **The microphone.** Browsers give it only to pages on `https://` or `localhost`.
- **Opening without internet,** for the same reason.
- **A server on the shop's Wi-Fi** therefore needs a certificate the phones trust, or voice and offline opening won't work through it.

The optional local AI is found on `localhost`. For a page on another address, Ollama has to be told to trust that address, through its
`OLLAMA_ORIGINS` setting.
