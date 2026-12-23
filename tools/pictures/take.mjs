/* Takes every picture in docs/images from the built app, so they never show something the app doesn't do.

     npm run build
     npm i --no-save playwright-core && npx playwright-core install chromium-headless-shell
     node tools/pictures/take.mjs                 all of them
     node tools/pictures/take.mjs a-day demo      only these

   The moving picture also needs ffmpeg. The two phones of a helper and an owner need Node 22, for the shop's server. */
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright-core");
const root = fileURLToPath(new URL("../../", import.meta.url));
const out = join(root, "docs", "images");
const work = mkdtempSync(join(tmpdir(), "galla-pictures-"));
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);
mkdirSync(join(work, "raw"), { recursive: true });
mkdirSync(out, { recursive: true });

/* The built site, the studio page, the fonts and the raw screens, from one address. */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(req.url.split("?")[0]));
  const from = /^[\\/](node_modules|tools)[\\/]/.test(path) ? root : /^[\\/]raw[\\/]/.test(path) ? work : join(root, "dist");
  let file = join(from, path);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const site = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });

const EVENING = "2026-12-23T21:35:00+05:30";
const DAY = "Aaj galle mein 8400 hai, Sharma ji 250 udhaar, Maggi khatam, light bill 900 diya, Raju ko 500 advance";
const phone = async (scale = 2) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, locale: "en-IN", timezoneId: "Asia/Kolkata", reducedMotion: "reduce", userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36" });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.clock.setFixedTime(new Date(EVENING));
  return page;
};
const tell = async (page, text) => {
  const box = page.locator(".composer textarea");
  await box.waitFor();
  await box.fill(text);
  await box.press("Enter");
  await page.waitForTimeout(1800);
};
const keep = async (page, name) => {
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(work, "raw", `${name}.png`) });
};

/* One screen each: where to open the app, and what is said to it. */
const SCREENS = {
  morning: ["#/chat"],
  bill: ["#/chat", "HUL se 20 Surf aaye 2500 ke, 1000 diye, baaki 5 tarikh ko"],
  breath: ["#/chat", DAY],
  saved: ["#/chat", DAY, "haan"],
  part: ["#/chat", "Patel bhai ka kitna baaki hai?", "Sharma ji ne 500 ka saamaan liya, 200 diye, baaki udhaar"],
  ask: ["#/chat", "Surf kitna bacha hai?", "20 Maggi 10 Surf aaye 3400 ke"],
  profit: ["#/chat", "Aaj kitna kamaya?"],
  trick: ["#/chat", "Usne galti se 5000 bheja, wapas maang raha hai", "UPI PIN maang raha hai", "5000 ka payment sahi hai?"],
  order: ["#/chat", "Kal kya mangana hai?"],
  hi: ["#/chat", "आज की सेल कितनी हुई?", "शर्मा जी को 250 उधार, मैगी खत्म"],
  mr: ["#/chat", "आजची विक्री किती झाली?", "शर्मा जींना 250 उधार, मॅगी संपली"],
  gu: ["#/chat", "આજનું વેચાણ કેટલું થયું?", "શર્માજીને 250 ઉધાર, મેગી ખલાસ"],
  voice: ["#/chat/~voice"],
  khata: ["#/khata/udhaar"],
  person: ["#/khata/udhaar/~who/patel"],
  owe: ["#/khata/owe"],
  stock: ["#/khata/stock"],
};
const screen = async (name) => {
  const page = await phone();
  const shop = name === "medical" || name === "hardware" ? name : "kirana";
  const [hash, ...says] = SCREENS[name] ?? ["#/chat"];
  await page.goto(`${site}/app/?${name === "start" ? "start=1" : `shop=${shop}`}${name === "start" ? "" : hash}`);
  await page.waitForTimeout(1700);
  if (["hi", "mr", "gu"].includes(name)) {
    // The whole phone in that language, not only the answer.
    await page.evaluate(() => (location.hash = "#/shop/language"));
    await page.locator(".langs button", { has: page.locator(`[lang="${name}"]`) }).first().tap();
    await page.evaluate(() => (location.hash = "#/chat"));
    await page.waitForTimeout(500);
  }
  if (name === "start") {
    await page.getByRole("button", { name: "English", exact: true }).tap();
    await page.waitForTimeout(700);
  }
  for (const line of name === "history" ? ["Sharma ji 250 udhaar, Maggi khatam", "haan", "HUL ko 5000 diye", "haan"] : says) await tell(page, line);
  if (name === "history") {
    await page.evaluate(() => (location.hash = "#/shop/~history"));
    await page.waitForTimeout(900);
  }
  await keep(page, name);
  await page.context().close();
};

