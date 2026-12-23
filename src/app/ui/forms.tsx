/* Writing things down by hand, for when talking aloud isn't an option: big targets, few steps. */
import { useMemo, useState } from "react";
import { itemName, personName, qty, rupees, supplierName, t } from "../brain/format.ts";
import { accountOf, itemSales, nextVisit, owing, rangeOf, rateOf, reorderFor } from "../brain/skills.ts";
import type { Draft } from "../data/ledger.ts";
import type { Item, ShopData, UnitId } from "../data/types.ts";
import { closeSheet } from "../route.ts";
import { useRole, useShop } from "../store.ts";
import type { SheetProps } from "./Sheets.tsx";
import { Find, Keypad, Seg, Sheet, Stepper, useWords } from "./kit.tsx";
import { saveAndSay } from "./save.ts";

const has = (text: string, q: string) => text.toLowerCase().includes(q.trim().toLowerCase());
const itemHas = (it: Item, q: string) => has(it.name, q) || it.aliases.some((a) => has(a, q)) || Object.values(it.local ?? {}).some((x) => x && has(x, q));

/** Best earners first: they are what gets counted and delivered most. For "what ran out?", what was close to it comes before them. */
function useItems(s: ShopData, q: string, ranOut = false): Item[] {
  const order = useMemo(() => {
    const sold = new Map(itemSales(s, rangeOf(s, { cue: "last_week" }), s.items.map((i) => i.id)).map((x) => [x.item.id, x.revenue]));
    const worth = (i: Item) => (sold.get(i.id) ?? 0) + rateOf(s, i.id) * i.price;
    const days = (i: Item) => {
      const rate = rateOf(s, i.id);
      const d = ranOut && s.stockInfo[i.id]?.known && rate > 0 ? (s.stock[i.id] ?? 0) / rate : 9;
      return d < 3 ? d : 9;
    };
    return s.items.filter((i) => !i.service).sort((a, b) => days(a) - days(b) || worth(b) - worth(a));
  }, [s]);
  return q.trim() ? order.filter((i) => itemHas(i, q)) : order;
}

/* ───────── udhaar ───────── */

