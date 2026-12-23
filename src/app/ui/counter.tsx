/* Two panels for busy moments: adding up a bill at the counter, and a supplier's bill. */
import { useMemo, useState } from "react";
import { dateText, itemName, personName, rupees, supplierName, t, unitWord } from "../brain/format.ts";
import { dueOf, itemSales, owing, rangeOf, rateOf } from "../brain/skills.ts";
import { notesFor } from "../brain/sums.ts";
import { addDays } from "../data/dates.ts";
import type { Item, ShopData } from "../data/types.ts";
import { closeSheet } from "../route.ts";
import { useRole, useShop } from "../store.ts";
import { Cash } from "./Answer.tsx";
import type { SheetProps } from "./Sheets.tsx";
import { CloseSign, EraseSign } from "./icons.tsx";
import { Find, Keypad, Seg, Sheet, useWords } from "./kit.tsx";
import { saveAndSay } from "./save.ts";

/** What crosses the counter most often stands first. */
function useFast(s: ShopData): Item[] {
  return useMemo(() => {
    const sold = new Map(itemSales(s, rangeOf(s, { cue: "last_week" }), s.items.map((i) => i.id)).map((x) => [x.item.id, x.qty]));
    return s.items.filter((i) => i.price > 0).sort((a, b) => (sold.get(b.id) ?? 0) + rateOf(s, b.id) - (sold.get(a.id) ?? 0) - rateOf(s, a.id));
  }, [s]);
}

const tidy = (n: number) => Math.round(n * 100) / 100;

/** Tap the goods, say what was handed over, read off the change. Nothing is saved unless it goes on udhaar. */
export function BillSheet({ open }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const fast = useFast(shop);
  const [n, setN] = useState<Record<string, number>>({});
  const [loose, setLoose] = useState<number[]>([]);
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const [given, setGiven] = useState(0);
  const [who, setWho] = useState(false);
  const canWrite = useRole() !== "accountant";

  const lines = Object.entries(n).filter(([, v]) => v > 0);
  const total = tidy(lines.reduce((a, [id, v]) => a + v * shop.byId[id].price, 0) + loose.reduce((a, v) => a + v, 0));
  const find = q.trim().toLowerCase();
  const shown = (find ? fast.filter((i) => [i.name, ...i.aliases, ...Object.values(i.local ?? {})].some((x) => x?.toLowerCase().includes(find))) : fast).slice(0, find ? 24 : 15);
  const add = (i: Item, by = i.unit === "kg" || i.unit === "l" ? 0.5 : 1) => setN({ ...n, [i.id]: Math.max(0, tidy((n[i.id] ?? 0) + by)) });
  const change = tidy(given - total);
  const people = useMemo(() => {
    const due = owing(shop);
    const ids = new Set(due.map((a) => a.id));
    return [...due.map((a) => shop.customers.find((c) => c.id === a.id)!).filter(Boolean), ...shop.customers.filter((c) => !ids.has(c.id)).sort((a, b) => Number(b.credit) - Number(a.credit))];
  }, [shop]);
  const clear = () => {
    setN({});
    setLoose([]);
    setTyped("");
    setGiven(0);
    setWho(false);
  };
  const onKhata = (id: string) => {
    const c = people.find((x) => x.id === id)!;
    const bal = (owing(shop).find((a) => a.id === id)?.balance ?? 0) + total;
    saveAndSay([{ kind: "credit", data: { customerId: id, amount: total, items: lines.length ? lines.map(([k]) => k) : undefined } }], t(lang, "udhaar_add_done", { name: personName(lang, c), balance: rupees(bal) }));
    closeSheet();
  };

  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("q_bill")}
      className="bill"
      foot={
        <div className="bill-foot">
          <p className="bill-total">
            <span className="soft">{t(lang, "l_total")}</span>
            <span className="num">{rupees(total)}</span>
          </p>
          {total > 0 && !who && (
            <div className="bill-gave" role="group" aria-label={t(lang, "l_they_gave")}>
              <span className="small soft">{t(lang, "l_they_gave")}</span>
              {[10, 20, 50, 100, 200, 500].filter((x) => x > total || x * 5 > total).slice(-4).map((x) => (
                <button key={x} type="button" className="cash-n num" data-note={x} onClick={() => setGiven(given + x)} aria-label={`+ ₹${x}`}>
                  {x}
                </button>
              ))}
            </div>
          )}
          {given > 0 && !who && (
            <div className="bill-change" role="status">
              <p className={change < 0 ? "t-warn" : "t-good"}>
                <span>
                  {t(lang, change < 0 ? "l_short" : "l_give_back")} <b className="num">{rupees(Math.abs(change))}</b>
                  <span className="soft num"> ({rupees(given)})</span>
                </span>
                <button type="button" className="icon-b" onClick={() => setGiven(0)} aria-label={w("undo")}>
                  <EraseSign size={24} />
                </button>
              </p>
              {change > 0 && <Cash notes={notesFor(change)} />}
            </div>
          )}
          {who && (
            <div className="chip-row bill-who">
              {people.slice(0, 10).map((c) => (
                <button key={c.id} type="button" className="chip" onClick={() => onKhata(c.id)}>
                  {personName(lang, c)}
                </button>
              ))}
            </div>
          )}
          <div className="b-row b-row-fill">
            <button type="button" className={`b ${given && change >= 0 ? "b-main" : ""}`} disabled={!total} onClick={clear}>
              {w("next_customer")}
            </button>
            {canWrite && (
              <button type="button" className={`b ${who || (given && change >= 0) ? "" : "b-main"}`} aria-expanded={who} disabled={!total} onClick={() => setWho(!who)}>
                {w("on_udhaar")}
              </button>
            )}
          </div>
        </div>
      }
    >
      {(lines.length > 0 || loose.length > 0) && (
        <div className="card">
          {lines.map(([id, v]) => {
            const i = shop.byId[id];
            const by = i.unit === "kg" || i.unit === "l" ? 0.5 : 1;
            return (
              <div key={id} className="row row-tight bill-line">
                <span className="row-main row-title">{itemName(lang, i)}</span>
                <span className="stepper">
                  <button type="button" onClick={() => add(i, -by)} aria-label={`${itemName(lang, i)} −${by}`}>
                    −
                  </button>
                  <b className="num">{v}</b>
                  <button type="button" onClick={() => add(i, by)} aria-label={`${itemName(lang, i)} +${by}`}>
                    +
                  </button>
                </span>
                <span className="row-end">{rupees(tidy(v * i.price))}</span>
              </div>
            );
          })}
          {loose.map((v, k) => (
            <button key={k} type="button" className="row row-tight" aria-label={`${w("remove")}: ${rupees(v)}`} onClick={() => setLoose(loose.filter((_, x) => x !== k))}>
              <span className="row-main row-title">{w("loose_goods")}</span>
              <span className="row-end">{rupees(v)}</span>
              <CloseSign size={16} />
            </button>
          ))}
        </div>
      )}
      <Find value={q} onChange={setQ} />
      <div className="goods">
        {shown.map((i) => (
          <button key={i.id} type="button" className="good" data-on={!!n[i.id] || undefined} onClick={() => add(i)}>
            <span>{itemName(lang, i)}</span>
            <small className="num">
              {rupees(i.price)}
              {(i.unit === "kg" || i.unit === "l") && `/${unitWord(lang, i)}`}
            </small>
            {!!n[i.id] && <b className="num">× {n[i.id]}</b>}
          </button>
        ))}
      </div>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!Number(typed)) return;
          setLoose([...loose, Number(typed)]);
          setTyped("");
        }}
      >
        <input className="inp num" inputMode="decimal" placeholder={`${w("loose_goods")} (₹)`} aria-label={w("loose_goods")} value={typed} onChange={(e) => setTyped(e.target.value.replace(/[^\d.]/g, "").slice(0, 7))} />
        <button type="submit" className="b" disabled={!Number(typed)}>
          {w("add")}
        </button>
      </form>
    </Sheet>
  );
}

