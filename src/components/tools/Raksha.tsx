import { useMemo, useState } from "react";
import { PAYMENTS, PAYMENT_PRESETS } from "@/content/tools";
import { inr, median, raksha } from "@/lib/models";
import { InkDraw, Tick } from "../Ink";
import { InkCheck, KhataPage, SampleTag, Segmented, Slider, Stamp, linear, logScale, useChartWidth } from "./kit";

const MIN = 20;
const MAX = 10000;
const toAmount = (pos: number) => {
  const raw = MIN * Math.pow(MAX / MIN, pos / 1000);
  const step = raw < 100 ? 5 : raw < 1000 ? 10 : 50;
  return Math.round(raw / step) * step;
};
const toPos = (amount: number) => Math.round((Math.log(amount / MIN) / Math.log(MAX / MIN)) * 1000);
const hourLabel = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;

type Payment = { amount: number; newPayer: boolean; hour: number; cashBack: boolean; payer: string };

export function Raksha() {
  const [preset, setPreset] = useState("trap");
  const [pay, setPay] = useState<Payment>(() => {
    const p = PAYMENT_PRESETS.find((x) => x.id === "trap") ?? PAYMENT_PRESETS[0];
    return { amount: p.amount, newPayer: p.newPayer, hour: p.hour, cashBack: p.cashBack, payer: p.payer };
  });
  const set = (patch: Partial<Payment>) => {
    setPreset("custom");
    setPay((p) => ({ ...p, ...patch, payer: patch.newPayer === undefined ? p.payer : patch.newPayer ? "+91 98••• ••412" : "RAHUL S" }));
  };
  const pick = (id: string) => {
    const p = PAYMENT_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPreset(id);
    setPay({ amount: p.amount, newPayer: p.newPayer, hour: p.hour, cashBack: p.cashBack, payer: p.payer });
  };
  const v = useMemo(() => raksha(pay, PAYMENTS), [pay]);

  const aside =
    v.level === "normal" ? (
      <p className="kpage-ok">
        <Tick />
        {v.reasons.some((r) => r.hit)
          ? `Probably fine. One flag alone isn't enough: ${pay.newPayer ? "the amount is small" : "they have paid here before"}.`
          : "Looks normal. Nothing to do."}
      </p>
    ) : v.level === "check" ? (
      <Stamp
        stampKey="check"
        title="Check your bank app first"
        detail="Confirm the money arrived before you hand anything over."
        tilt={-0.8}
      />
    ) : (
      <Stamp
        stampKey="stop"
        title="Don't hand back cash"
        detail={`${inr(pay.amount)} from ${pay.newPayer ? "a number that never paid before" : pay.payer}${pay.cashBack ? ", now asking for cash" : ""}.`}
        tilt={-0.7}
      />
    );

  return (
    <KhataPage
      name="Raksha"
      hi="रक्षा"
      promise="Flags a payment that looks wrong, the moment it lands, and says why."
      reads={["upi"]}
      method="Rules a person can read, scored against this shop's own payments. Isolation Forest joins once there is enough history."
      limit="Galla can't unfreeze an account or give legal advice. It keeps the proof ready: the payment, the sale, the payer's history."
      aside={aside}
    >
      <div className="tool tool-raksha">
        <div className="tool-side">
          <Segmented
            label="Try a payment"
            value={preset}
            onChange={pick}
            options={[
              ...PAYMENT_PRESETS.map((p) => ({ value: p.id, label: p.label })),
              ...(preset === "custom" ? [{ value: "custom", label: "Your own" }] : []),
            ]}
            className="seg-stack"
          />
          <Slider
            label="Amount"
            value={toPos(pay.amount)}
            min={0}
            max={1000}
            onChange={(p) => set({ amount: toAmount(p) })}
            display={inr(pay.amount)}
            valueText={inr(pay.amount)}
          />
          <Segmented
            label="Who paid"
            value={pay.newPayer ? "new" : "known"}
            onChange={(x) => set({ newPayer: x === "new" })}
            options={[
              { value: "known", label: "Paid here before" },
              { value: "new", label: "First time" },
            ]}
          />
          <Slider
            label="Time"
            value={pay.hour}
            min={7}
            max={23}
            onChange={(h) => set({ hour: h })}
            display={hourLabel(pay.hour)}
            valueText={hourLabel(pay.hour)}
            marks={[{ at: 19, label: "rush" }]}
          />
          <InkCheck label="They ask for cash back" checked={pay.cashBack} onChange={(c) => set({ cashBack: c })} />
        </div>

        <div className="tool-main">
          <div className="rk-scene">
            <div className="notif" role="img" aria-label={`UPI alert: ${inr(pay.amount)} received from ${pay.payer} at ${hourLabel(pay.hour)}`}>
              <span className="notif-top" aria-hidden="true">
                <span className="notif-app">UPI app</span> · {hourLabel(pay.hour).replace(" ", ":32 ")}
              </span>
              <b className="notif-amt">{inr(pay.amount)} received</b>
              <span className="notif-from">from {pay.payer}</span>
            </div>
            {pay.cashBack && (
              <p className="notif-ask">
                “Bhaiya, galti se {inr(pay.amount)} bhej diya. Cash wapas de do na?”
              </p>
            )}
          </div>
          <PaymentChart amount={pay.amount} alarm={v.level !== "normal"} ratio={v.ratio} />
          <ul className="reasons" aria-label="What Galla checked">
            {v.reasons.map((r) => (
              <li key={r.id} data-hit={r.hit || undefined}>
                {r.hit ? (
                  <InkDraw shape="tick" className="tick reason-mark" when width={2.6} duration={0.3} color="var(--color-stamp)" />
                ) : (
                  <span className="reason-dash" aria-hidden="true" />
                )}
                <span>{r.text}</span>
                <span className="sr-only">{r.hit ? " (counts against it)" : " (fine)"}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </KhataPage>
  );
}

const BINS = 28;
const binEdge = (i: number) => 10 * Math.pow(MAX / 10, i / BINS);

function PaymentChart({ amount, alarm, ratio }: { amount: number; alarm: boolean; ratio: number }) {
  const [figRef, W] = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 12;
  const R = W - 12;
  const T = 26;
  const B = 112;
  const sx = logScale(10, MAX, L, R);
  const usual = median(PAYMENTS);
  const counts = useMemo(() => {
    const c = Array.from({ length: BINS }, () => 0);
    for (const p of PAYMENTS) {
      const i = Math.min(BINS - 1, Math.max(0, Math.floor((Math.log(p / 10) / Math.log(MAX / 10)) * BINS)));
      c[i]++;
    }
    return c;
  }, []);
  const peak = Math.max(...counts);
  const sy = linear(0, peak, B, T + 6);
  const band = (R - L) / BINS;
  const above = PAYMENTS.filter((p) => p >= amount).length;
  return (
    <figure className="chart" ref={figRef}>
      <svg viewBox={`0 0 ${W} 140`} className="chart-svg" role="img" aria-label={`This payment against the shop's last ${PAYMENTS.length} UPI payments`}>
        {counts.map((c, i) => {
          const h = B - sy(c);
          const x = L + i * band + 1;
          const w = band - 2;
          const r = Math.min(3, h);
          return (
            <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <rect x={L + i * band} y={T} width={band} height={B - T} fill="transparent" />
              {c > 0 && (
                <path
                  d={`M${x} ${B} V${B - h + r} Q${x} ${B - h} ${x + r} ${B - h} H${x + w - r} Q${x + w} ${B - h} ${x + w} ${B - h + r} V${B} Z`}
                  className="bar bar-upi"
                  data-on={hover === i || undefined}
                />
              )}
            </g>
          );
        })}
        <line x1={L} x2={R} y1={B} y2={B} className="axis" />
        {[10, 100, 1000, 10000].map((t) => (
          <text key={t} x={sx(t)} y={B + 18} textAnchor={t === 10 ? "start" : t === MAX ? "end" : "middle"} className="chart-num">
            {inr(t)}
          </text>
        ))}
        <line x1={sx(usual)} x2={sx(usual)} y1={T - 4} y2={B} className="guide" />
        <text x={sx(usual)} y={T - 10} textAnchor="middle" className="chart-label">
          usual {inr(usual)}
        </text>
        <line x1={sx(amount)} x2={sx(amount)} y1={T - 4} y2={B + 4} className={alarm ? "mark-line alarm" : "mark-line"} />
        <text
          x={sx(amount) + (amount > 2500 ? -8 : 8)}
          y={T + 8}
          textAnchor={amount > 2500 ? "end" : "start"}
          className={alarm ? "chart-alert" : "chart-val"}
        >
          this one{ratio >= 2 ? `, ${Math.round(ratio)}× usual` : ""}
        </text>
      </svg>
      <figcaption className="chart-cap">
        {hover !== null ? (
          <>
            {counts[hover]} {counts[hover] === 1 ? "payment" : "payments"} between {inr(Math.round(binEdge(hover)))} and{" "}
            {inr(Math.round(binEdge(hover + 1)))}
          </>
        ) : (
          <>
            The shop's last {PAYMENTS.length} UPI payments. {above === 0 ? "None" : above} {above === 1 ? "was" : "were"} this
            big or bigger. Point at a bar.
          </>
        )}
        <SampleTag />
      </figcaption>
    </figure>
  );
}
