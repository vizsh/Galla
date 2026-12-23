/* The day at a glance: what has been sold, and what is waiting for the owner. It opens the conversation. */
import { useMemo } from "react";
import { decisionView, entryText, personOn, type DecisionView } from "../brain/index.ts";
import { clock, dateText, dayName, localClock, percent, rupees, supplierName, t } from "../brain/format.ts";
import { decisions, rangeOf, salesTotal } from "../brain/skills.ts";
import { send } from "../chat.ts";
import { hhmm } from "../data/generate.ts";
import type { Draft, Entry } from "../data/ledger.ts";
import type { FullLang, ShopData } from "../data/types.ts";
import { closeSheet, current, go, openSheet } from "../route.ts";
import { commit, useRole, useShop, useStore } from "../store.ts";
import { useSync } from "../sync.ts";
import { TickSign } from "./icons.tsx";
import { Row, toast, useWords } from "./kit.tsx";
import { undoAndSay } from "./save.ts";

/** A phrase used inside a sentence loses its capital. */
const inside = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/** "Tuesday 22 Dec, 5:30 PM" on the shop's own clock. */
const nowText = (lang: FullLang, s: ShopData) => `${dayName(lang, s.today)} ${dateText(lang, s.today)}, ${clock(`${s.today}T${hhmm(s.hour)}`)}`;

/** The day's one figure. Tap it for the week. A helper's phone shows none. */
export function DayHead() {
  const shop = useShop();
  const { lang, w } = useWords();
  const who = useRole();
  const strip = shop.sample && (
    <div className="strip">
      <span>{w("sample")}</span>
      {who === "owner" && (
        <button type="button" className="link-b" onClick={() => openSheet("try")}>
          {w("try_it")}
        </button>
      )}
    </div>
  );
  if (who === "helper")
    return (
      <>
        {strip}
        <header className="day">
          <p className="day-when">{nowText(lang, shop)}</p>
          <h2 className="ans-text">{w("helper_day")}</h2>
          <p className="soft">{w("helper_line")}</p>
        </header>
      </>
    );
  const now = salesTotal(shop, rangeOf(shop, undefined));
  const b = now.base;
  const line = b && t(lang, b.pct > 0.03 ? "sales_up" : b.pct < -0.03 ? "sales_down" : "sales_same", { pct: percent(b.pct), base: inside(t(lang, "base_usual", { day: dayName(lang, shop.today) })) });
  return (
    <>
      {strip}
      <header className="day">
        <p className="day-when">{nowText(lang, shop)}</p>
        <button type="button" className="sum" onClick={() => void send(t(lang, "f_sales_today"), "tap")}>
          <span>{w("so_far")}</span>
          <b className="num">{rupees(now.total)}</b>
        </button>
        {line && <p className="small soft">{line}</p>}
      </header>
    </>
  );
}

/** One line on the list. Several of a kind, such as three supplier bills, stand on one line together. */
type Job = DecisionView & { ids: string[] };

function jobsOf(shop: ShopData, lang: FullLang, w: ReturnType<typeof useWords>["w"]): Job[] {
  const open = decisions(shop, lang).filter((d) => shop.decisions[d.id] !== "later");
  const out: Job[] = [];
  for (const d of open) {
    const same = open.filter((x) => x.kind === d.kind);
    const view = decisionView(shop, lang, d);
    if (same.length < 2 || (d.kind !== "owe" && d.kind !== "udhaar")) out.push({ ...view, ids: [d.id] });
    else if (same[0] === d) {
      const sum = rupees(same.reduce((a, x) => a + x.stake, 0));
      const bills = d.kind === "owe";
      out.push({ ...view, title: w(bills ? "pay_n" : "old_n", { n: same.length, a: sum }), detail: bills ? `${supplierName(lang, d.due.supplier)}: ${inside(view.detail)}` : view.title, ask: w(bills ? "see_bills" : "see_who"), askText: t(lang, bills ? "f_owe" : "f_udhaar"), tick: undefined, ids: same.map((x) => x.id) });
    }
  }
  return out;
}

