/* One answer on screen: the sentence, a card that shows it, what to do about it, and how Galla knows. */
import { useId, useState, type ReactNode } from "react";
import type { Bars as BarsOf } from "../brain/answer.ts";
import type { Answer, Card, Choice, Row as RowData, SheetLine, Tone } from "../brain/index.ts";
import type { Draft as Entry } from "../data/ledger.ts";
import { t } from "../brain/format.ts";
import { copyText, shareText, useWords } from "./kit.tsx";
import { CloseSign, TickSign } from "./icons.tsx";

type Acts = {
  onAsk: (text: string) => void;
  onPick?: (c: Choice) => void;
  /** After a drafted message is copied or shared. */
  onSent?: () => void;
  /** Tick a row off: these entries are saved at once. */
  onTick?: (drafts: Entry[]) => void;
  /** A sheet that is still waiting can be changed line by line. */
  sheet?: { remove: (key: string) => void; amount: (key: string, n: number) => void; pick: (c: Choice, line: SheetLine) => void; finish: (line: SheetLine) => void };
};

export function AnswerView({ answer, acts, foot, tools, lang }: { answer: Answer; acts: Acts; foot?: ReactNode; tools?: ReactNode; lang?: string }) {
  return (
    <div className="ans" lang={lang}>
      <p className="ans-text">{answer.text}</p>
      {answer.cards.map((c, i) => (
        <CardView key={i} card={c} acts={acts} />
      ))}
      {foot}
      {answer.why ? <WhyView answer={answer} tools={tools} /> : tools && <div className="why-bar">{tools}</div>}
    </div>
  );
}

const toneClass = (t?: Tone) => (t ? `t-${t}` : "");

