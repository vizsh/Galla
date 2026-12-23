/* The first lines Galla offers under a day's jobs, and what the microphone suggests saying. Each is
   a line this very shop could use today, so tapping one always leads somewhere. A helper is offered
   what a helper may see, an accountant questions only: that login cannot write. */
import type { FullLang, ShopData } from "../data/types.ts";
import { personName, sayName, t } from "./format.ts";
import { owing } from "./skills.ts";

export function openers(s: ShopData, lang: FullLang, who: "owner" | "helper" | "accountant" = "owner"): string[] {
  const debtor = owing(s)[0];
  // An example reads best with a short name in it.
  const best = s.items.filter((i) => !i.service).sort((a, b) => b.rate * b.price - a.rate * a.price).slice(0, 12);
  const item = s.items.find((i) => i.id === "maggi") ?? best.find((i) => sayName(lang, i, s.items).length < 15) ?? best[0];
  const name = item && sayName(lang, item, s.items);
  const known = debtor && personName(lang, debtor);
  const lines =
    who === "helper"
      ? [name && t(lang, "f_price_item", { item: name }), t(lang, "f_low")]
      : who === "accountant"
        ? [t(lang, "f_sales_today"), t(lang, "f_expenses")]
        : [name && t(lang, "f_breath", { name: known ?? t(lang, "ex_name"), item: name }), t(lang, "f_change")];
  return [...lines, name && t(lang, "f_stock_item", { item: name }), known ? t(lang, "f_udhaar_of", { name: known }) : t(lang, "f_udhaar")].filter((x): x is string => !!x);
}
