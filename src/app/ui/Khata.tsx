/* The five books: udhaar, supplier bills, stock, money and people. */
import { useMemo, useState } from "react";
import { ago, clock, dateText, itemName, personName, qty, rupees, supplierName, t, when } from "../brain/format.ts";
import { checkPayment, counted, dues, expensesIn, expiring, lapsedCustomers, lowStock, openNotes, owed, owing, planItem, profitOf, rangeOf, staffIn, toReturn, topCustomers } from "../brain/skills.ts";
import type { Item, Payment } from "../data/types.ts";
import { askGalla } from "../chat.ts";
import { go, openSheet, useRoute } from "../route.ts";
import { useRole, useShop } from "../store.ts";
import { Bar, daysLeft, Find, Row, Tabs, useWords } from "./kit.tsx";
import type { Word } from "./strings.ts";

const BOOKS = { udhaar: { word: "k_udhaar", page: UdhaarBook }, owe: { word: "k_dena", page: OweBook }, stock: { word: "k_stock", page: StockBook }, pay: { word: "k_money", page: MoneyBook }, people: { word: "k_people", page: PeopleBook } } satisfies Record<string, { word: Word; page: () => React.ReactNode }>;
type Book = keyof typeof BOOKS;

export function Khata() {
  const { rest } = useRoute();
  const shop = useShop();
  const { lang, w } = useWords();
  const helper = useRole() === "helper";
  const books: Book[] = helper ? ["udhaar", "stock"] : ["udhaar", "owe", "stock", "pay", "people"];
  const book = books.find((b) => b === rest[0]) ?? "udhaar";
  const Page = BOOKS[book].page;
  const notes = openNotes(shop).length;
  return (
    <>
      <Bar
        title={w("khata")}
        end={
          notes > 0 && (
            <button type="button" className="bar-b" onClick={() => askGalla(t(lang, "f_notes"))}>
              {t(lang, "l_notes")} <span className="num">({notes})</span>
            </button>
          )
        }
      >
        <Tabs label={w("khata")} value={book} onChange={(b) => go(`khata/${b}`, true)} options={books.map((id) => ({ id, text: w(BOOKS[id].word) }))} />
      </Bar>
      <Page />
    </>
  );
}

/* ───────── what suppliers are owed ───────── */

