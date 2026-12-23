/* Panels that open over any screen. Which one is open lives in the address. */
import { lazy, Suspense, useMemo, useState } from "react";
import { decisionView } from "../brain/index.ts";
import { ago, dateText, itemName, join, orderQty, personName, qty, rupees, percent, supplierName, t, when, clock } from "../brain/format.ts";
import { accountOf, customerView, decisions, planItem } from "../brain/skills.ts";
import { matchPayer, newPayments, parseUpiSms, toPayment } from "../data/imports.ts";
import { closeSheet, leaveTo, openSheet, useRoute, type Route } from "../route.ts";
import { askGalla } from "../chat.ts";
import { switchShop, useRole, useShop, useStore } from "../store.ts";
import { BillSheet, OweSheet } from "./counter.tsx";
import { DecisionRow, EntryRow } from "./Day.tsx";
import { CameSheet, CloseDaySheet, SoldOutSheet, UdhaarSheet, AddItemSheet } from "./forms.tsx";
import { TickSign } from "./icons.tsx";
import { daysLeft, Row, Sheet, Stepper, useWords } from "./kit.tsx";
import { saveAndSay } from "./save.ts";
import { PACKS } from "../data/packs/index.ts";

const EventsSheet = lazy(() => import("./Events.tsx").then((m) => ({ default: m.EventsSheet })));

const OWNERS = new Set(["close", "all", "sms", "try", "additem", "owe"]);
const WRITES = new Set(["udhaar", "soldout", "came", "close", "additem", "sms", "try", "owe"]);

/** Shows the panel in the address, and keeps the last one long enough to slide away. */
export function SheetHost() {
  const { sheet } = useRoute();
  const [kept, setKept] = useState<Route["sheet"]>(undefined);
  if (sheet && sheet !== kept) setKept(sheet);
  const cur = sheet ?? kept;
  const who = useRole();
  if (!cur || cur.name === "voice") return null;
  // A saved or shared address can't open what this login isn't for.
  if (who === "helper" && OWNERS.has(cur.name)) return null;
  if (who === "accountant" && WRITES.has(cur.name)) return null;
  const p = { open: !!sheet, args: cur.args };
  const key = `${cur.name}/${cur.args.join("/")}`;
  switch (cur.name) {
    case "item":
      return <ItemSheet key={key} {...p} />;
    case "who":
      return <WhoSheet key={key} {...p} />;
    case "bill":
      return <BillSheet key={key} {...p} />;
    case "owe":
      return <OweSheet key={key} {...p} />;
    case "udhaar":
      return <UdhaarSheet key={key} {...p} />;
    case "soldout":
      return <SoldOutSheet key={key} {...p} />;
    case "came":
      return <CameSheet key={key} {...p} />;
    case "close":
      return <CloseDaySheet key={key} {...p} />;
    case "additem":
      return <AddItemSheet key={key} {...p} />;
    case "history":
      return <HistorySheet key={key} {...p} />;
    case "all":
      return <AllSheet key={key} {...p} />;
    case "sms":
      return <SmsSheet key={key} {...p} />;
    case "shops":
      return <ShopsSheet key={key} {...p} />;
    case "try":
      return (
        <Suspense fallback={null}>
          <EventsSheet key={key} {...p} />
        </Suspense>
      );
  }
  return null;
}

export type SheetProps = { open: boolean; args: string[] };

/* ───────── an item ───────── */

