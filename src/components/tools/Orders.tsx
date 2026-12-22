import { useMemo, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { CATALOGUE, ORDER_HOUSEHOLDS, ORDER_SAMPLES, UDHAAR, type Udhaar } from "@/content/tools";
import { inr, readOrder, type ParsedOrder } from "@/lib/models";
import { KhataPage, SampleTag, Segmented, Stamp, linear } from "./kit";

export function Orders() {
  const [sample, setSample] = useState(0);
  const [text, setText] = useState(ORDER_SAMPLES[0].text);
  const [hhId, setHhId] = useState(ORDER_SAMPLES[0].household);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const hh = ORDER_HOUSEHOLDS.find((h) => h.id === hhId) ?? ORDER_HOUSEHOLDS[0];
  const order = useMemo(() => readOrder(text, CATALOGUE, hh.usual, answers), [text, hh, answers]);

  const pickSample = (i: number) => {
    setSample(i);
    setText(ORDER_SAMPLES[i].text);
    setHhId(ORDER_SAMPLES[i].household);
    setAnswers({});
  };

  const oldest = [...UDHAAR].sort((a, b) => b.days - a.days)[0];

  return (
    <KhataPage
      name="Orders and udhaar"
      hi="ऑर्डर और उधार"
      promise="Turns chats into packing lists, and keeps udhaar in view with polite reminders drafted."
      reads={["wa", "khata"]}
      method="In Galla a language model reads the message. Prices, totals and udhaar ages are worked out by code. This page uses a small word list in your browser."
      limit="Reminders are drafted, never sent on their own."
      aside={
        <Stamp
          stampKey="udhaar"
          title={`Remind ${oldest.name}?`}
          detail={`${inr(oldest.amount)} udhaar, ${oldest.days} days old.`}
          tilt={1.1}
        />
      }
    >
      <div className="tool tool-orders">
        <div className="tool-side">
          <fieldset className="chips">
            <legend className="ctl-label">Try a message</legend>
            {ORDER_SAMPLES.map((s, i) => (
              <button key={s.label} type="button" className="chip" aria-pressed={sample === i} onClick={() => pickSample(i)}>
                {s.label}
              </button>
            ))}
          </fieldset>
          <Segmented
            label="From"
            value={hhId}
            onChange={(v) => {
              setHhId(v);
              setAnswers({});
            }}
            options={ORDER_HOUSEHOLDS.map((h) => ({ value: h.id, label: h.name }))}
          />
          <label className="ctl-label" htmlFor="order-text">
            The WhatsApp message (type your own)
          </label>
          <textarea
            id="order-text"
            className="order-input"
            rows={3}
            value={text}
            spellCheck={false}
            onChange={(e) => {
              setText(e.target.value);
              setSample(-1);
            }}
          />
          <p className="hint">Hindi words in Latin letters work: do kilo, aadha, darjan, aur.</p>
        </div>

        <div className="tool-main order-main">
          <div className="wa-bubble">
            <span className="wa-who">{hh.name} · WhatsApp</span>
            <Highlighted order={order} active={active} text={text} />
          </div>
          <PackingList
            order={order}
            active={active}
            onActive={setActive}
            onAnswer={(cat, id) => setAnswers((a) => ({ ...a, [cat]: id }))}
            who={hh.name}
          />
        </div>

        <UdhaarBook />
      </div>
    </KhataPage>
  );
}

function Highlighted({ order, active, text }: { order: ParsedOrder; active: string | null; text: string }) {
  const owner = new Map<number, { key: string; ask: boolean }>();
  for (const l of order.lines) for (const t of l.tokens) owner.set(t, { key: l.key, ask: false });
  for (const q of order.questions) for (const t of q.tokens) owner.set(t, { key: q.key, ask: true });
  const out: ReactNode[] = [];
  let at = 0;
  order.tokens.forEach((tok, i) => {
    if (tok.start > at) out.push(text.slice(at, tok.start));
    const o = owner.get(i);
    out.push(
      o ? (
        <mark key={i} className={o.ask ? "hl hl-ask" : "hl"} data-on={active === o.key || undefined}>
          {tok.text}
        </mark>
      ) : (
        tok.text
      ),
    );
    at = tok.end;
  });
  if (at < text.length) out.push(text.slice(at));
  return <p className="wa-text">{out.length ? out : <span className="hint">Type a message to read it.</span>}</p>;
}

function PackingList({
  order,
  active,
  onActive,
  onAnswer,
  who,
}: {
  order: ParsedOrder;
  active: string | null;
  onActive: (k: string | null) => void;
  onAnswer: (category: string, id: string) => void;
  who: string;
}) {
  const [copied, setCopied] = useState(false);
  const asText = [
    `Packing list · ${who}`,
    ...order.lines.map((l) => `${l.qtyLabel} ${l.item.name} — ${inr(l.amount)}`),
    `Total — ${inr(order.total)}`,
  ].join("\n");
  const copy = () => {
    navigator.clipboard?.writeText(asText).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      },
      () => setCopied(false),
    );
  };
  return (
    <div className="packing">
      <div className="packing-head">
        <span className="ctl-label">Packing list</span>
        <button type="button" className="link-btn" onClick={copy} disabled={!order.lines.length}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <table className="ledger packing-table" aria-live="polite">
        <caption className="sr-only">Packing list read from the message</caption>
        <tbody>
          {order.lines.map((l) => (
            <tr
              key={l.key}
              data-on={active === l.key || undefined}
              onPointerEnter={() => onActive(l.key)}
              onPointerLeave={() => onActive(null)}
              tabIndex={0}
              onFocus={() => onActive(l.key)}
              onBlur={() => onActive(null)}
            >
              <td className="hand pk-qty">{l.qtyLabel}</td>
              <td className="hand pk-item">
                {l.item.name}
                {l.note && <span className="pk-note">{l.note}</span>}
              </td>
              <td className="hand num">{inr(l.amount)}</td>
            </tr>
          ))}
          {!order.lines.length && (
            <tr>
              <td colSpan={3} className="hint">
                No items read yet.
              </td>
            </tr>
          )}
          <tr className="pk-total">
            <th scope="row" colSpan={2}>
              Total
            </th>
            <td className="hand num">{inr(order.total)}</td>
          </tr>
        </tbody>
      </table>
      {order.questions.map((q) => (
        <div key={q.key} className="ask" onPointerEnter={() => onActive(q.key)} onPointerLeave={() => onActive(null)}>
          <span className="ask-label">One question</span>
          <span className="ask-text">{q.text}</span>
          {q.options && q.category ? (
            <span className="ask-opts">
              {q.options.map((o) => (
                <button key={o.id} type="button" className="chip" onClick={() => onAnswer(q.category ?? "", o.id)}>
                  {o.name}
                </button>
              ))}
            </span>
          ) : (
            <span className="hint">Galla asks the shop once and remembers the answer.</span>
          )}
        </div>
      ))}
      <SampleTag>Sample prices</SampleTag>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function draft(u: Udhaar, tone: "polite" | "firm") {
  return tone === "polite"
    ? `Namaste ${u.name}! Ramesh Kirana se. ${cap(u.what)} ka ${inr(u.amount)} ka hisaab baaki hai. Jab suvidha ho, UPI kar dijiye. Dhanyavaad!`
    : `Namaste ${u.name}. ${cap(u.what)} ka ${inr(u.amount)}, ${u.days} din se baaki hai. Is hafte tak de dijiye, taaki khaata saaf rahe. Ramesh Kirana`;
}

function UdhaarBook() {
  const sorted = [...UDHAAR].sort((a, b) => b.days - a.days);
  const [id, setId] = useState(sorted[0].id);
  const [tone, setTone] = useState<"polite" | "firm">("polite");
  const [copied, setCopied] = useState(false);
  const u = sorted.find((x) => x.id === id) ?? sorted[0];
  const total = sorted.reduce((s, x) => s + x.amount, 0);
  const old = sorted.filter((x) => x.days > 30).reduce((s, x) => s + x.amount, 0);
  const sx = linear(0, 60, 0, 100);
  const text = draft(u, tone);
  return (
    <div className="udhaar">
      <div className="udhaar-list">
        <div className="udhaar-head">
          <span className="ctl-label">Udhaar, oldest first</span>
          <span className="udhaar-sum">
            {inr(total)} open · <b>{inr(old)}</b> over 30 days
          </span>
        </div>
        <fieldset className="ud-rows">
          <legend className="sr-only">Choose a household to draft a reminder</legend>
          {sorted.map((x) => (
            <label key={x.id} className="ud" data-on={x.id === id || undefined}>
              <input type="radio" name="udhaar" className="sr-only" checked={x.id === id} onChange={() => setId(x.id)} />
              <span className="ud-name">{x.name}</span>
              <span className="ud-amt hand">{inr(x.amount)}</span>
              <span className="ud-age" aria-hidden="true">
                <span className="ud-bar" style={{ width: `${sx(Math.min(x.days, 60))}%` }} data-old={x.days > 30 || undefined} />
                <span className="ud-30" style={{ left: `${sx(30)}%` }} />
              </span>
              <span className="ud-days">{x.days === 1 ? "1 day" : `${x.days} days`}</span>
            </label>
          ))}
        </fieldset>
        <p className="chart-cap">
          Bars show age; the line marks 30 days. <SampleTag>Sample khata</SampleTag>
        </p>
      </div>
      <div className="udhaar-draft">
        <Segmented
          label={`Reminder for ${u.name}`}
          value={tone}
          onChange={setTone}
          options={[
            { value: "polite", label: "Polite" },
            { value: "firm", label: "Firmer" },
          ]}
        />
        <p className="draft" aria-live="polite">
          {text}
        </p>
        <div className="draft-foot">
          <span className="hint">You send it from WhatsApp, with your own tap.</span>
          <button
            type="button"
            className="link-btn"
            onClick={() =>
              navigator.clipboard?.writeText(text).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              })
            }
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? "Copied" : "Copy text"}
          </button>
        </div>
      </div>
    </div>
  );
}
