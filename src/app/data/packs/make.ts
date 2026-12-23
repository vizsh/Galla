/* Parsers for the knowledge-pack tables. Each pack is written as pipe-separated rows,
   so a person can read and correct a catalogue without touching code. */
import type { Customer, CustomerKind, FullLang, Item, Supplier, SupplierKind, UnitId } from "../types.ts";

const list = (s: string | undefined) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const rows = (table: string) =>
  table
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("|").map((f) => f.trim()));

/**
 * id | name | unit | price | category | supplier | units/day | case | aliases | hi/mr/gu | group | flags
 * flags: "svc" for a service, "m=0.97" to override the cost ratio.
 */
export function parseItems(table: string, margin: number): Item[] {
  return rows(table).map((f) => {
    const [id, name, unit, price, cat, supplier, rate, caseSize, aliases, local, group, flags = ""] = f;
    const fl = list(flags);
    const m = fl.find((x) => x.startsWith("m="));
    const ratio = m ? Number(m.slice(2)) : margin;
    const item: Item = {
      id,
      name,
      unit: unit as UnitId,
      price: Number(price),
      cost: Math.round(Number(price) * ratio * 100) / 100,
      cat,
      supplier,
      rate: Number(rate),
      caseSize: Math.max(1, Number(caseSize) || 1),
      aliases: list(aliases),
    };
    if (local) {
      const [hi, mr, gu] = local.split("/").map((x) => x.trim());
      item.local = { hi: hi || undefined, mr: mr || undefined, gu: gu || undefined };
    }
    if (group) item.group = group;
    if (fl.includes("svc")) item.service = true;
    return item;
  });
}

/** id | name | Devanagari name | visit days (0 = Sunday) | kind | aliases */
export function parseSuppliers(table: string): Supplier[] {
  return rows(table).map(([id, name, deva, days, kind, aliases]) => ({
    id,
    name,
    deva,
    days: list(days).map(Number),
    kind: kind as SupplierKind,
    aliases: list(aliases),
  }));
}

/** id | name | Devanagari name | kind | spend/visit | gap days | usual items | credit y/n | lapsed days | UPI handle */
export function parseCustomers(table: string): Customer[] {
  return rows(table).map(([id, name, deva, kind, spend, gap, usual, credit, lapsed, vpa]) => ({
    id,
    name,
    deva,
    kind: kind as CustomerKind,
    spend: Number(spend),
    gap: Number(gap),
    usual: (usual ?? "").split(/\s+/).filter(Boolean),
    credit: credit === "y",
    lapsedDays: Number(lapsed) || 0,
    vpa,
  }));
}

/** key | en | hi | hinglish | mr | gu */
export function parseLabels(table: string): Record<string, Record<FullLang, string>> {
  const out: Record<string, Record<FullLang, string>> = {};
  for (const [key, en, hi, hinglish, mr, gu] of rows(table)) out[key] = { en, hi, hinglish, mr, gu };
  return out;
}

/** group | words */
export function parseGroups(table: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, words] of rows(table)) out[key] = list(words);
  return out;
}