function ItemSheet({ open, args }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const it = shop.byId[args[0]];
  const who = useRole();
  const [mode, setMode] = useState<"" | "count" | "price" | "word">("");
  const [n, setN] = useState(0);
  const [word, setWord] = useState("");
  if (!it) return <Sheet open={open} onClose={closeSheet} title={w("k_stock")}>{null}</Sheet>;
  const plan = planItem(shop, it.id);
  const info = shop.stockInfo[it.id];
  const name = itemName(lang, it);
  const tone = !plan || !info?.known ? "good" : plan.verdict === "out" ? "bad" : plan.verdict === "short" ? "warn" : "good";
  const cover = plan?.plan.cover ?? 0;
  const margin = it.price > 0 ? (it.price - it.cost) / it.price : 0;
  const start = (m: typeof mode) => {
    setMode(mode === m ? "" : m);
    setN(m === "price" ? it.price : info?.known ? (shop.stock[it.id] ?? 0) : 0);
  };
  const save = () => {
    if (mode === "count") saveAndSay([{ kind: "count", data: { itemId: it.id, qty: n, was: shop.stock[it.id] ?? 0 } }], t(lang, "count_done", { item: name, qty: qty(lang, it, n) }));
    if (mode === "price" && n > 0) saveAndSay([{ kind: "price", data: { itemId: it.id, price: n, from: it.price } }], t(lang, "price_done", { item: name, to: rupees(n), unit: t(lang, `unit_${it.unit}`) }));
    if (mode === "word" && word.trim()) saveAndSay([{ kind: "word", data: { word: word.trim(), itemId: it.id } }], t(lang, "item_learned", { word: word.trim(), item: name }));
    setMode("");
    setWord("");
  };
  return (
    <Sheet open={open} onClose={closeSheet} title={name}>
      {!it.service && (
        <div>
          <p className="sum">
            <span>
              {t(lang, "l_on_shelf")}
              <small className={info?.known ? `t-${tone}` : undefined}>{!info?.known ? w("not_counted") : plan?.verdict === "out" ? w("out") : daysLeft(w, cover)}</small>
            </span>
            <b className="num">{info?.known ? qty(lang, it, shop.stock[it.id] ?? 0) : "–"}</b>
          </p>
          {info?.known && info.estimated && info.asOf && <p className="small soft">{t(lang, "stock_est", { date: dateText(lang, info.asOf) })}</p>}
        </div>
      )}
      {who !== "helper" && !it.service && !!plan?.units && info?.known && (
        <p className="ans-text">{t(lang, "stock_order", { suggest: orderQty(lang, it, plan.units), supplier: plan.visit ? supplierName(lang, plan.visit.supplier) : "", when: plan.visit ? when(lang, shop, plan.visit.date) : "" })}</p>
      )}
      {who !== "accountant" && !it.service && (
        <div className="b-row b-row-fill">
          <button type="button" className={`b ${mode === "count" ? "b-main" : ""}`} aria-expanded={mode === "count"} onClick={() => start("count")}>
            {w("count_it")}
          </button>
          <button
            type="button"
            className="b"
            onClick={() => {
              saveAndSay([{ kind: "soldout", data: { itemId: it.id, was: shop.stock[it.id] ?? 0 } }], t(lang, "e_soldout", { item: name }));
              closeSheet();
            }}
          >
            {w("q_soldout")}
          </button>
        </div>
      )}
      {(mode === "count" || mode === "price") && (
        <div className="edit">
          <Stepper label={mode === "count" ? w("set_count") : w("sells_at")} value={n} onChange={setN} step={mode === "count" && it.unit === "kg" ? 0.5 : 1} />
          <button type="button" className="b b-main" disabled={mode === "price" && !n} onClick={save}>
            {w("save")}
          </button>
        </div>
      )}
      <div className="card">
        <Row
          title={w("sells_at")}
          sub={who === "owner" ? <span className="t-pen">{w("change_price")}</span> : undefined}
          end={rupees(it.price)}
          endSub={t(lang, `unit_${it.unit}`)}
          onClick={who === "owner" ? () => start("price") : undefined}
        />
        {who !== "helper" && it.cost > 0 && <Row title={w("buys_at")} end={rupees(it.cost)} endSub={`${t(lang, "l_margin")} ${percent(margin)}`} />}
        {plan && (
          <Row
            title={t(lang, "l_rate")}
            sub={t(lang, plan.basis === "own" ? "l_basis_own" : plan.basis === "blend" ? "l_basis_blend" : "l_basis_typical")}
            end={`${qty(lang, it, Math.max(0.1, Math.round(plan.rate * 10) / 10))}`}
            endSub={t(lang, "l_per_day")}
          />
        )}
      </div>
      <div>
        <p className="small soft">{w("words_used")}</p>
        <p>{it.aliases.slice(0, 10).join(", ")}</p>
        {who !== "accountant" && (
          <button type="button" className="link-b" aria-expanded={mode === "word"} onClick={() => setMode(mode === "word" ? "" : "word")}>
            {w("add_word")}
          </button>
        )}
        {mode === "word" && (
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <input className="inp" autoFocus value={word} maxLength={40} aria-label={w("add_word")} onChange={(e) => setWord(e.target.value)} />
            <button type="submit" className="b b-main" disabled={!word.trim()}>
              {w("add")}
            </button>
          </form>
        )}
      </div>
    </Sheet>
  );
}