/* The owner's phone and the helper's, joined through a real shop server that is thrown away afterwards. */
const twoPhones = async () => {
  const port = 8797;
  // The server lives in the same evening as the phones.
  const evening = `const D = Date, by = ${Date.parse(EVENING)} - D.now(); globalThis.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + by); } static now() { return D.now() + by; } };`;
  const shop = spawn(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(evening)}`, "--disable-warning=ExperimentalWarning", join(root, "server", "main.ts"), "--port", String(port), "--data", join(work, "shop")], { cwd: root });
  let log = "";
  shop.stdout.on("data", (d) => (log += d));
  shop.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 80 && !/Setup code/.test(log); i++) await new Promise((r) => setTimeout(r, 100));
  const setup = /Setup code:\s+(\w{4}) (\w{4})/.exec(log);
  if (!setup) throw new Error(`The shop server didn't start: ${log.slice(0, 300)}`);
  const app = `http://localhost:${port}/app/`;
  const begin = async () => {
    const page = await phone();
    await page.goto(`${app}?start=1`);
    await page.getByRole("button", { name: "English", exact: true }).tap();
    await page.waitForTimeout(700);
    return page;
  };
  const go = async (page, hash) => {
    await page.goto(app + hash);
    await page.waitForTimeout(700);
  };
  const owner = await begin();
  await owner.locator(".start-body .card .row").first().tap();
  await owner.waitForTimeout(400);
  await owner.locator("#name-form input").first().fill("Sharma Kirana");
  await owner.locator("#name-form").evaluate((f) => f.requestSubmit());
  await owner.waitForTimeout(700);
  await owner.locator(".chat .bar").waitFor();
  for (const line of ["Gupta ji ko 340 udhaar", "haan", "aaj galle mein 8400 hai", "haan"]) await tell(owner, line);
  await go(owner, "#/shop/backup");
  const form = owner.locator(".start-form input");
  await form.nth(0).fill(`localhost:${port}`);
  await form.nth(1).fill(setup[1] + setup[2]);
  await owner.locator(".start-form button[type=submit]").tap();
  await owner.locator(".seg button", { hasText: "Helper" }).waitFor();
  await owner.locator(".seg button", { hasText: "Helper" }).tap();
  await owner.getByRole("button", { name: "Show a code" }).tap();
  await owner.locator(".code-out").waitFor();
  const code = (await owner.locator(".code-out .num").innerText()).replace(/\D/g, "");

  const helper = await begin();
  await helper.locator(".row", { hasText: "Join a shop with a code" }).tap();
  await helper.waitForTimeout(600);
  const joining = helper.locator(".start-form input");
  await joining.nth(0).fill(`localhost:${port}`);
  await joining.nth(1).fill(code);
  await joining.nth(2).fill("Raju");
  await helper.locator(".start-form button[type=submit]").tap();
  await helper.locator(".chat .bar").waitFor();
  await helper.waitForTimeout(1200);
  await keep(helper, "helper-home");
  for (const line of ["Aaj ki sale kitni hui?", "Flat 302 ko 120 udhaar"]) await tell(helper, line);
  await keep(helper, "helper-talk");
  await go(owner, "#/shop/backup");
  await owner.waitForTimeout(900);
  await keep(owner, "owner-phones");
  await owner.context().close();
  await helper.context().close();
  shop.stdin.end();
  shop.kill();
};

/* The studio lays the screens out. One set serves GitHub's light and dark pages alike. */
const studio = async (name) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
  const page = await context.newPage();
  await page.goto(`${site}/tools/pictures/studio.html?pic=${name}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".panel").screenshot({ path: join(out, `${name}.png`), omitBackground: true });
  await context.close();
  console.log(`docs/images/${name}.png`);
};

const STRIPS = {
  banner: ["breath"],
  "a-day": ["morning", "bill", "breath"],
  "tour-udhaar": ["part", "khata", "person"],
  "tour-suppliers": ["ask", "owe", "order"],
  "tour-answers": ["profit", "trick", "stock"],
  "tour-trust": ["voice", "saved", "history"],
  "tour-languages": ["hi", "mr", "gu"],
  "tour-shops": ["start", "medical", "hardware"],
};
for (const [name, screens] of Object.entries(STRIPS).filter(([n]) => wanted(n))) {
  await Promise.all(screens.map(screen));
  await studio(name);
}
if (wanted("tour-phones")) {
  await twoPhones();
  await studio("tour-phones");
}
if (wanted("how-it-works")) await studio("how-it-works");

/* The moving picture: the same phone, filmed one step at a time. */
if (wanted("demo")) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 720 }, deviceScaleFactor: 1.5, locale: "en-IN", timezoneId: "Asia/Kolkata" });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(EVENING));
  await page.goto(`${site}/tools/pictures/studio.html?pic=demo`);
  await page.waitForTimeout(3200);
  const app = page.frames().find((f) => f.url().includes("/app/"));
  const box = app.locator(".composer textarea");
  const list = [];
  const film = async (seconds) => {
    const file = join(work, `f${String(list.length).padStart(4, "0")}.png`);
    await page.screenshot({ path: file });
    list.push([file, seconds]);
  };
  const caption = (h, p) => page.evaluate(([a, b]) => window.caption(a, b), [h, p]);
  const type = async (text) => {
    await box.focus();
    for (let i = 4; i < text.length + 4; i += 4) {
      await box.fill(text.slice(0, i));
      await film(0.07);
    }
    await film(0.5);
    await box.press("Enter");
  };
  const settle = async (hold) => {
    for (let i = 0; i < 12; i++) await film(0.07);
    await page.waitForTimeout(1200);
    await film(hold);
  };
  await caption("Say the whole day in one breath", "Shutter half down, five things still in your head.");
  await film(1.2);
  await type(DAY);
  await settle(0.4);
  await caption("Check it", "Five lines, read back. Nothing is written yet.");
  await film(3);
  await caption("“Haan”", "One tap writes all five. One tap takes them back.");
  await film(0.8);
  await app.getByRole("button", { name: "Sab 5 likh do" }).click();
  await settle(2.6);
  await caption("Then ask", "The answer comes from what you told it.");
  await type("Aaj kitna kharcha hua?");
  await settle(3.4);
  await context.close();
  const listFile = join(work, "frames.txt");
  writeFileSync(listFile, [...list, list.at(-1)].map(([f, s]) => `file '${f.replaceAll("\\", "/")}'\nduration ${s}`).join("\n"));
  const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-vf", "split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", "-fps_mode", "vfr", join(out, "demo.gif")], { stdio: "inherit" });
  console.log(made.status === 0 ? `docs/images/demo.gif (${list.length} frames)` : "ffmpeg is needed for the moving picture");
}

await browser.close();
server.close();
server.closeAllConnections();
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
