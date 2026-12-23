import type { Plugin } from "vite";
import { HERO } from "./src/content/hero.ts";

/** Puts the headline into the landing page's own HTML, so it can be read before any script has arrived.
    React then draws the same thing in the same place. */
export const shell = (base: string): Plugin => ({
  name: "galla-shell",
  transformIndexHtml: (html) =>
    html.replace(
      "<!--shell-->",
      `<header class="nav"><div class="nav-in"><a class="mark" href="#top"><b>Galla</b><span lang="hi">गल्ला</span></a></div></header>` +
        `<main><section class="hero"><div class="wrap hero-in"><div class="hero-copy"><h1>${HERO.title}</h1><p class="hero-hi" lang="hi">${HERO.hindi}</p>` +
        `<p class="hero-lede">${HERO.lede}</p><div class="hero-actions"><a class="btn btn-red" href="${base}app/">Open the app</a></div></div></div></section></main>`,
    ),
});
