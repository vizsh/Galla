/* What pops up when another phone, or the bank's messages, add something. A risky payment always does. */
import { personName, rupees, t } from "../brain/format.ts";
import { entryText } from "../brain/index.ts";
import { checkPayment } from "../brain/skills.ts";
import type { Entry } from "../data/ledger.ts";
import { send } from "../chat.ts";
import { leaveTo } from "../route.ts";
import { get, people, role } from "../store.ts";
import { onArrived, onSyncNews } from "../sync.ts";
import { showAlert, toast } from "./kit.tsx";
import { ui } from "./strings.ts";

const NEWS = { removed: "news_removed", unlinked: "news_unlinked", refused: "news_refused" } as const;

export function watchArrivals() {
  onSyncNews((n) => toast(ui(get().prefs.ui, NEWS[n]), undefined, 7000));
  onArrived((entries: Entry[]) => {
    const { shop, prefs, device } = get();
    if (!shop || role() === "accountant") return;
    const lang = prefs.ui;
    const paid = entries.flatMap((e) => (e.kind === "payment" ? (shop.payments.find((p) => p.id === e.id) ?? []) : []));
    const risky = paid.find((p) => checkPayment(shop, p).verdict.level !== "normal");
    if (risky) {
      // It stands in the conversation too, for whoever misses the alert.
      void send(t(lang, "f_check_amount", { amount: rupees(risky.amount) }), "tap", true);
      return showAlert(
        { risky: true, title: `${rupees(risky.amount)}: ${t(lang, checkPayment(shop, risky).verdict.level === "stop" ? "l_level_stop" : "l_level_check")}`, sub: risky.payer || risky.vpa, run: () => leaveTo("chat") },
        12_000,
      );
    }
    const last = paid.at(-1);
    if (last) {
      const c = shop.customers.find((x) => x.id === last.customerId);
      return showAlert({ title: `${rupees(last.amount)}, ${c ? personName(lang, c) : last.payer}`, sub: "UPI", run: () => leaveTo("khata/pay") });
    }
    const other = [...entries].reverse().find((e) => e.device !== device && !["decision", "phrase", "word", "undo", "item", "supplier"].includes(e.kind));
    const whose = other && people()[other.device];
    if (other) toast(`${whose ? `${whose}. ` : ""}${entryText(shop, lang, other)}`);
  });
}
