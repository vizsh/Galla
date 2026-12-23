/* Tables for the accountant: plain CSV that opens cleanly in Excel. Made on the phone or by the server, from the same figures. */
import type { ShopData } from "./types.ts";

export type Table = "sales" | "udhaar" | "payments" | "stock" | "expenses" | "dues" | "losses" | "staff";
export const TABLES: Table[] = ["sales", "udhaar", "dues", "payments", "expenses", "staff", "losses", "stock"];

const WHY = { broken: "Broken", spoilt: "Spoilt", expired: "Expired", stolen: "Stolen", home: "Taken home" };

type Cell = string | number | undefined;

function cell(v: Cell): string {
  if (v === undefined) return "";
  if (typeof v === "number") return String(Math.round(v * 100) / 100);
  // A name that starts like a formula would run as one in Excel.
  const x = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
}

function rows(s: ShopData, what: Table): Cell[][] {
  const person = (id?: string) => s.customers.find((c) => c.id === id)?.name;
  switch (what) {
    case "sales":
      return [
        ["Date", "UPI", "Cash", "Udhaar given", "Total", "Bills", "Cash counted at closing"],
        ...[...s.days, s.todayRec].map((d) => [d.date, d.upi, d.cash, d.credit, d.upi + d.cash + d.credit, d.bills, s.closed[d.date]]),
      ];
    case "udhaar": {
      const left: Record<string, number> = {};
      return [
        ["Date", "Customer", "Given", "Paid back", "Balance after", "Note"],
        ...s.credit.map((e) => {
          left[e.customerId] = (left[e.customerId] ?? 0) + e.amount;
          return [e.date, person(e.customerId) ?? e.customerId, e.amount > 0 ? e.amount : undefined, e.amount < 0 ? -e.amount : undefined, left[e.customerId], e.what];
        }),
      ];
    }
    case "payments":
      return [["Date", "Time", "Amount", "From", "UPI ID", "Bank reference", "Checked by owner"], ...s.payments.map((p) => [p.ts.slice(0, 10), p.ts.slice(11, 16), p.amount, person(p.customerId) ?? p.payer, p.vpa, p.ref ? `UPI ${p.ref}` : "", p.checked ? "Yes" : ""])];
    case "expenses":
      return [["Date", "Spent on", "Amount", "For"], ...s.expenses.map((e) => [e.date, e.what, e.amount, e.home ? "Home" : "Shop"])];
    case "dues": {
      const left: Record<string, number> = {};
      return [
        ["Date", "Supplier", "Bill", "Paid", "Balance after", "Pay by"],
        ...s.dues.map((e) => {
          left[e.supplierId] = (left[e.supplierId] ?? 0) + e.amount;
          return [e.date, s.suppliers.find((x) => x.id === e.supplierId)?.name ?? e.supplierId, e.amount > 0 ? e.amount : undefined, e.amount < 0 ? -e.amount : undefined, left[e.supplierId], e.due];
        }),
      ];
    }
    case "staff":
      return [["Date", "Name", "Advance", "Salary", "Days off"], ...s.staff.map((e) => [e.date, e.name, e.pay === "salary" ? undefined : e.amount, e.pay === "salary" ? e.amount : undefined, e.leave])];
    case "losses":
      return [
        ["Date", "Item", "Quantity", "Unit", "What happened", "Cost"],
        ...s.losses.map((e) => {
          const i = s.byId[e.itemId];
          return [e.date, i?.name ?? e.itemId, e.qty, i?.unit, WHY[e.why], i ? i.cost * e.qty : undefined];
        }),
      ];
    case "stock":
      return [
        ["Item", "Unit", "On shelf", "How we know", "Selling price", "Buying price", "Supplier"],
        ...s.items
          .filter((i) => !i.service)
          .map((i) => {
            const k = s.stockInfo[i.id];
            return [i.name, i.unit, k?.known ? (s.stock[i.id] ?? 0) : undefined, !k?.known ? "Not counted yet" : k.estimated ? `Estimated from ${k.asOf ?? "last count"}` : `Counted ${k.asOf ?? ""}`.trim(), i.price, i.cost, s.suppliers.find((x) => x.id === i.supplier)?.name];
          }),
      ];
  }
}

/** The mark at the start tells Excel the file is UTF-8, so Hindi names survive. */
export const toCsv = (s: ShopData, what: Table) => `\ufeff${rows(s, what).map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
