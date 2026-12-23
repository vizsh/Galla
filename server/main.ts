/* Starts the shop's server: `npm run server`. Everything it keeps sits in one folder. */
// Shops are in India whatever clock this computer keeps, and "today" must be theirs.
process.env.TZ = "Asia/Kolkata";

import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { createServer, type RequestListener } from "node:http";
import { createServer as createTls } from "node:https";
import { networkInterfaces } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createApp } from "./app.ts";
import { openDb } from "./db.ts";

const { values: arg } = parseArgs({
  options: {
    port: { type: "string", default: process.env.PORT ?? "8787" },
    /** Let other phones on the same Wi-Fi reach it. Without this, only this computer can. */
    lan: { type: "boolean", default: false },
    data: { type: "string", default: fileURLToPath(new URL("./data/", import.meta.url)) },
    /** Hourly copies go here. Point it at another disk or a synced folder. */
    backup: { type: "string" },
    /** Websites, besides this computer's own, that may talk to it. Repeat for more. */
    allow: { type: "string", multiple: true, default: [] },
    cert: { type: "string" },
    key: { type: "string" },
    quiet: { type: "boolean", default: false },
  },
});

const LETTERS = "ACDEFGHJKLMNPQRTUVWXY34679";
const setupCode = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
const say = (x: string) => console.log(x);

const folder = resolve(arg.data!);
mkdirSync(folder, { recursive: true });
const db = openDb(join(folder, "galla.db"));
const site = fileURLToPath(new URL("../dist", import.meta.url));

const secure = !!(arg.cert && arg.key);
let running = Number(arg.port);
/** This computer's addresses on the shop's Wi-Fi. Ones made up by other software come last. */
const reach = (): string[] => {
  if (!arg.lan) return [];
  const made = (name: string) => Number(/vEthernet|VirtualBox|VMware|WSL|docker|Tailscale|ZeroTier|br-/i.test(name));
  return Object.entries(networkInterfaces())
    .sort(([a], [b]) => made(a) - made(b))
    .flatMap(([, x]) => (x ?? []).filter((i) => i.family === "IPv4" && !i.internal).map((i) => `${secure ? "https" : "http"}://${i.address}:${running}`));
};

const app = createApp(db, { setupCode, reach, site: existsSync(site) ? site : undefined, origins: arg.allow, log: arg.quiet ? undefined : say });
const listen: RequestListener = (req, res) => void app.handle(req, res);
const server = secure ? createTls({ cert: readFileSync(arg.cert!), key: readFileSync(arg.key!) }, listen) : createServer(listen);
server.headersTimeout = 10_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 40_000;

/* ───────── a copy every hour that something changed ───────── */

const copies = resolve(arg.backup ?? join(folder, "backup"));
const holds = (file: string) => {
  const c = new DatabaseSync(file, { readOnly: true });
  try {
    return (c.prepare("SELECT count(*) AS n FROM entry").get() as { n: number }).n;
  } finally {
    c.close();
  }
};
let copied = -1;
function backup() {
  const changes = (db.prepare("SELECT coalesce(sum(last_n), 0) + (SELECT count(*) FROM device) + (SELECT count(*) FROM audit) AS n FROM shop").get() as { n: number }).n;
  if (changes === copied) return;
  mkdirSync(copies, { recursive: true });
  const stamp = new Date().toLocaleString("sv-SE").replace(/[^\d]/g, "").slice(0, 10);
  const file = join(copies, `galla-${stamp}.db`);
  // Finished first, then put in place: a power cut in the middle can't cost the copy that was there.
  const fresh = join(copies, "unfinished.db");
  rmSync(fresh, { force: true });
  db.prepare("VACUUM INTO ?").run(fresh);
  // When an older copy was put back, this hour's may hold more than the server does now. Then it stays, under another name.
  const before = join(copies, `galla-${stamp}-before.db`);
  if (existsSync(file) && !existsSync(before) && holds(file) > holds(fresh)) renameSync(file, before);
  renameSync(fresh, file);
  copied = changes;
  // Keep the last 24 copies, then one a day for 14 days.
  const all = readdirSync(copies).filter((f) => /^galla-\d{10}(-before)?\.db$/.test(f)).sort().reverse();
  const days = new Set<string>();
  all.forEach((f, i) => {
    const day = f.slice(6, 14);
    const first = !days.has(day);
    days.add(day);
    if (i >= 24 && (!first || days.size > 14)) rmSync(join(copies, f), { force: true });
  });
}
const safely = (what: string, f: () => void) => () => {
  try {
    f();
  } catch (e) {
    say(`! ${what} failed: ${(e as Error).message}`);
  }
};
const hourly = safely("The hourly copy", backup);
const daily = safely("The daily tidy-up", app.tidy);
setInterval(hourly, 3_600_000).unref();
setInterval(daily, 86_400_000).unref();

/* ───────── start and stop ───────── */

const port = Number(arg.port);
server.on("error", (e: NodeJS.ErrnoException) => {
  say(e.code === "EADDRINUSE" ? `Port ${port} is already in use. Is Galla's server already running? Or choose another with --port.` : `! ${e.message}`);
  process.exit(1);
});
server.listen(port, arg.lan ? "0.0.0.0" : "127.0.0.1", () => {
  running = (server.address() as { port: number }).port;
  say("");
  say("  Galla server is running");
  say(`  On this computer:   ${secure ? "https" : "http"}://localhost:${running}`);
  for (const at of reach()) say(`  On the same Wi-Fi:  ${at}`);
  if (!arg.lan) say("  Other phones:       not yet. Start with --lan to let them in.");
  say(`  Setup code:         ${setupCode.slice(0, 4)} ${setupCode.slice(4)}   (type it on the owner's phone: Shop > Backup and other phones)`);
  say(`  Records:            ${join(folder, "galla.db")} (${Math.round(statSync(join(folder, "galla.db")).size / 1024)} KB)`);
  if (!existsSync(site)) say("  The app itself isn't built yet, so only the server's calls work here. Run: npm run build");
  if (arg.lan && !secure) say("  Voice needs a secure address (https) on phones. See server/README.md.");
  say("");
  hourly();
  daily();
});

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  app.stop();
  server.close(() => {
    hourly();
    db.close();
    process.exit(0);
  });
  setTimeout(() => server.closeAllConnections(), 500).unref();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
// Windows has no such signals for a program run by another one, so process managers send this instead.
process.on("message", (m) => m === "shutdown" && stop());
