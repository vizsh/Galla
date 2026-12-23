/* Saving from a form or a button: write the entries, say it in one line, and offer the way back. */
import { t } from "../brain/format.ts";
import { entryText } from "../brain/respond.ts";
import type { Draft, Entry } from "../data/ledger.ts";
import { noteDown } from "../chat.ts";
import { current } from "../route.ts";
import { commit, get, role, undo } from "../store.ts";
import { toast } from "./kit.tsx";
import { ui } from "./strings.ts";

export function undoAndSay(ids: string[]) {
  const made = undo(ids);
  const lang = get().prefs.ui;
  toast(ui(lang, "undone"), { label: ui(lang, "undo"), run: () => undo(made.map((e) => e.id)) });
}

/** What was just saved, in the book's own words: "Maggi counted: 11 packets; Bread counted: 4; 3 more". */
function inWords(entries: Entry[]): string {
  const { shop, prefs } = get();
  if (!shop) return ui(prefs.ui, "saved");
  const lines = entries.slice(0, entries.length > 3 ? 2 : 3).map((e) => entryText(shop, prefs.ui, e)).filter(Boolean);
  if (entries.length > 3) lines.push(t(prefs.ui, "l_more", { n: entries.length - 2 }));
  return lines.join("; ") || ui(prefs.ui, "saved");
}

export function saveAndSay(drafts: Draft[], text?: string) {
  const entries = commit(drafts);
  const lang = get().prefs.ui;
  if (!entries.length && role() === "accountant") toast(ui(lang, "read_only"));
  if (!entries.length) return entries;
  const line = text ?? inWords(entries);
  noteDown(entries, line);
  // On the chat itself the line that was just added says it, with its own undo.
  if (current().tab !== "chat") toast(line, { label: ui(lang, "undo"), run: () => undoAndSay(entries.map((e) => e.id)) });
  return entries;
}
