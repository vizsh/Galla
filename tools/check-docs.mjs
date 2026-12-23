/* Checks the guides: every link, heading, picture and command they mention has to exist. Run with `npm run check:docs`.
   Addresses on other sites are not opened, so this works without a network. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SKIP = new Set(["node_modules", "dist", ".git", ".impeccable", ".vercel", ".netlify"]);
const guides = [];
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(f.name)) continue;
    const path = join(dir, f.name);
    if (f.isDirectory()) walk(path);
    else if (f.name.endsWith(".md")) guides.push(path);
  }
})(root);

/** What GitHub makes of a heading: "What isn't, and we know it" is #what-isnt-and-we-know-it. */
const slug = (h) =>
  h
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
const headings = new Map();
const anchors = (file) => {
  if (!headings.has(file)) {
    const seen = new Map();
    const all = new Set();
    for (const [, h] of readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "").matchAll(/^#{1,6} (.+)$/gm)) {
      const s = slug(h);
      const n = seen.get(s) ?? 0;
      seen.set(s, n + 1);
      all.add(n ? `${s}-${n}` : s);
    }
    headings.set(file, all);
  }
  return headings.get(file);
};

const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts;
const types = [...readFileSync(join(root, "src/app/data/packs/index.ts"), "utf8").match(/PACK_ORDER[^=]*= \[([^\]]*)\]/)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
const wrong = [];
const used = new Set();
let links = 0;
for (const file of guides) {
  const text = readFileSync(file, "utf8");
  const words = text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");
  const say = (what) => wrong.push(`${relative(root, file).replaceAll("\\", "/")}: ${what}`);
  for (const [, , target, html] of words.matchAll(/(\]\(([^)\s]+)\))|(?:src|srcset|href)="([^"]+)"/g)) {
    const to = target ?? html;
    links++;
    if (/^https?:/.test(to)) {
      const url = new URL(to);
      const said = url.searchParams.get("ask");
      if (said !== null && (said.length > 300 || !types.includes(url.searchParams.get("shop")))) say(`the app can't open ${to}`);
      continue;
    }
    if (/^mailto:/.test(to)) continue;
    const [path, anchor] = to.split("#");
    const at = path ? resolve(dirname(file), decodeURIComponent(path)) : file;
    if (!existsSync(at)) say(`nothing at ${to}`);
    else if (anchor && at.endsWith(".md") && !anchors(at).has(anchor)) say(`no heading for ${to}`);
    else if (statSync(at).isFile()) used.add(at);
  }
  for (const [, name] of text.matchAll(/npm run ([\w:-]+)/g)) if (!scripts[name]) say(`there is no "npm run ${name}"`);
  if (/\[\[/.test(words)) say("an unfinished [[link]]");
}
const pictures = join(root, "docs", "images");
for (const f of readdirSync(pictures)) if (!used.has(join(pictures, f))) wrong.push(`docs/images/${f}: no guide shows it`);

if (wrong.length) console.error(wrong.join("\n"));
console.log(wrong.length ? `\n${wrong.length} to put right.` : `${guides.length} guides, ${links} links and pictures, all in place.`);
process.exitCode = wrong.length ? 1 : 0;