function Lines({ rows, onAsk, onTick }: { rows: RowData[]; onAsk?: (t: string) => void; onTick?: Acts["onTick"] }) {
  const { w } = useWords();
  const [done, setDone] = useState<number[]>([]);
  return (
    <ul>
      {rows.map((r, i) => {
        if (r.tick && onTick) {
          const on = done.includes(i);
          return (
            <li key={i} className={i ? "row-line" : undefined}>
              <button
                type="button"
                className="row row-tight pack"
                role="checkbox"
                aria-checked={on}
                aria-label={`${r.label}, ${w("mark_done")}`}
                disabled={on}
                onClick={() => {
                  setDone([...done, i]);
                  onTick(r.tick!);
                }}
              >
                <span className="tick" aria-hidden="true">
                  {on && <TickSign size={18} />}
                </span>
                <span className="row-main">
                  <span className="row-title">{r.label}</span>
                  {r.sub && <span className={`row-sub ${toneClass(r.tone)}`}>{r.sub}</span>}
                </span>
                {r.value && <span className="row-end">{r.value}</span>}
              </button>
            </li>
          );
        }
        const body = (
          <>
            <span className="row-main">
              <span className="row-title">{r.label}</span>
              {r.sub && <span className={`row-sub ${toneClass(r.tone)}`}>{r.sub}</span>}
            </span>
            {r.value && <span className={`row-end ${r.sub ? "" : toneClass(r.tone)}`}>{r.value}</span>}
          </>
        );
        return (
          <li key={i} className={i ? "row-line" : undefined}>
            {r.ask && onAsk ? (
              <button type="button" className="row row-tight" onClick={() => onAsk(r.ask!)}>
                {body}
              </button>
            ) : (
              <div className="row row-tight">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CardView({ card: c, acts }: { card: Card; acts: Acts }) {
  const { lang, w } = useWords();
  switch (c.kind) {
    case "stat":
      return (
        <div className="card">
          <p className="sum">
            <span>{c.label}</span>
            <b className="num">{c.value}</b>
          </p>
          {c.split && c.split.some((x) => x.share > 0) && (
            <dl className="parts">
              {c.split
                .filter((x) => x.share > 0)
                .map((x) => (
                  <div key={x.key}>
                    <dt>{x.label}</dt>
                    <dd className="num">{x.value}</dd>
                  </div>
                ))}
            </dl>
          )}
          {c.bars && <Bars bars={c.bars} />}
        </div>
      );
    case "rows":
      return (
        <div className="card">
          {c.title && <p className="card-title">{c.title}</p>}
          <Lines rows={c.rows} onAsk={acts.onAsk} onTick={acts.onTick} />
          {c.more && <p className="card-more">{c.more}</p>}
        </div>
      );
    case "stock":
      return (
        <div className="card">
          <p className="sum">
            <span>
              {c.name}
              <small>{c.visit}</small>
            </span>
            <b className="num">
              {c.qty}
              <small className={toneClass(c.tone)}>{c.lasts}</small>
            </b>
          </p>
        </div>
      );
    case "reorder":
      return (
        <div className="card">
          <p className="card-title">
            {c.title}
            <span className="soft">{c.when}</span>
          </p>
          <Lines rows={c.lines.map((l) => ({ label: l.name, value: l.qty, sub: l.cost, tone: l.tone === "bad" || l.tone === "warn" ? undefined : l.tone }))} />
          {c.more && <p className="card-more">{c.more}</p>}
          {(c.total || c.approved) && (
            <p className="card-total">
              <span>
                {t(lang, "l_total")}
                {c.approved && <TickSign size={19} className="t-good" />}
              </span>
              <span className="num">{c.total}</span>
            </p>
          )}
        </div>
      );
    case "payment":
      return (
        <div className="card pay" data-level={c.level}>
          <p className="pay-word">{c.levelText}</p>
          <p className="sum">
            <span>
              {c.payer}
              <small>{c.when}</small>
            </span>
            <b className="num">{c.amount}</b>
          </p>
          {/* What speaks against it comes first. */}
          <ul className="reasons">
            {[...c.reasons]
              .sort((a, b) => Number(b.hit) - Number(a.hit))
              .map((r) => (
                <li key={r.text} data-hit={r.hit || undefined}>
                  {r.text}
                </li>
              ))}
          </ul>
        </div>
      );
    case "draft":
      return <Draft to={c.to} body={c.body} onSent={acts.onSent} />;
    case "packing":
      return <Packing lines={c.lines} total={c.total} />;
    case "decisions":
      return (
        <div className="card">
          {c.items.map((d) => (
            <button key={d.id} type="button" className="row" onClick={() => acts.onAsk(d.askText)}>
              <span className="row-main">
                <span className="row-title" style={{ display: "block" }}>
                  {d.title}
                </span>
                <span className="row-sub" style={{ display: "block" }}>
                  {d.detail}
                </span>
              </span>
            </button>
          ))}
        </div>
      );
    case "slip":
      return <Slip card={c} onAsk={acts.onAsk} />;
    case "sheet":
      return <EntrySheet lines={c.lines} ways={c.ways} acts={acts} />;
    case "confirm":
      return (
        <div className="card">
          <Lines rows={c.rows} />
        </div>
      );
    case "choose":
      return (
        <div className="says">
          {c.options.map((o) => (
            <button key={o.label} type="button" onClick={() => acts.onPick?.(o)}>
              {(o.is?.name || o.plus) && "+ "}
              {o.label}
            </button>
          ))}
        </div>
      );
    case "examples":
      return (
        <div className="says">
          {c.items.map((x) => (
            <button key={x} type="button" onClick={() => acts.onAsk(x)}>
              {x}
            </button>
          ))}
        </div>
      );
  }
  // Every kind above returns; this keeps the type checker honest when one is added.
  return <p>{w("try_again")}</p>;
}

/** A sum on paper: the parts, the line, the result, and the notes to hand back, in the colours real ones have. */
function Slip({ card: c, onAsk }: { card: Extract<Card, { kind: "slip" }>; onAsk?: (t: string) => void }) {
  const { w } = useWords();
  return (
    <div className="card slip">
      {c.rows.length > 0 && <Lines rows={c.rows} onAsk={onAsk} />}
      <p className="slip-total" data-tone={c.total.tone}>
        <span>{c.total.label}</span>
        <span className="num">{c.total.value}</span>
      </p>
      {c.notes && c.notes.length > 0 && (
        <div className="slip-notes">
          <p className="small soft">{w("give_notes")}</p>
          <Cash notes={c.notes} />
        </div>
      )}
    </div>
  );
}

/** Notes and coins, so the change can be counted out at a glance. */
export function Cash({ notes }: { notes: [note: number, count: number][] }) {
  return (
    <ul className="cash">
      {notes.map(([n, k]) => (
        <li key={n} aria-label={`₹${n} × ${k}`}>
          <span className="cash-n num" data-note={n} data-coin={n < 10 || undefined} data-many={k > 1 || undefined} aria-hidden="true">
            {n}
          </span>
          {k > 1 && (
            <span className="small num" aria-hidden="true">
              × {k}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Money that came back is told apart from money that went out. */
const cameIn = (drafts: Entry[]) => drafts.some((d) => (d.kind === "credit" && d.data.amount < 0) || d.kind === "sale");

/** What was said in one breath, one entry to a line. Each can be taken off or given another figure. */
function EntrySheet({ lines, ways, acts }: { lines: SheetLine[]; ways?: { given: string; paid: string }; acts: Acts }) {
  const { w } = useWords();
  const [edit, setEdit] = useState<{ key: string; text: string }>();
  const can = acts.sheet;
  const save = () => {
    const n = Number(edit?.text);
    if (edit && n > 0) can?.amount(edit.key, n);
    setEdit(undefined);
  };
  return (
    <div className="card entries" data-can={(can && !ways) || undefined}>
      <ul>
        {lines.map((x, i) => {
          const ready = x.drafts.length > 0;
          const whole = ready && x.amount !== undefined && Number.isInteger(x.amount) && x.amount > 0;
          return (
            <li key={x.key} className={`row row-tight entry ${i ? "row-line" : ""}`} data-open={!ready || undefined}>
              <span className="row-main">
                <span className="row-title">{x.label}</span>
                {ready ? x.sub && <span className={`row-sub ${cameIn(x.drafts) ? "t-good" : ""}`}>{x.sub}</span> : !(can && x.options) && <span className="row-sub">{ways ? x.said : (x.need ?? w("finish"))}</span>}
                {!ready && !ways && can && !x.options && (
                  <button type="button" className="b b-sm entry-finish" onClick={() => can.finish(x)}>
                    {w("finish")}
                  </button>
                )}
                {!ready && !ways && can && x.options && (
                  <span className="chip-row entry-options">
                    {x.options.map((o) => (
                      <button key={o.label} type="button" className="chip" onClick={() => can.pick(o, x)}>
                        {o.is?.name && "+ "}
                        {o.label}
                      </button>
                    ))}
                  </span>
                )}
              </span>
              {edit?.key === x.key ? (
                <form
                  className="entry-edit"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <input className="inp num" inputMode="decimal" autoFocus aria-label={w("change_amount")} value={edit.text} onFocus={(e) => e.target.select()} onChange={(e) => setEdit({ key: x.key, text: e.target.value.replace(/[^\d.]/g, "").slice(0, 8) })} />
                  <button type="submit" className="icon-b" aria-label={w("save")}>
                    <TickSign size={22} />
                  </button>
                </form>
              ) : (
                <>
                  {x.value &&
                    (can && whole ? (
                      <button type="button" className="row-end entry-value" aria-label={`${x.value}, ${w("change_amount")}`} onClick={() => setEdit({ key: x.key, text: String(x.amount) })}>
                        {x.value}
                      </button>
                    ) : (
                      <span className="row-end">{x.value}</span>
                    ))}
                  {can && !ways && (
                    <button type="button" className="icon-b entry-off" aria-label={`${w("remove")}: ${x.label}`} onClick={() => can.remove(x.key)}>
                      <CloseSign size={16} />
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {ways && (
        <div className="b-row b-row-fill entries-ways">
          <button type="button" className="b b-main" onClick={() => acts.onAsk(ways.given)}>
            {w("give_udhaar")}
          </button>
          <button type="button" className="b" onClick={() => acts.onAsk(ways.paid)}>
            {w("got_paid")}
          </button>
        </div>
      )}
    </div>
  );
}

/** Seven days side by side. Tap one to read it. */
export function Bars({ bars }: { bars: BarsOf }) {
  const max = Math.max(1, ...bars.items.map((b) => b.value));
  const now = bars.items.findIndex((b) => b.now);
  const [on, setOn] = useState(now >= 0 ? now : bars.items.length - 1);
  const cur = bars.items[Math.min(on, bars.items.length - 1)];
  return (
    <figure className="bars" aria-label={bars.label}>
      <figcaption className="num" aria-live="polite">
        {cur?.text}
      </figcaption>
      <div className="bars-row">
        {bars.items.map((b, i) => (
          <button key={i} type="button" aria-label={b.text} aria-pressed={i === on} data-now={b.now || undefined} onClick={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
            <span style={{ height: `${Math.max(3, (b.value / max) * 100)}%` }} />
            {!bars.ends && <small>{b.label.slice(0, 3)}</small>}
          </button>
        ))}
      </div>
      {bars.ends && (
        <p className="bars-ends">
          <span>{bars.ends[0]}</span>
          <span>{bars.ends[1]}</span>
        </p>
      )}
    </figure>
  );
}

function Draft({ to, body, onSent }: { to: string; body: string; onSent?: () => void }) {
  const { w } = useWords();
  const [text, setText] = useState(body);
  const [done, setDone] = useState(false);
  return (
    <div className="draft">
      <label>
        <span className="small soft">{to}</span>
        <textarea value={text} rows={Math.ceil(text.length / 38) + 1} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="b-row b-row-fill">
        <button
          type="button"
          className="b b-main"
          onClick={async () => {
            if (await copyText(text)) {
              setDone(true);
              window.setTimeout(() => setDone(false), 2200);
              onSent?.();
            }
          }}
        >
          {done ? w("copied") : w("copy")}
        </button>
        <button type="button" className="b" onClick={() => void shareText(text).then(onSent)}>
          {w("share")}
        </button>
      </div>
    </div>
  );
}

function Packing({ lines, total }: { lines: { name: string; qty: string; amount: string; tone?: Tone; note?: string }[]; total: string }) {
  const [packed, setPacked] = useState<number[]>([]);
  return (
    <div className="card">
      <ul>
        {lines.map((l, i) => {
          const on = packed.includes(i);
          return (
            <li key={i} className={i ? "row-line" : undefined}>
              <button type="button" className="row row-tight pack" role="checkbox" aria-checked={on} onClick={() => setPacked(on ? packed.filter((x) => x !== i) : [...packed, i])}>
                <span className="tick" aria-hidden="true">
                  {on && <TickSign size={18} />}
                </span>
                <span className="row-main">
                  <span className="row-title">{l.name}</span>
                  <span className={`row-sub ${toneClass(l.tone)}`}>{[l.qty, l.note].filter(Boolean).join(", ")}</span>
                </span>
                <span className="row-end">{l.amount}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="card-total">
        <span className="small soft num">
          {packed.length}/{lines.length}
        </span>
        <span className="num">{total}</span>
      </p>
    </div>
  );
}

function WhyView({ answer, tools }: { answer: Answer; tools?: ReactNode }) {
  const { w } = useWords();
  const [open, setOpen] = useState(false);
  const id = useId();
  const y = answer.why!;
  return (
    <div className="why">
      <div className="why-bar">
        <button type="button" className="link-b" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {w("how_i_know")}
        </button>
        {tools}
      </div>
      <div id={id} hidden={!open} className="why-in">
        <p className="small">{y.text}</p>
        {y.rows.length > 0 && (
          <div className="card">
            <Lines rows={y.rows} />
          </div>
        )}
        {y.sources.map(
          (s, i) =>
            s.rows.length > 0 && (
              <div key={i} className="card">
                <p className="card-title">{s.label}</p>
                <Lines rows={s.rows} />
                {s.more && <p className="card-more">{s.more}</p>}
              </div>
            ),
        )}
      </div>
    </div>
  );
}
