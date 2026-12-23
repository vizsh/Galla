/* The backup file: one whole shop, as the phone keeps it. */
import { checkEntry, type ShopSeed } from "./ledger.ts";
import { PACKS } from "./packs/index.ts";

export const isBackup = (text: string) => /^\s*\{/.test(text);

/** The shop inside a backup file, or nothing if the file is something else. Damaged entries are left out. */
export function readBackup(text: string): ShopSeed | undefined {
  try {
    const seed = (JSON.parse(text) as { shop?: ShopSeed }).shop;
    if (!seed || !PACKS[seed.type] || typeof seed.id !== "string" || typeof seed.name !== "string" || !Array.isArray(seed.entries)) return undefined;
    return { ...seed, area: typeof seed.area === "string" ? seed.area : "", clock: seed.clock ?? { offsetDays: 0 }, entries: seed.entries.filter((e) => !checkEntry(e)) };
  } catch {
    return undefined;
  }
}