/** A supplier's bill taken on credit, or money paid against it. */
export function OweSheet({ open, args }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [sup, setSup] = useState(args[0] ?? "");
  const [paid, setPaid] = useState(args[1] === "paid");
  const [amount, setAmount] = useState("");
  const [days, setDays] = useState(15);
  const n = Number(amount);
  const list = useMemo(() => [...shop.suppliers].sort((a, b) => (dueOf(shop, b.id)?.balance ?? 0) - (dueOf(shop, a.id)?.balance ?? 0)), [shop]);
  const s = list.find((x) => x.id === sup);
  const bal = dueOf(shop, sup)?.balance ?? 0;
  const next = dueOf(shop, sup)?.next;
  const save = () => {
    const name = supplierName(lang, s!);
    const left = Math.max(0, bal + (paid ? -n : n));
    saveAndSay([{ kind: "owe", data: { supplierId: sup, amount: paid ? -n : n, due: paid || !days ? undefined : addDays(shop.today, days) } }], paid && !left ? t(lang, "owe_pay_clear", { supplier: name }) : t(lang, paid ? "owe_pay_done" : "owe_add_done", { supplier: name, balance: rupees(left) }));
    closeSheet();
  };
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={t(lang, "src_dues")}
      foot={
        <button type="button" className="b b-main b-wide" disabled={!n || !s} onClick={save}>
          {n && s ? `${w(paid ? "i_paid" : "new_bill")}: ${supplierName(lang, s)}, ${rupees(n)}` : w("save")}
        </button>
      }
    >
      <Seg
        label={t(lang, "src_dues")}
        value={paid ? "paid" : "bill"}
        onChange={(v) => setPaid(v === "paid")}
        options={[
          { id: "bill", text: w("new_bill") },
          { id: "paid", text: w("i_paid") },
        ]}
      />
      <div>
        <p className="small soft label">{w("from_whom")}</p>
        <div className="chip-row">
          {list.map((x) => {
            const b = dueOf(shop, x.id)?.balance ?? 0;
            return (
              <button key={x.id} type="button" className="chip" aria-pressed={sup === x.id} onClick={() => setSup(x.id)}>
                {supplierName(lang, x)}
                {b > 0 && <span className="num chip-price">{rupees(b)}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {s && <Keypad label={w("amount")} value={amount} onChange={setAmount} />}
      {s && paid && bal > 0 && (
        <div className="chip-row">
          {[...new Set([next?.amount, bal])].filter(Boolean).map((x) => (
            <button key={x} type="button" className="chip num" onClick={() => setAmount(String(Math.round(x!)))}>
              {rupees(x!)}
            </button>
          ))}
        </div>
      )}
      {s && !paid && (
        <div>
          <p className="small soft label">{w("pay_by")}</p>
          <div className="chip-row">
            {[7, 15, 30, 0].map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>
                {d ? dateText(lang, addDays(shop.today, d)) : t(lang, "l_anytime")}
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}
