/* The plain parts of a web server: reading a request safely, answering it, and handing out the app's files. */
import { createReadStream, existsSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join, normalize, sep } from "node:path";

/** Said back to the phone as `{error, say}`. Anything else that goes wrong is a 500 with no details. */
export class Refuse extends Error {
  status: number;
  code: string;
  wait?: number;
  constructor(status: number, code: string, say: string, wait?: number) {
    super(say);
    this.status = status;
    this.code = code;
    this.wait = wait;
  }
}

const BODY_LIMIT = 4_000_000;

export async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) throw new Refuse(415, "not_json", "Send JSON.");
  if (Number(req.headers["content-length"] ?? 0) > BODY_LIMIT) throw new Refuse(413, "too_big", "That is too much to send at once.");
  const parts: Buffer[] = [];
  let size = 0;
  for await (const c of req as AsyncIterable<Buffer>) {
    size += c.length;
    if (size > BODY_LIMIT) throw new Refuse(413, "too_big", "That is too much to send at once.");
    parts.push(c);
  }
  try {
    const x = JSON.parse(Buffer.concat(parts).toString("utf8")) as unknown;
    if (x && typeof x === "object" && !Array.isArray(x)) return x as Record<string, unknown>;
  } catch {
    /* falls through */
  }
  throw new Refuse(400, "bad_json", "That isn't valid JSON.");
}

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(text), "cache-control": "no-store" });
  res.end(text);
}

export function sendFile(res: ServerResponse, name: string, type: string, text: string) {
  res.writeHead(200, { "content-type": `${type}; charset=utf-8`, "content-length": Buffer.byteLength(text), "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" });
  res.end(text);
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json",
};

/** The built website, so a phone on the shop's Wi-Fi needs nothing but this one address. */
export function sendSite(res: ServerResponse, root: string, path: string, head: boolean): boolean {
  let clean: string;
  try {
    clean = normalize(decodeURIComponent(path));
  } catch {
    return false;
  }
  let file = join(root, clean);
  if (clean.includes("\0") || (file !== root && !file.startsWith(root + sep))) return false;
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith("/")) {
      res.writeHead(308, { location: `${path}/` });
      res.end();
      return true;
    }
    file = join(file, "index.html");
  }
  if (!existsSync(file) || !statSync(file).isFile()) return false;
  const type = TYPES[extname(file).toLowerCase()];
  if (!type) return false;
  res.writeHead(200, {
    "content-type": type,
    "content-length": statSync(file).size,
    // Files under /assets/ carry a fingerprint in their name, so they never go stale.
    "cache-control": clean.includes(`${sep}assets${sep}`) ? "public, max-age=31536000, immutable" : "no-cache",
    "referrer-policy": "no-referrer",
  });
  if (head) res.end();
  else createReadStream(file).pipe(res);
  return true;
}

/** Counts per key in a sliding window: for wrong codes and for phones that ask too often. */
export class Limit {
  private hits = new Map<string, number[]>();
  private max: number;
  private ms: number;
  constructor(max: number, ms: number) {
    this.max = max;
    this.ms = ms;
  }
  private recent(key: string, now: number) {
    const xs = (this.hits.get(key) ?? []).filter((t) => now - t < this.ms);
    if (xs.length) this.hits.set(key, xs);
    else this.hits.delete(key);
    return xs;
  }
  /** Seconds to wait, or 0 when it's fine to go on. */
  wait(key: string, now = Date.now()): number {
    const xs = this.recent(key, now);
    return xs.length >= this.max ? Math.ceil((xs[xs.length - this.max] + this.ms - now) / 1000) : 0;
  }
  hit(key: string, now = Date.now()) {
    if (this.hits.size > 5000) for (const k of [...this.hits.keys()]) this.recent(k, now);
    this.hits.set(key, [...this.recent(key, now), now]);
  }
  clear(key: string) {
    this.hits.delete(key);
  }
}