/** What Galla says first: the jobs of the day, most urgent on top. */
export function Opening() {
  const shop = useShop();
  const who = useRole();
  const { review } = useSync();
  const { lang, w } = useWords();
  const open = useMemo(() => (who === "helper" ? [] : jobsOf(shop, lang, w)), [shop, lang, who]);
  const top = open.slice(0, 3);
  const more = open.length > top.length || open.some((d) => d.ids.length > 1) || Object.values(shop.decisions).includes("later");
  const starting = !shop.sample && shop.historyDays < 3 && Object.keys(shop.closed).length === 0;
  if (who === "helper") return null;
  return (
    <section className="opening" aria-label={w("needs_you")}>
      {review > 0 && (
        <div className="card">
          <Row title={w("inbox")} end={String(review)} onClick={() => go("shop/backup")} />
        </div>
      )}
      {starting && who === "owner" && <FirstSteps shop={shop} />}
      {(!starting || top.length > 0) &&
        (top.length ? (
          <div>
            <div className="block-head">
              <h2 className="h2">{w("needs_you")}</h2>
              {more && (
                <button type="button" className="link-b" onClick={() => openSheet("all")}>
                  {w("see_all")}
                </button>
              )}
            </div>
            <div className="card">
              {top.map((d) => (
                <DecisionRow key={d.id} d={d} ids={d.ids} />
              ))}
            </div>
          </div>
        ) : (
          <p className="ans-text">{w("all_clear")}</p>
        ))}
    </section>
  );
}

export function DecisionRow({ d, ids = [d.id] }: { d: DecisionView; ids?: string[] }) {
  const { w } = useWords();
  const owner = useRole() === "owner";
  const settle = (drafts: Draft[], text: string) => {
    const es = commit(drafts);
    if (es.length) toast(text, { label: w("undo"), run: () => undoAndSay(es.map((e) => e.id)) });
  };
  const see = () => {
    if (current().sheet) closeSheet();
    void send(d.askText, "tap");
  };
  return (
    <article className="row deci">
      <div className="row-main">
        <h3 className="row-title">{d.title}</h3>
        <p className="row-sub">{d.detail}</p>
        <div className="link-row">
          {!d.askText && d.tick && owner ? (
            <button type="button" className="link-b" onClick={() => settle(d.tick!, w("done"))}>
              {w("mark_done")}
            </button>
          ) : (
            <button type="button" className="link-b" onClick={see}>
              {d.ask}
            </button>
          )}
          {owner && (
            <button type="button" className="link-b link-soft" onClick={() => settle(ids.map((id) => ({ kind: "decision", data: { id, status: "later" } })), w("later"))}>
              {w("later")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function EntryRow({ e, off }: { e: Entry; off?: boolean }) {
  const shop = useShop();
  const { lang, w } = useWords();
  const who = useRole();
  const me = useStore((s) => s.device);
  const names = useStore((s) => s.links[s.active]?.names);
  // A helper takes back only what this phone wrote.
  const can = who === "owner" || (who === "helper" && e.device === me);
  return (
    <div className="row" data-off={off || undefined}>
      <div className="row-main">
        <p className="row-title">{entryText(shop, lang, e)}</p>
        <p className="row-sub">
          {e.day === shop.today ? w("today") : dateText(lang, e.day)}, {localClock(e.at)}
          {e.by === "helper" && who !== "helper" && `, ${personOn(names?.[e.device]) ?? w("helper")}`}
        </p>
      </div>
      {!off && can && e.kind !== "undo" && (
        <button type="button" className="link-b" onClick={() => undoAndSay([e.id])}>
          {w("undo")}
        </button>
      )}
      {off && <span className="small soft">{w("undone")}</span>}
    </div>
  );
}

/** A new shop has nothing to report yet, so it starts with three small jobs. */
function FirstSteps({ shop }: { shop: ShopData }) {
  const { w } = useWords();
  const counted = Object.values(shop.stockInfo).filter((x) => x.known && x.asOf).length;
  const steps = [
    { done: counted >= 5, text: w("fs_count"), sub: `${Math.min(counted, 5)}/5`, run: () => openSheet("came", "count") },
    { done: shop.credit.length > 0, text: w("fs_udhaar"), run: () => openSheet("udhaar") },
    { done: false, text: w("fs_close"), run: () => openSheet("close") },
  ];
  return (
    <div>
      <div className="block-head">
        <h2 className="h2">{w("first_steps")}</h2>
      </div>
      <div className="card">
        {steps.map((s) => (
          <button key={s.text} type="button" className="row row-do" onClick={s.run}>
            <span className="row-main">
              <span className="row-title">{s.text}</span>
            </span>
            {s.done ? <TickSign size={22} className="t-good" /> : s.sub && <span className="row-end">{s.sub}</span>}
          </button>
        ))}
      </div>
      <p className="small soft hint">{w("typical")}</p>
    </div>
  );
}
