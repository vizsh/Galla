/* Writes the service worker that lets the app open with no signal. It needs the finished file names, so it runs
   after the build. The landing page and the shop's server calls are left alone. */
import type { Plugin } from "vite";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WORKER = (version: string, base: string, files: string[]) => `/* Galla: opens without internet. Written by the build. */
const NAME = "galla-${version}";
const FILES = ${JSON.stringify(files)};
const HOME = "${base}app/";
self.addEventListener("install", (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      // The copy before this one stays: a tab that is still open may ask for its files.
      const old = (await caches.keys()).filter((k) => k.startsWith("galla-") && k !== NAME);
      await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  ),
);
const keep = async (req, res) => {
  if (res.ok && res.type === "basic") (await caches.open(NAME)).put(req, res.clone());
  return res;
};
self.addEventListener("fetch", (e) => {
  const { request: req } = e;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || /\\/(v1|health)(\\/|$)/.test(url.pathname)) return;
  if (req.mode === "navigate") {
    if (url.searchParams.get("embed")) return;
    // The newest page if the network answers soon, else the one from last time.
    const saved = () => caches.match(HOME);
    e.respondWith(
      new Promise((done) => {
        const late = setTimeout(async () => { const s = await saved(); if (s) done(s); }, 2500);
        fetch(req).then((res) => keep(HOME, res)).then(done, async () => done((await saved()) || Response.error())).finally(() => clearTimeout(late));
      }),
    );
    return;
  }
  // Built files carry their content in their name, so the kept copy is always right.
  if (url.pathname.startsWith("${base}assets/") || url.pathname.startsWith(HOME)) e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(req, res))));
});
`;

export function offline(base: string): Plugin {
  return {
    name: "galla-offline",
    apply: "build",
    // Once everything is on the disk: some parts named during the build are folded away before the end.
    writeBundle(out, bundle) {
      const dir = out.dir!;
      const start = Object.values(bundle).find((x) => x.type === "chunk" && x.isEntry && x.facadeModuleId?.replace(/\\/g, "/").endsWith("app/index.html"));
      const need = new Set<string>();
      // Everything the app can ask for: its own code, the parts it loads later, and their styles.
      const walk = (name: string) => {
        const c = bundle[name];
        if (!c || need.has(name)) return;
        need.add(name);
        if (c.type !== "chunk") return;
        for (const n of [...c.imports, ...c.dynamicImports]) walk(n);
        const css = (c as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss;
        for (const n of css ?? []) walk(n);
      };
      if (start) walk(start.fileName);
      const text = readFileSync(join(dir, "app/index.html"), "utf8");
      for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) if (m[1].startsWith(`${base}assets/`)) walk(m[1].slice(base.length));
      // The everyday scripts are there from the start; the others are kept the first time they are used.
      for (const name of Object.keys(bundle)) if (/anek-(?:latin-latin|devanagari-devanagari|devanagari-latin)-wght-normal.*\.woff2$/.test(name)) need.add(name);
      // One missing file would stop the whole copy from being kept.
      const files = [...need, "app/manifest.webmanifest", "app/icon-192.png", "favicon.svg"].filter((f) => existsSync(join(dir, f))).sort().map((f) => base + f);
      files.unshift(`${base}app/`);
      const version = createHash("sha256").update(files.join()).update(text).digest("hex").slice(0, 10);
      writeFileSync(join(dir, "app/sw.js"), WORKER(version, base, files));
    },
  };
}
