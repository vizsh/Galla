/* The server's records: one SQLite file. The same tables fit Postgres when one machine is no longer enough. */
import { DatabaseSync } from "node:sqlite";
import type { ShopTypeId } from "../src/app/data/types.ts";

export type ServerRole = "owner" | "helper" | "accountant" | "alerts";
export type ShopRow = { id: string; type: ShopTypeId; name: string; area: string; seed: number; start: string; sample: number; clock: string; last_n: number; created_at: string };
export type DeviceRow = { id: string; shop_id: string; phone: string; role: ServerRole; name: string; created_at: string; last_seen: string | null; removed_at: string | null };
export type InboxRow = { id: string; shop_id: string; source: string; got_at: string; body: string; status: "read" | "review" | "done" | "ignored"; note: string };

/** Each step runs once, in order. Never edit one that has shipped: add another. */
const STEPS: string[] = [
  `CREATE TABLE shop (
     id TEXT PRIMARY KEY,
     type TEXT NOT NULL,
     name TEXT NOT NULL,
     area TEXT NOT NULL,
     seed INTEGER NOT NULL,
     start TEXT NOT NULL,
     sample INTEGER NOT NULL,
     clock TEXT NOT NULL,
     last_n INTEGER NOT NULL DEFAULT 0,  -- how many entries this shop has been given numbers for
     created_at TEXT NOT NULL
   ) STRICT;

   CREATE TABLE device (
     id TEXT PRIMARY KEY,
     shop_id TEXT NOT NULL REFERENCES shop(id) ON DELETE CASCADE,
     phone TEXT NOT NULL,                -- the name the phone signs its entries with
     role TEXT NOT NULL CHECK (role IN ('owner', 'helper', 'accountant', 'alerts')),
     name TEXT NOT NULL,
     token_hash TEXT NOT NULL UNIQUE,    -- the token itself is never kept
     created_at TEXT NOT NULL,
     last_seen TEXT,
     removed_at TEXT
   ) STRICT;
   CREATE INDEX device_by_shop ON device (shop_id);

   CREATE TABLE pair_code (
     code_hash TEXT PRIMARY KEY,
     shop_id TEXT NOT NULL REFERENCES shop(id) ON DELETE CASCADE,
     role TEXT NOT NULL,
     expires_at TEXT NOT NULL
   ) STRICT;

   -- Numbered per shop while saving, so a phone that has read up to n has missed nothing.
   CREATE TABLE entry (
     shop_id TEXT NOT NULL REFERENCES shop(id) ON DELETE CASCADE,
     n INTEGER NOT NULL,
     id TEXT NOT NULL,
     device_id TEXT NOT NULL,
     phone TEXT NOT NULL,
     by TEXT NOT NULL,
     at TEXT NOT NULL,
     day TEXT NOT NULL,
     kind TEXT NOT NULL,
     data TEXT NOT NULL,
     got_at TEXT NOT NULL,
     PRIMARY KEY (shop_id, n),
     UNIQUE (shop_id, id)
   ) STRICT, WITHOUT ROWID;

   -- The rule "add, never change" is kept by the database itself, not by good manners.
   CREATE TRIGGER entry_is_never_changed BEFORE UPDATE ON entry
     BEGIN SELECT RAISE(ABORT, 'entries are never changed'); END;
   CREATE TRIGGER entry_leaves_only_with_its_shop BEFORE DELETE ON entry
     WHEN EXISTS (SELECT 1 FROM shop WHERE id = OLD.shop_id)
     BEGIN SELECT RAISE(ABORT, 'entries are never deleted'); END;

   CREATE TABLE inbox (
     id TEXT PRIMARY KEY,
     shop_id TEXT NOT NULL REFERENCES shop(id) ON DELETE CASCADE,
     source TEXT NOT NULL,
     got_at TEXT NOT NULL,
     body TEXT NOT NULL,                 -- emptied 30 days after it is dealt with
     status TEXT NOT NULL CHECK (status IN ('read', 'review', 'done', 'ignored')),
     note TEXT NOT NULL DEFAULT ''
   ) STRICT;
   CREATE INDEX inbox_by_shop ON inbox (shop_id, status);

   -- Who looked or changed. It outlives the shop, so it holds ids only, never names or amounts.
   CREATE TABLE audit (
     at TEXT NOT NULL,
     shop_id TEXT NOT NULL,
     device_id TEXT NOT NULL,
     action TEXT NOT NULL,
     detail TEXT NOT NULL DEFAULT ''
   ) STRICT;
   CREATE INDEX audit_by_shop ON audit (shop_id, at);

   -- Logins of deleted shops, so those phones can be told to clear their copy.
   CREATE TABLE gone (token_hash TEXT PRIMARY KEY, at TEXT NOT NULL) STRICT;`,
];

export function openDb(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON;");
  const have = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  if (have > STEPS.length) throw new Error("This data file was made by a newer Galla server.");
  for (let i = have; i < STEPS.length; i++) atOnce(db, () => db.exec(`${STEPS[i]} PRAGMA user_version = ${i + 1};`));
  return db;
}

/** All of it is saved, or none of it. */
export function atOnce<T>(db: DatabaseSync, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const x = work();
    db.exec("COMMIT");
    return x;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