export function UdhaarSheet({ open, args }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [who, setWho] = useState(args[0] ?? "");
  const [back, setBack] = useState(args[1] === "back");
  const [amount, setAmount] = useState("");
  const [q, setQ] = useState("");
  const [newName, setNewName] = useState("");

  const people = useMemo(() => {
    const due = owing(shop);
    const ids = new Set(due.map((a) => a.id));
    const rest = shop.customers.filter((c) => !ids.has(c.id)).sort((a, b) => Number(b.credit) - Number(a.credit));
    return [...due.map((a) => shop.customers.find((c) => c.id === a.id)!).filter(Boolean), ...rest];
  }, [shop]);
  const list = (q.trim() ? people.filter((c) => has(c.name, q) || has(c.deva, q) || c.aliases?.some((a) => has(a, q))) : people).slice(0, q ? 12 : 8);
  const exact = people.some((c) => c.name.toLowerCase() === q.trim().toLowerCase());
  const c = shop.customers.find((x) => x.id === who);
  const name = c ? personName(lang, c) : newName;
  const owes = who ? (accountOf(shop, who)?.balance ?? 0) : 0;
  const n = Number(amount);

  const save = () => {
    const id = who || `c-${Date.now().toString(36)}`;
    const drafts: Draft[] = [];
    if (!who) drafts.push({ kind: "customer", data: { customerId: id, name: newName, deva: /[\u0900-\u097f]/.test(newName) ? newName : undefined } });
    drafts.push({ kind: "credit", data: { customerId: id, amount: back ? -n : n } });
    const left = owes + (back ? -n : n);
    saveAndSay(drafts, left < 0 ? t(lang, "udhaar_adv_done", { name, amount: rupees(-left) }) : back && left === 0 ? t(lang, "udhaar_pay_clear", { name }) : t(lang, back ? "udhaar_pay_done" : "udhaar_add_done", { name, balance: rupees(left) }));
    closeSheet();
  };

  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w(back ? "q_paid" : "q_udhaar")}
      foot={
        <button type="button" className="b b-main b-wide" disabled={!n || !name} onClick={save}>
          {n && name ? `${back ? w("got_paid") : w("give_udhaar")}: ${name}, ${rupees(n)}` : w("save")}
        </button>
      }
    >
      <Seg
        label={w("q_udhaar")}
        value={back ? "back" : "give"}
        onChange={(v) => setBack(v === "back")}
        options={[
          { id: "give", text: w("give_udhaar") },
          { id: "back", text: w("got_paid") },
        ]}
      />
      {name ? (
        <button
          type="button"
          className="row picked"
          onClick={() => {
            setWho("");
            setNewName("");
          }}
        >
          <span className="row-main">
            <span className="row-title">{name}</span>
            <span className="row-sub">{owes > 0 ? `${t(lang, "l_owes")} ${rupees(owes)}` : owes < 0 ? `${t(lang, "l_advance")} ${rupees(-owes)}` : newName ? w("new_person") : t(lang, "udhaar_none", { name })}</span>
          </span>
          <span className="link-b">{w("change")}</span>
        </button>
      ) : (
        <>
          <Find value={q} onChange={setQ} />
          <div className="chip-row">
            {list.map((p) => {
              const b = accountOf(shop, p.id)?.balance ?? 0;
              return (
                <button key={p.id} type="button" className="chip" onClick={() => setWho(p.id)}>
                  {personName(lang, p)}
                  {b > 0 && <span className="soft num">{rupees(b)}</span>}
                </button>
              );
            })}
            {q.trim().length > 1 && !exact && (
              <button type="button" className="chip" onClick={() => setNewName(q.trim().slice(0, 40))}>
                + {q.trim()}
              </button>
            )}
          </div>
        </>
      )}
      {name && <Keypad label={w("amount")} value={amount} onChange={setAmount} />}
      {name && back && owes > 0 && (
        <button type="button" className="b" onClick={() => setAmount(String(Math.round(owes)))}>
          {rupees(owes)}
        </button>
      )}
    </Sheet>
  );
}

/* ───────── sold out ───────── */

