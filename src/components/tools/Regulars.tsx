import { useMemo, useRef, useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import { HOUSEHOLDS, type Household } from "@/content/tools";
import { clamp, inr, pAlive, regularsCall, rhythm } from "@/lib/models";
import { SOURCES } from "@/lib/sources";
import { useMedia } from "../state";
import { KhataPage, SampleTag, Slider, Stamp, linear, useChartWidth, Tick } from "./kit";

const MAX_QUIET = 40;

export function Regulars() {
  const [hid, setHid] = useState("sharma");
  const [quietBy, setQuietBy] = useState<Record<string, number>>({});
  const h = HOUSEHOLDS.find((x) => x.id === hid) ?? HOUSEHOLDS[0];
  const r = useMemo(() => rhythm(h.visits.map((v) => v.ago)), [h]);
  const quiet = quietBy[hid] ?? r.lastAgo;
  const setQuiet = (d: number) => setQuietBy((m) => ({ ...m, [hid]: clamp(Math.round(d), 0, MAX_QUIET) }));
  const p = pAlive(r.x, r.tx, r.tx + quiet);
  const call = regularsCall(p);
  const stake = (1 - p) * h.monthly;
  const times = quiet / r.usualGap;

  const decision =
    call === "usual" ? (
      <p className="kpage-ok">
        <Tick />
        Nothing to do. {h.name} comes as usual.
      </p>
    ) : (
      <Stamp
        stampKey={`${hid}-${call}`}
        title={call === "remind" ? `Remind ${h.name}?` : `Call ${h.name}?`}
        detail={
          call === "remind"
            ? `No visit in ${quiet} days. Usually every ${r.usualGap}.`
            : `${quiet} days quiet, ${Math.round(times)} times the usual gap.`
        }
      />
    );

  return (
    <KhataPage
      name="Regulars"
      promise="Notices when a regular goes quiet, and ranks them by rupees at stake."
      reads={["upi", "wa", "khata"]}
      method="BG/NBD on the shop's own households: how likely a household is still a regular, given how often it came and how long it has been quiet."
      limit="It can't know why someone stopped coming. You decide whether to remind, make an offer, or let it go."
      aside={decision}
    >
      <div className="tool tool-regulars">
        <div className="tool-side">
          <fieldset className="hh-list">
            <legend className="ctl-label">Households</legend>
            {HOUSEHOLDS.map((x) => (
              <HouseholdRow key={x.id} h={x} on={x.id === hid} quiet={quietBy[x.id]} onPick={() => setHid(x.id)} />
            ))}
            <SampleTag>Sample households</SampleTag>
          </fieldset>
          <dl className="readout">
            <div>
              <dt>Usually comes</dt>
              <dd>every {r.usualGap} days</dd>
            </div>
            <div>
              <dt>Still a regular</dt>
              <dd className="readout-big">{Math.round(p * 100)}%</dd>
            </div>
            <div>
              <dt>Worth to the shop</dt>
              <dd>{inr(h.monthly)} a month</dd>
            </div>
            <div>
              <dt>At stake this month</dt>
              <dd>{inr(stake)}</dd>
            </div>
          </dl>
        </div>

        <div className="tool-main">
          <RhythmStrip h={h} quiet={quiet} />
          <AliveCurve x={r.x} tx={r.tx} quiet={quiet} actual={r.lastAgo} onQuiet={setQuiet} />
          <Slider
            label="Days since the last visit"
            value={quiet}
            min={0}
            max={MAX_QUIET}
            onChange={setQuiet}
            display={`${quiet} days`}
            valueText={`${quiet} days since the last visit`}
            marks={[{ at: r.lastAgo, label: "today" }]}
          />
        </div>
      </div>
    </KhataPage>
  );
}

function HouseholdRow({ h, on, quiet, onPick }: { h: Household; on: boolean; quiet?: number; onPick: () => void }) {
  const r = rhythm(h.visits.map((v) => v.ago));
  const d = quiet ?? r.lastAgo;
  const p = pAlive(r.x, r.tx, r.tx + d);
  const call = regularsCall(p);
  return (
    <label className="hh" data-on={on || undefined}>
      <input type="radio" name="household" className="sr-only" checked={on} onChange={onPick} />
      <span className="hh-name">
        {h.name} <small>{h.flat}</small>
      </span>
      <span className="hh-quiet">{d === 0 ? "came today" : `quiet ${d} days`}</span>
      <span className="hh-p" data-call={call}>
        {Math.round(p * 100)}%
      </span>
    </label>
  );
}

function RhythmStrip({ h, quiet }: { h: Household; quiet: number }) {
  const [figRef, W] = useChartWidth();
  const touch = useMedia("(hover: none)");
  const k = W < 460 ? 0.78 : 1;
  const r = rhythm(h.visits.map((v) => v.ago));
  const [hover, setHover] = useState<number | null>(null);
  const x = linear(0, r.tx + MAX_QUIET, 16, W - 16);
  const today = r.tx + quiet;
  const base = 62;
  const gapWide = quiet >= 2 * r.usualGap;
  const shown = hover !== null ? h.visits[hover] : null;
  return (
    <figure className="chart" ref={figRef}>
      <svg viewBox={`0 0 ${W} 108`} className="chart-svg" role="img" aria-label={`${h.name}'s visits over the last ${r.firstAgo} days`}>
        <line x1={16} x2={W - 16} y1={base} y2={base} className="axis" />
        {Array.from({ length: Math.floor((r.tx + MAX_QUIET) / 7) + 1 }, (_, w) => (
          <line key={w} x1={x(w * 7)} x2={x(w * 7)} y1={base} y2={base + 5} className="axis" />
        ))}
        {h.visits.map((v, i) => {
          const cx = x(r.firstAgo - v.ago);
          const ink = SOURCES[v.source].ink;
          return (
            <g
              key={i}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              className="mark"
              data-on={hover === i || undefined}
            >
              <rect x={cx - 8} y={28} width={16} height={40} fill="transparent" />
              {v.source === "upi" && <rect x={cx - 2 * k} y={40} width={4 * k} height={22} rx={2 * k} fill={ink} />}
              {v.source === "wa" && <circle cx={cx} cy={52} r={5.5 * k} fill={ink} />}
              {v.source === "khata" && (
                <rect x={cx - 4.5 * k} y={52 - 4.5 * k} width={9 * k} height={9 * k} fill={ink} transform={`rotate(45 ${cx} 52)`} />
              )}
            </g>
          );
        })}
        <line x1={x(today)} x2={x(today)} y1={22} y2={base + 10} className="today-line" />
        <text x={x(today)} y={16} textAnchor="middle" className="chart-label">
          today
        </text>
        {quiet > 0 && (
          <g className={gapWide ? "gap gap-wide" : "gap"}>
            <path
              d={`M${x(r.tx) + 6} 80 V86 H${x(today) - 4} V80`}
              fill="none"
            />
            <text x={(x(r.tx) + x(today)) / 2} y={104} textAnchor="middle" className="chart-hand">
              {quiet} days{gapWide ? ", nothing" : ""}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="chart-cap">
        {shown ? (
          <>
            <span className="src" style={{ color: SOURCES[shown.source].ink }}>
              {SOURCES[shown.source].label}
            </span>{" "}
            {inr(shown.amount)}, {shown.ago} days ago
          </>
        ) : (
          <>
            <span className="key key-upi">UPI</span>
            <span className="key key-wa">WhatsApp</span>
            <span className="key key-khata">Khata</span>
            <span className="chart-cap-note">{touch ? "Tap a visit" : "Point at a visit"}</span>
          </>
        )}
      </figcaption>
    </figure>
  );
}

function AliveCurve({
  x: visits,
  tx,
  quiet,
  actual,
  onQuiet,
}: {
  x: number;
  tx: number;
  quiet: number;
  actual: number;
  onQuiet: (d: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [figRef, W] = useChartWidth();
  const L = 46;
  const R = W - 14;
  const T = 12;
  const B = 168;
  const sx = linear(0, MAX_QUIET, L, R);
  const sy = linear(0, 1, B, T);
  const pts = Array.from({ length: MAX_QUIET * 2 + 1 }, (_, i) => i / 2);
  const d = pts.map((q, i) => `${i ? "L" : "M"}${sx(q).toFixed(1)} ${sy(pAlive(visits, tx, tx + q)).toFixed(1)}`).join(" ");
  const p = pAlive(visits, tx, tx + quiet);

  const fromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    onQuiet(((vx - L) / (R - L)) * MAX_QUIET);
  };

  return (
    <figure className="chart" ref={figRef}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} 196`}
        className="chart-svg chart-drag"
        role="img"
        aria-label={`Chance the household is still a regular: ${Math.round(p * 100)} percent after ${quiet} quiet days`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && fromPointer(e)}
      >
        <rect x={L} y={sy(1)} width={R - L} height={sy(0.75) - sy(1)} className="zone zone-usual" />
        <rect x={L} y={sy(0.75)} width={R - L} height={sy(0.4) - sy(0.75)} className="zone zone-remind" />
        <rect x={L} y={sy(0.4)} width={R - L} height={sy(0) - sy(0.4)} className="zone zone-call" />
        {[0, 0.4, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={L} x2={R} y1={sy(v)} y2={sy(v)} className={v === 0 ? "axis" : "grid"} />
            <text x={L - 8} y={sy(v) + 4} textAnchor="end" className="chart-num">
              {Math.round(v * 100)}%
            </text>
          </g>
        ))}
        <text x={R - 6} y={sy(0.87) + 4} textAnchor="end" className="zone-label">
          comes as usual
        </text>
        <text x={R - 6} y={sy(0.575) + 4} textAnchor="end" className="zone-label">
          remind
        </text>
        <text x={R - 6} y={sy(0.2) + 4} textAnchor="end" className="zone-label">
          call
        </text>
        {(W < 420 ? [0, 10, 20, 40] : [0, 10, 20, 30, 40]).map((v) => (
          <text key={v} x={sx(v)} y={B + 18} textAnchor={v === 40 ? "end" : "middle"} className="chart-num" dx={v === 40 ? 6 : 0}>
            {v === 40 ? "40 days quiet" : v}
          </text>
        ))}
        <path d={d} className="curve" />
        <line x1={sx(actual)} x2={sx(actual)} y1={B} y2={B + 6} className="axis" />
        <line x1={sx(quiet)} x2={sx(quiet)} y1={sy(p)} y2={B} className="guide" />
        <motion.circle
          cx={sx(quiet)}
          cy={sy(p)}
          r={6.5}
          className="point"
          initial={false}
          animate={{ cx: sx(quiet), cy: sy(p) }}
          transition={{ type: "spring", stiffness: 600, damping: 40 }}
        />
        <text x={sx(quiet) + (quiet > 34 ? -12 : 12)} y={sy(p) - 10} textAnchor={quiet > 34 ? "end" : "start"} className="chart-val">
          {Math.round(p * 100)}%
        </text>
      </svg>
      <figcaption className="chart-cap">
        Chance this household is still a regular, by days quiet. Drag on the chart or use the slider.
      </figcaption>
    </figure>
  );
}
