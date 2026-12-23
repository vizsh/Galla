/* Things that happen to a shop during the day, on demand, so a visitor can see what Galla does with them.
   Sample shops only. Everything here is made up. */
import { personName, rupees, supplierName, t } from "../brain/format.ts";
import { nextVisit, reorderFor } from "../brain/skills.ts";
import { hhmm } from "../data/generate.ts";
import type { ShopData } from "../data/types.ts";
import { askGalla, send } from "../chat.ts";
import { closeSheet, current, leaveTo, openSheet } from "../route.ts";
import { commit, get, openSample, setClock, useStore } from "../store.ts";
import type { SheetProps } from "./Sheets.tsx";
import { Sheet, showAlert, toast, useWords } from "./kit.tsx";

const pickOne = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const stamp = (s: ShopData) => `${s.today}T${hhmm(s.hour)}`;

/** Alerts wait until the panel is out of the way. */
const afterClose = (f: () => void) => {
  const open = !!current().sheet;
  if (open) closeSheet();
  window.setTimeout(f, open ? 420 : 0);
};

function regularPays() {
  const s = get().shop!;
  const lang = get().prefs.ui;
  const c = pickOne(s.customers.filter((x) => x.vpa && !x.lapsedDays)) ?? s.customers[0];
  const amount = Math.max(10, Math.round((c.spend * (0.6 + Math.random() * 0.8)) / 5) * 5);
  commit([{ kind: "payment", data: { ts: stamp(s), amount, payer: c.name, vpa: c.vpa, customerId: c.id, newPayer: false, demo: true } }], "system");
  showAlert({ title: `${rupees(amount)}, ${personName(lang, c)}`, sub: "UPI", run: () => leaveTo("khata/pay") });
}

function riskyPayment() {
  const s = get().shop!;
  const lang = get().prefs.ui;
  const amount = 4800;
  commit([{ kind: "payment", data: { ts: stamp(s), amount, payer: "Unknown", vpa: "98xxxxxx27@okhdfcbank", newPayer: true, cashBack: true, demo: true } }], "system");
  void send(t(lang, "f_check_amount", { amount: rupees(amount) }), "tap", true);
  showAlert(
    { risky: true, title: t(lang, "d_payment_title", { amount: rupees(amount) }), sub: t(lang, "pay_reason_cash_hit"), run: () => leaveTo("chat") },
    10_000,
  );
}

function stockistComes() {
  const s = get().shop!;
  const lang = get().prefs.ui;
  const r = s.suppliers
    .map((x) => reorderFor(s, x.id))
    .filter((x) => x && x.lines.length > 0)
    .sort((a, b) => Math.min(b!.lines.length, 4) - Math.min(a!.lines.length, 4) || nextVisit(s, a!.visit.supplier).inDays - nextVisit(s, b!.visit.supplier).inDays)[0];
  if (!r) return toast(t(lang, "stock_low_none"));
  const lines = r.lines.slice(0, 8).map((l) => ({ itemId: l.item.id, qty: l.units, cost: Math.round(l.cost) }));
  const total = lines.reduce((a, l) => a + l.cost, 0);
  const sup = r.visit.supplier;
  commit([{ kind: "delivery", data: { supplierId: sup.id, billNo: `${1000 + Math.floor(Math.random() * 9000)}`, lines, total, demo: true } }], "system");
  showAlert({ title: t(lang, "e_delivery", { supplier: supplierName(lang, sup), amount: rupees(total) }), sub: t(lang, "reorder", { supplier: supplierName(lang, sup), when: "", count: lines.length, total: rupees(total) }).split(":").pop()!.trim(), run: () => openSheet("history") });
}

/** An order the way people really type one: short words, no brands, one thing the shop may not keep. */
export function orderText(s: ShopData): string {
  const things = s.items.filter((i) => !i.service && i.unit !== "kg" && i.aliases[0] && /^[a-z ]+$/i.test(i.aliases[0])).sort((a, b) => b.rate - a.rate).slice(0, 14);
  const loose = s.items.filter((i) => i.unit === "kg" && i.aliases[0]).sort((a, b) => b.rate - a.rate).slice(0, 5);
  const out: string[] = [];
  const take = [...things].sort(() => Math.random() - 0.5).slice(0, loose.length ? 3 : 4);
  take.forEach((i, k) => out.push(`${k + 1} ${i.aliases[0]}`));
  if (loose.length) out.push(`${1 + Math.floor(Math.random() * 2)} kilo ${pickOne(loose).aliases[0]}`);
  return `bhaiya ${out.join(", ")} bhej do`;
}

function orderArrives() {
  const s = get().shop!;
  const text = orderText(s);
  showAlert({ title: "WhatsApp", sub: text, run: () => askGalla(text) }, 9000);
}

export function EventsList({ inline }: { inline?: boolean }) {
  const { w } = useWords();
  const type = useStore((s) => s.seed?.type);
  const list = [
    { text: w("ev_pay"), run: () => afterClose(regularPays) },
    { text: w("ev_risky"), run: () => afterClose(riskyPayment) },
    { text: w("ev_bill"), run: () => afterClose(stockistComes) },
    { text: w("ev_order"), run: () => afterClose(orderArrives) },
    {
      text: w("ev_tomorrow"),
      run: () => {
        setClock({ offsetDays: (get().seed?.clock.offsetDays ?? 0) + 1, hour: 8 });
        leaveTo("chat");
      },
    },
    {
      text: w("ev_reset"),
      run: () => {
        if (type) openSample(type, true);
        leaveTo("chat");
      },
    },
  ];
  return (
    <div className={inline ? "card events" : "card"}>
      {list.map((e) => (
        <button key={e.text} type="button" className="row row-do" onClick={e.run}>
          <span className="row-main row-title">{e.text}</span>
        </button>
      ))}
    </div>
  );
}

export function EventsSheet({ open }: SheetProps) {
  const { w } = useWords();
  return (
    <Sheet open={open} onClose={closeSheet} title={w("try_it")}>
      <p className="soft">{w("try_sub")}</p>
      <EventsList />
    </Sheet>
  );
}