export function SoldOutSheet({ open }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [q, setQ] = useState("");
  const [on, setOn] = useState<string[]>([]);
  const items = useItems(shop, q, true).filter((i) => !shop.stockInfo[i.id]?.known || (shop.stock[i.id] ?? 0) > 0);
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("what_ran_out")}
      foot={
        <button
          type="button"
          className="b b-main b-wide"
          disabled={!on.length}
          onClick={() => {
            saveAndSay(on.map((id) => ({ kind: "soldout", data: { itemId: id, was: shop.stock[id] ?? 0 } })));
            closeSheet();
          }}
        >
          {w("mark_out")} {on.length > 0 && `(${on.length})`}
        </button>
      }
    >
      <Find value={q} onChange={setQ} />
      <div className="chip-row">
        {items.slice(0, q ? 40 : 24).map((i) => (
          <button key={i.id} type="button" className="chip" aria-pressed={on.includes(i.id)} onClick={() => setOn(on.includes(i.id) ? on.filter((x) => x !== i.id) : [...on, i.id])}>
            {itemName(lang, i)}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/* ───────── stock came, or the shelf was counted ───────── */

export function CameSheet({ open, args }: SheetProps) {
  const counting = args[0] === "count";
  const shop = useShop();
  const { lang, w } = useWords();
  const sups = useMemo(() => shop.suppliers.filter((s) => shop.items.some((i) => i.supplier === s.id)).sort((a, b) => nextVisit(shop, a).inDays - nextVisit(shop, b).inDays), [shop]);
  const [sup, setSup] = useState("");
  const [q, setQ] = useState("");
  const [n, setN] = useState<Record<string, number>>({});
  const all = useItems(shop, q);
  const helper = useRole() === "helper";
  /** What was filled in for them stands first, and stays there while they change it. */
  const [top, setTop] = useState<string[]>([]);
  const items = (counting || q ? all : all.filter((i) => i.supplier === sup).sort((a, b) => Number(top.includes(b.id)) - Number(top.includes(a.id)))).slice(0, counting && !q ? 12 : 40);
  const picked = Object.entries(n).filter(([, v]) => v > 0 || counting);
  const worth = picked.reduce((a, [id, v]) => a + Math.round(v * shop.byId[id].cost), 0);
  const suggested = useMemo(() => (sup && !counting ? (reorderFor(shop, sup)?.lines ?? []) : []), [shop, sup, counting]);
  const fill = (lines: [string, number][]) => {
    setN(Object.fromEntries(lines));
    setTop(lines.map(([id]) => id));
  };

  const save = () => {
    if (counting) saveAndSay(picked.map(([itemId, v]) => ({ kind: "count", data: { itemId, qty: v, was: shop.stock[itemId] ?? 0 } })));
    else {
      const lines = picked.map(([itemId, v]) => ({ itemId, qty: v, cost: Math.round(v * shop.byId[itemId].cost) }));
      const total = lines.reduce((a, l) => a + l.cost, 0);
      const s = shop.suppliers.find((x) => x.id === sup);
      saveAndSay(s ? [{ kind: "delivery", data: { supplierId: sup, billNo: "", lines, total } }] : lines.map((l) => ({ kind: "purchase", data: { itemId: l.itemId, qty: l.qty } })));
    }
    closeSheet();
  };

  const plan = (id: string) => shop.planned.filter((p) => p.itemId === id).reduce((a, p) => a + p.qty, 0);
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={counting ? w("set_count") : w("q_came")}
      foot={
        <button type="button" className="b b-main b-wide" disabled={!picked.length} onClick={save}>
          {w("save")} {picked.length > 0 && `(${picked.length})`}
        </button>
      }
    >
      {!counting && (
        <div>
          <p className="small soft label">{w("from_whom")}</p>
          <div className="chip-row">
            {sups.map((s) => (
              <button
                key={s.id}
                type="button"
                className="chip"
                aria-pressed={sup === s.id}
                onClick={() => {
                  setSup(s.id);
                  // An approved order is most likely what came.
                  fill(shop.items.filter((i) => i.supplier === s.id && plan(i.id) > 0).map((i) => [i.id, plan(i.id)]));
                }}
              >
                {supplierName(lang, s)}
              </button>
            ))}
          </div>
        </div>
      )}
      {!picked.length && suggested.length > 0 && (
        <button type="button" className="b b-wide" onClick={() => fill(suggested.map((l) => [l.item.id, l.units]))}>
          {w("fill_order", { n: suggested.length })}
        </button>
      )}
      {!counting && !helper && worth > 0 && (
        <p className="num" role="status">
          {w("bill_sum", { a: rupees(worth) })}
        </p>
      )}
      {(counting || sup) && <Find value={q} onChange={setQ} />}
      {(counting || sup || q) && (
        <div className="card">
          {items.map((i) => (
            <div key={i.id} className="row row-step">
              <div className="row-main">
                <p className="row-title">{itemName(lang, i)}</p>
                <p className="row-sub">{shop.stockInfo[i.id]?.known ? `${t(lang, "l_on_shelf")} ${qty(lang, i, shop.stock[i.id] ?? 0)}` : t(lang, `unit_${i.unit}`)}</p>
              </div>
              <Stepper label={itemName(lang, i)} value={counting ? n[i.id] : (n[i.id] ?? 0)} from={Math.round(shop.stock[i.id] ?? 0)} step={counting ? 1 : Math.max(1, i.unit === "kg" ? 5 : Math.min(i.caseSize, 12))} onChange={(v) => setN({ ...n, [i.id]: v })} />
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/* ───────── closing the day ───────── */

export function CloseDaySheet({ open }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [cash, setCash] = useState("");
  const [on, setOn] = useState<string[]>([]);
  const items = useItems(shop, "", true).filter((i) => !shop.stockInfo[i.id]?.known || (shop.stock[i.id] ?? 0) > 0);
  const { upi, credit } = shop.todayRec;
  const total = upi + credit + Number(cash);
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("q_close")}
      foot={
        <button
          type="button"
          className="b b-main b-wide"
          disabled={!cash}
          onClick={() => {
            saveAndSay(
              [{ kind: "close", data: { cash: Number(cash) } }, ...on.map((id) => ({ kind: "soldout", data: { itemId: id, was: shop.stock[id] ?? 0 } }) as Draft)],
              t(lang, "close_done", { total: rupees(total) }),
            );
            closeSheet();
          }}
        >
          {cash ? `${w("save")}: ${rupees(total)}` : w("save")}
        </button>
      }
    >
      <p className="h2 centre">{w("cash_box")}</p>
      <Keypad label={w("cash_box")} value={cash} onChange={setCash} />
      <p className="small soft centre num">
        UPI {rupees(upi)} + {t(lang, "l_credit")} {rupees(credit)} + {t(lang, "l_cash")} {rupees(Number(cash))}
      </p>
      <div>
        <p className="small soft label">{w("what_ran_out")}</p>
        <div className="chip-row">
          {items.slice(0, 10).map((i) => (
            <button key={i.id} type="button" className="chip" aria-pressed={on.includes(i.id)} onClick={() => setOn(on.includes(i.id) ? on.filter((x) => x !== i.id) : [...on, i.id])}>
              {itemName(lang, i)}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

/* ───────── a new item ───────── */

const UNITS: UnitId[] = ["pc", "pack", "kg", "l", "box", "bottle", "dozen", "strip", "set", "m"];

export function AddItemSheet({ open, args }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [name, setName] = useState(args[0] ?? "");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [rate, setRate] = useState(1);
  const [stock, setStock] = useState(0);
  const [unit, setUnit] = useState<UnitId>("pc");
  const [sup, setSup] = useState("");
  const save = () => {
    const id = `own-${Date.now().toString(36)}`;
    const it: Item = { id, name: name.trim(), aliases: [], unit, cat: Object.keys(shop.pack.cats).at(-1)!, price: Number(price), cost: Number(cost) || Math.round(Number(price) * 85) / 100, costKnown: Number(cost) > 0 || undefined, supplier: sup, caseSize: 1, rate, custom: true };
    saveAndSay([{ kind: "item", data: it }, ...(stock > 0 ? [{ kind: "count", data: { itemId: id, qty: stock, was: 0 } } as Draft] : [])], t(lang, "e_item", { item: it.name }));
    closeSheet();
  };
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("add_item")}
      foot={
        <button type="button" className="b b-main b-wide" disabled={name.trim().length < 2 || !Number(price)} onClick={save}>
          {w("save")}
        </button>
      }
    >
      <label className="field">
        <span>{w("item_name")}</span>
        <input className="inp" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="two">
        <label className="field">
          <span>{w("sells_at")} (₹)</span>
          <input className="inp num" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} />
        </label>
        <label className="field">
          <span>{w("buys_at")} (₹)</span>
          <input className="inp num" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d.]/g, ""))} />
        </label>
      </div>
      <div className="chip-row">
        {UNITS.map((u) => (
          <button key={u} type="button" className="chip" aria-pressed={unit === u} onClick={() => setUnit(u)}>
            {t(lang, `unit_${u}`)}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="row row-step">
          <p className="row-main row-title">{w("set_count")}</p>
          <Stepper label={w("set_count")} value={stock} onChange={setStock} />
        </div>
        <div className="row row-step">
          <p className="row-main row-title">{w("per_day")}</p>
          <Stepper label={w("per_day")} value={rate} onChange={setRate} />
        </div>
      </div>
      <div>
        <p className="small soft label">{w("from_whom")}</p>
        <div className="chip-row">
          {shop.suppliers.map((s) => (
            <button key={s.id} type="button" className="chip" aria-pressed={sup === s.id} onClick={() => setSup(sup === s.id ? "" : s.id)}>
              {supplierName(lang, s)}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