/* ───────── a person ───────── */

function WhoSheet({ open, args }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const id = args[0];
  const c = shop.customers.find((x) => x.id === id);
  const login = useRole();
  const a = accountOf(shop, id);
  const v = customerView(shop, id);
  const [all, setAll] = useState(false);
  if (!c) return <Sheet open={open} onClose={closeSheet} title={w("k_people")}>{null}</Sheet>;
  const name = personName(lang, c);
  const owes = a?.balance ?? 0;
  const log = a?.log ?? [];
  return (
    <Sheet open={open} onClose={closeSheet} title={name}>
      <div>
        <p className="sum">
          <span>{t(lang, owes < 0 ? "l_advance" : "l_owes")}</span>
          <b className={`num ${owes < 0 ? "t-good" : ""}`}>{rupees(Math.abs(owes))}</b>
        </p>
        {login !== "helper" && v && v.visits > 0 && <p className="small soft">{t(lang, "cust_info", { name, ago: ago(lang, v.lastAgo), gap: Math.round(v.usualGap), avg: rupees(v.avgSpend) })}</p>}
      </div>
      {login !== "accountant" && (
        <div>
          <div className="b-row b-row-fill">
            <button type="button" className="b b-main" onClick={() => openSheet("udhaar", id, "give")}>
              {w("give_udhaar")}
            </button>
            <button type="button" className="b" onClick={() => openSheet("udhaar", id, "back")}>
              {w("got_paid")}
            </button>
          </div>
          {login === "owner" && (
            <button type="button" className="link-b link-under" onClick={() => askGalla(owes > 0 ? t(lang, "f_remind", { name }) : t(lang, "f_message", { name }))}>
              {t(lang, owes > 0 ? "f_remind" : "f_message", { name })}
            </button>
          )}
        </div>
      )}
      {log.length > 0 && (
        <div className="card">
          {(all ? log : log.slice(0, 6)).map((e) => (
            <Row
              key={e.id}
              title={e.amount > 0 ? t(lang, "l_given") : t(lang, "l_paid")}
              sub={[dateText(lang, e.date), e.items?.length ? join(lang, e.items.slice(0, 3).flatMap((x) => (shop.byId[x] ? [itemName(lang, shop.byId[x])] : []))) : e.what].filter(Boolean).join(", ")}
              end={<span className={e.amount > 0 ? "" : "t-good"}>{e.amount > 0 ? rupees(e.amount) : `−${rupees(-e.amount)}`}</span>}
            />
          ))}
          {!all && log.length > 6 && (
            <button type="button" className="row row-more" onClick={() => setAll(true)}>
              {w("show_more", { n: log.length - 6 })}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

/* ───────── history ───────── */

function HistorySheet({ open }: SheetProps) {
  const { w } = useWords();
  const entries = useStore((s) => s.seed?.entries) ?? [];
  const [n, setN] = useState(30);
  const gone = useMemo(() => new Set(entries.flatMap((e) => (e.kind === "undo" ? [e.data.id] : []))), [entries]);
  const helper = useRole() === "helper";
  const list = useMemo(() => entries.filter((e) => e.kind !== "decision" && e.kind !== "undo" && !(e.by === "system" && e.kind === "item") && !(helper && (e.kind === "sale" || e.kind === "delivery"))).reverse(), [entries, helper]);
  return (
    <Sheet open={open} onClose={closeSheet} title={w("history")}>
      <p className="small soft">{list.length ? w("history_sub") : w("history_none")}</p>
      {list.length > 0 && (
        <div className="card">
          {list.slice(0, n).map((e) => (
            <EntryRow key={e.id} e={e} off={gone.has(e.id)} />
          ))}
          {list.length > n && (
            <button type="button" className="row row-more" onClick={() => setN(n + 50)}>
              {w("show_more", { n: Math.min(50, list.length - n) })}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

function AllSheet({ open }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const list = decisions(shop, lang);
  return (
    <Sheet open={open} onClose={closeSheet} title={w("needs_you")}>
      <div className="card">
        {list.map((d) => (
          <DecisionRow key={d.id} d={decisionView(shop, lang, d)} />
        ))}
      </div>
    </Sheet>
  );
}

/* ───────── payments from messages ───────── */

function SmsSheet({ open }: SheetProps) {
  const shop = useShop();
  const { lang, w } = useWords();
  const [text, setText] = useState("");
  const found = useMemo(() => newPayments(parseUpiSms(text, shop.today, shop.hour), shop), [text, shop]);
  const add = () => {
    saveAndSay(
      found.map((p) => toPayment(p, shop)),
      w("sms_found", { n: found.length }),
    );
    closeSheet();
  };
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("paste_sms")}
      foot={
        <button type="button" className="b b-main b-wide" disabled={!found.length} onClick={add}>
          {w("add")} {found.length > 0 && `(${found.length})`}
        </button>
      }
    >
      <p className="small soft">{w("sms_hint")}</p>
      <textarea className="inp" value={text} aria-label={w("paste_sms")} placeholder="Rs.240.00 credited to A/c XX1234 from VPA …" onChange={(e) => setText(e.target.value)} />
      {!!navigator.clipboard?.readText && !text && (
        <button type="button" className="b" onClick={() => void navigator.clipboard.readText().then(setText, () => {})}>
          {w("paste")}
        </button>
      )}
      {text.trim() && !found.length && <p className="soft">{w("sms_none")}</p>}
      {found.length > 0 && (
        <div className="card">
          {found.map((p, i) => {
            const c = matchPayer(p, shop.customers);
            return <Row key={i} title={c ? personName(lang, c) : p.payer || p.vpa} sub={[dateText(lang, p.ts.slice(0, 10)), clock(p.ts), p.ref && `UPI ${p.ref}`].filter(Boolean).join(", ")} end={rupees(p.amount)} />;
          })}
        </div>
      )}
    </Sheet>
  );
}

/* ───────── which shop ───────── */

function ShopsSheet({ open }: SheetProps) {
  const { lang, w } = useWords();
  const shops = useStore((s) => s.shops);
  const active = useStore((s) => s.active);
  return (
    <Sheet
      open={open}
      onClose={closeSheet}
      title={w("switch_shop")}
      foot={
        <button type="button" className="b b-main b-wide" onClick={() => leaveTo("shop/new")}>
          {w("new_shop")}
        </button>
      }
    >
      <div className="card">
        {shops.map((s) => (
          <button
            key={s.id}
            type="button"
            className="row"
            aria-current={s.id === active || undefined}
            onClick={() => {
              switchShop(s.id);
              closeSheet();
            }}
          >
            <span className="row-main">
              <span className="row-title">{s.name}</span>
              <span className="row-sub">{[PACKS[s.type].name[lang], s.sample ? w("sample") : s.area].filter(Boolean).join(", ")}</span>
            </span>
            {s.id === active && <TickSign size={22} className="t-good" />}
          </button>
        ))}
      </div>
      <button type="button" className="b" onClick={() => leaveTo("shop/samples")}>
        {w("samples")}
      </button>
    </Sheet>
  );
}