function OweBook() {
  const shop = useShop();
  const { lang, w } = useWords();
  const owner = useRole() === "owner";
  const open = useMemo(() => [...owed(shop)].sort((a, b) => (a.next?.on ?? "9") < (b.next?.on ?? "9") ? -1 : 1), [shop]);
  const paid = useMemo(() => dues(shop).filter((d) => d.balance <= 0 && d.lastPaid).slice(0, 4), [shop]);
  const total = open.reduce((a, d) => a + d.balance, 0);
  const late = open.reduce((a, d) => a + d.overdue, 0);
  return (
    <>
      <section className="block">
        <p className="sum">
          <span>
            {t(lang, "l_to_pay")}
            {late > 0 ? <small className="t-bad num">{w("late_sum", { a: rupees(late) })}</small> : !total && <small>{t(lang, "owe_none")}</small>}
          </span>
          <b className="num">{rupees(total)}</b>
        </p>
        {owner && (
          <div className="b-row b-row-fill gap-top">
            <button type="button" className="b b-main" onClick={() => openSheet("owe")}>
              {w("new_bill")}
            </button>
            {open.length > 0 && (
              <button type="button" className="b" onClick={() => openSheet("owe", "", "paid")}>
                {w("i_paid")}
              </button>
            )}
          </div>
        )}
      </section>
      {[...open, ...paid].length > 0 && (
        <section className="block" aria-label={t(lang, "src_dues")}>
          <div className="card">
            {open.map((d) => {
              const n = d.next;
              const isLate = !!n && n.on < shop.today;
              return (
                <Row
                  key={d.supplier.id}
                  title={supplierName(lang, d.supplier)}
                  tone={isLate ? "bad" : undefined}
                  sub={n ? `${rupees(n.amount)}, ${isLate ? t(lang, "since_date", { date: dateText(lang, n.on) }) : when(lang, shop, n.on)}` : t(lang, "l_anytime")}
                  end={rupees(d.balance)}
                  onClick={() => askGalla(t(lang, "f_owe_of", { supplier: supplierName(lang, d.supplier) }))}
                />
              );
            })}
            {paid.map((d) => (
              <Row key={d.supplier.id} title={supplierName(lang, d.supplier)} sub={`${t(lang, "l_paid_out")} ${rupees(d.lastPaid!.amount)}, ${dateText(lang, d.lastPaid!.date)}`} end={<span className="t-good">{rupees(0)}</span>} onClick={() => askGalla(t(lang, "f_owe_of", { supplier: supplierName(lang, d.supplier) }))} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/* ───────── stock ───────── */

function StockBook() {
  const shop = useShop();
  const { lang, w } = useWords();
  const [q, setQ] = useState("");
  const [n, setN] = useState(30);
  const who = useRole();
  const low = useMemo(() => lowStock(shop), [shop]);
  const dated = useMemo(() => expiring(shop, 45), [shop]);
  const back = useMemo(() => (who === "helper" ? [] : toReturn(shop)), [shop, who]);
  const find = q.trim().toLowerCase();
  const items = useMemo(() => {
    const hit = (i: Item) => [i.name, ...i.aliases, ...Object.values(i.local ?? {})].some((x) => x?.toLowerCase().includes(find));
    return shop.items.filter((i) => !find || hit(i)).sort((a, b) => itemName(lang, a).localeCompare(itemName(lang, b)));
  }, [shop, find, lang]);
  const row = (i: Item) => {
    const p = planItem(shop, i.id);
    const known = shop.stockInfo[i.id]?.known;
    const cover = p?.plan.cover ?? 0;
    const out = known && (shop.stock[i.id] ?? 0) <= 0;
    const tone = i.service ? undefined : !known ? "muted" : out ? "bad" : p?.verdict === "short" ? "warn" : undefined;
    return (
      <Row
        key={i.id}
        title={itemName(lang, i)}
        tone={tone}
        sub={i.service ? rupees(i.price) : !known ? w("not_counted") : out ? w("out") : daysLeft(w, cover)}
        end={i.service || !known ? undefined : qty(lang, i, shop.stock[i.id] ?? 0)}
        onClick={() => openSheet("item", i.id)}
      />
    );
  };
  return (
    <>
      <div className="block">
        <Find value={q} onChange={setQ} />
        {!find && who !== "accountant" && (
          <div className="b-row b-row-fill gap-top">
            <button type="button" className="b" onClick={() => openSheet("came")}>
              {w("q_came")}
            </button>
            <button type="button" className="b" onClick={() => openSheet("soldout")}>
              {w("q_soldout")}
            </button>
          </div>
        )}
      </div>
      {!find && (dated.length > 0 || back.length > 0) && (
        <section className="block" aria-label={t(lang, "l_expiry")}>
          <div className="card">
            {dated.length > 0 && (
              <Row
                title={t(lang, "l_expiry")}
                tone={dated[0].inDays < 3 ? "bad" : "warn"}
                sub={`${itemName(lang, dated[0].item)}, ${dated[0].inDays < 0 ? dateText(lang, dated[0].on) : when(lang, shop, dated[0].on)}`}
                end={String(dated.length)}
                onClick={() => askGalla(t(lang, "f_expiry"))}
              />
            )}
            {back.length > 0 && (
              <Row
                title={t(lang, "l_returns")}
                sub={back.map((b) => supplierName(lang, b.supplier)).join(", ")}
                end={rupees(back.reduce((a, b) => a + b.total, 0))}
                onClick={() => askGalla(t(lang, "f_returns"))}
              />
            )}
          </div>
        </section>
      )}
      {!find && low.length > 0 && (
        <section className="block" aria-labelledby="low">
          <div className="block-head">
            <h2 id="low" className="h2">
              {w("running_low")}
            </h2>
            {who !== "helper" && (
              <button type="button" className="link-b" onClick={() => askGalla(t(lang, "f_reorder"))}>
                {t(lang, "f_reorder")}
              </button>
            )}
          </div>
          <div className="card">{low.slice(0, 5).map((p) => row(p.item))}</div>
        </section>
      )}
      <section className="block" aria-labelledby="every">
        <div className="block-head">
          <h2 id="every" className="h2">
            {w("everything")} <span className="soft num">{items.length}</span>
          </h2>
          {who !== "accountant" && (
            <span className="link-row">
              <button type="button" className="link-b" onClick={() => openSheet("came", "count")}>
                {w("count_it")}
              </button>
              {who === "owner" && (
                <button type="button" className="link-b" onClick={() => openSheet("additem", q.trim())}>
                  {w("add_item")}
                </button>
              )}
            </span>
          )}
        </div>
        {items.length > 0 && (
          <div className="card">
            {items.slice(0, n).map(row)}
            {items.length > n && (
              <button type="button" className="row row-more" onClick={() => setN(n + 60)}>
                {w("show_more", { n: Math.min(60, items.length - n) })}
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

/* ───────── udhaar ───────── */

function UdhaarBook() {
  const shop = useShop();
  const { lang, w } = useWords();
  const who = useRole();
  const due = useMemo(() => owing(shop), [shop]);
  const total = due.reduce((a, x) => a + x.balance, 0);
  const age = [0, 0, 0];
  for (const a of due) for (const o of a.open) age[bucket(shop.today, o.date)] += o.amount;
  const labels = [t(lang, "l_age_a"), t(lang, "l_age_b"), t(lang, "l_age_c")];
  return (
    <>
      <section className="block">
        {who !== "helper" && (
          <>
            <p className="sum">
              <span>
                {w("total_due")}
                {!total && <small>{w("no_udhaar")}</small>}
              </span>
              <b className="num">{rupees(total)}</b>
            </p>
            {age[1] + age[2] > 0 && (
              <dl className="parts">
                {age.map(
                  (v, i) =>
                    v > 0 && (
                      <div key={i}>
                        <dt>{labels[i]}</dt>
                        <dd className={`num ${["", "t-warn", "t-bad"][i]}`}>{rupees(v)}</dd>
                      </div>
                    ),
                )}
              </dl>
            )}
          </>
        )}
        {who !== "accountant" && (
          <div className="b-row b-row-fill gap-top">
            <button type="button" className="b b-main" onClick={() => openSheet("udhaar")}>
              {w("give_udhaar")}
            </button>
            <button type="button" className="b" onClick={() => openSheet("udhaar", "", "back")}>
              {w("got_paid")}
            </button>
          </div>
        )}
      </section>
      {due.length > 0 && (
        <section className="block" aria-labelledby="who-owes">
          <div className="block-head">
            <h2 id="who-owes" className="h2">
              {w(due.length === 1 ? "one_owes" : "people_owe", { n: due.length })}
            </h2>
          </div>
          <div className="card">
            {[...due]
              .sort((a, b) => b.ageDays - a.ageDays)
              .map((a) => (
                <Row key={a.id} title={personName(lang, a)} sub={ago(lang, a.ageDays)} tone={a.ageDays > 60 ? "bad" : a.ageDays > 30 ? "warn" : undefined} end={rupees(a.balance)} onClick={() => openSheet("who", a.id)} />
              ))}
          </div>
        </section>
      )}
    </>
  );
}
const bucket = (today: string, date: string) => {
  const d = (Date.parse(today) - Date.parse(date)) / 86_400_000;
  return d <= 30 ? 0 : d <= 60 ? 1 : 2;
};

/* ───────── money: what is left this month, and every payment that came ───────── */

function MoneyBook() {
  const shop = useShop();
  const who = useRole();
  const { lang, w } = useWords();
  const [n, setN] = useState(25);
  const month = rangeOf(shop, { cue: "this_month" });
  const p = profitOf(shop, month);
  const spent = expensesIn(shop, month).total;
  const list = useMemo(() => [...shop.payments].reverse(), [shop]);
  const days = useMemo(() => {
    const by = new Map<string, Payment[]>();
    for (const x of list.slice(0, n)) {
      const d = x.ts.slice(0, 10);
      by.set(d, [...(by.get(d) ?? []), x]);
    }
    return [...by];
  }, [list, n]);
  const lines: [string, number, string?][] = [
    [t(lang, "l_goods_cost"), p.cost],
    [t(lang, "l_expenses"), spent, t(lang, "f_expenses")],
    [t(lang, "l_helper_pay"), p.staff, t(lang, "f_staff")],
    [t(lang, "l_lost_goods"), p.lost, t(lang, "f_loss")],
  ];
  return (
    <>
      {p.sales > 0 && (
        <section className="block" aria-label={t(lang, "l_profit")}>
          <div className="card">
            <Row title={t(lang, "l_sales")} sub={w("this_month")} end={rupees(p.sales)} />
            {lines
              .filter(([, v]) => v > 0)
              .map(([label, v, ask]) => (
                <Row key={label} title={label} end={`−${rupees(v)}`} onClick={ask ? () => askGalla(ask) : undefined} />
              ))}
            <p className="slip-total" data-tone={p.net < 0 ? "bad" : "good"}>
              <span>{t(lang, "l_profit")}</span>
              <span className="num">{p.net < 0 ? `−${rupees(-p.net)}` : rupees(p.net)}</span>
            </p>
            {p.home > 0 && <Row title={t(lang, "l_home")} end={rupees(p.home)} onClick={() => askGalla(t(lang, "f_home"))} />}
          </div>
          {!p.own && <p className="small soft hint">{t(lang, "profit_typical")}</p>}
        </section>
      )}
      {who === "owner" && (
        <div className="block b-row b-row-fill">
          <button type="button" className="b b-main" onClick={() => openSheet("close")}>
            {w("q_close")}
          </button>
          <button type="button" className="b" onClick={() => openSheet("sms")}>
            {w("paste_sms")}
          </button>
        </div>
      )}
      {!list.length && <p className="block soft">{w("no_payments")}</p>}
      {days.map(([d, ps]) => {
        const all = shop.payments.filter((x) => x.ts.startsWith(d));
        return (
          <section key={d} className="block" aria-label={dateText(lang, d)}>
            <div className="block-head">
              <h2 className="h2">
                UPI, {d === shop.today ? w("today").toLowerCase() : dateText(lang, d)}
              </h2>
              <p className="soft num">{rupees(all.filter(counted).reduce((a, x) => a + x.amount, 0))}</p>
            </div>
            <div className="card">
              {ps.map((x) => {
                const c = checkPayment(shop, x);
                const flag = c.verdict.level !== "normal" && !x.checked;
                const cu = x.customerId ? shop.customers.find((y) => y.id === x.customerId) : undefined;
                return (
                  <Row
                    key={x.id}
                    title={cu ? personName(lang, cu) : x.newPayer ? x.vpa : x.payer}
                    tone={flag ? "bad" : undefined}
                    sub={flag ? t(lang, `l_level_${c.verdict.level}`) + `, ${clock(x.ts)}` : clock(x.ts)}
                    end={rupees(x.amount)}
                    onClick={() => askGalla(t(lang, "f_check_amount", { amount: rupees(x.amount) }))}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
      {list.length > n && (
        <div className="block">
          <button type="button" className="b b-wide" onClick={() => setN(n + 40)}>
            {w("show_more", { n: Math.min(40, list.length - n) })}
          </button>
        </div>
      )}
    </>
  );
}

/* ───────── regulars and the helper ───────── */

function PeopleBook() {
  const shop = useShop();
  const { lang, w } = useWords();
  const away = useMemo(() => lapsedCustomers(shop), [shop]);
  const best = useMemo(() => topCustomers(shop, 12), [shop]);
  const staff = useMemo(() => staffIn(shop, rangeOf(shop, { cue: "this_month" })), [shop]);
  if (!away.length && !best.length && !staff.length) return <p className="block soft">{w("no_visits")}</p>;
  return (
    <>
      {staff.length > 0 && (
        <section className="block" aria-label={t(lang, "l_helper")}>
          <div className="card">
            {staff.map((x) => (
              <Row
                key={x.name}
                title={x.name}
                sub={[`${t(lang, "l_helper")}, ${w("this_month").toLowerCase()}`, x.leave > 0 && `${t(lang, "l_day_off")}: ${x.leave}`].filter(Boolean).join(", ")}
                end={rupees(x.advance + x.salary)}
                onClick={() => askGalla(t(lang, "f_staff"))}
              />
            ))}
          </div>
        </section>
      )}
      {away.length > 0 && (
        <section className="block" aria-labelledby="away">
          <div className="block-head">
            <h2 id="away" className="h2">
              {w("not_lately")}
            </h2>
          </div>
          <div className="card">
            {away.slice(0, 6).map((v) => (
              <Row
                key={v.c.id}
                title={personName(lang, v.c)}
                tone={v.status === "call" ? "warn" : undefined}
                sub={`${ago(lang, v.lastAgo)}, ${w("every_days", { n: Math.round(v.usualGap) })}`}
                end={rupees(v.monthly)}
                endSub={w("a_month")}
                onClick={() => openSheet("who", v.c.id)}
              />
            ))}
          </div>
        </section>
      )}
      {best.length > 0 && (
        <section className="block" aria-labelledby="best">
          <div className="block-head">
            <h2 id="best" className="h2">
              {w("best")}
            </h2>
          </div>
          <div className="card">
            {best.map((v) => (
              <Row key={v.c.id} title={personName(lang, v.c)} sub={ago(lang, v.lastAgo)} end={rupees(v.last30)} endSub={w("in_days", { n: 30 })} onClick={() => openSheet("who", v.c.id)} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
