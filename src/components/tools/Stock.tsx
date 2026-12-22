import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { STOCK_ITEMS, type StockItem } from "@/content/tools";
import { planStock, sbaRate } from "@/lib/models";
import { KhataPage, SampleTag, Segmented, Slider, Stamp, linear, useChartWidth } from "./kit";

/** The sample shop's day: a Tuesday. */
const TODAY = 2;
const CYCLE = 7;
const SAFETY = 2;

const plural = (n: number, name: string) =>
  n === 1 ? name : name.replace(/^(\w+)/, (w) => (/(x|s|ch)$/.test(w) ? `${w}es` : `${w}s`));

type Setup = { shelf: number; toVisit: number; order: number | null };

export function Stock() {
  const [id, setId] = useState(STOCK_ITEMS[0].id);
  const item = STOCK_ITEMS.find((s) => s.id === id) ?? STOCK_ITEMS[0];
  const [setups, setSetups] = useState<Record<string, Setup>>({});
  const setup: Setup = setups[id] ?? {
    shelf: item.onShelf,
    toVisit: (item.visitDay - TODAY + 7) % 7 || 7,
    order: null,
  };
  const update = (patch: Partial<Setup>) => setSetups((m) => ({ ...m, [id]: { ...setup, ...patch } }));

  const rate = useMemo(() => sbaRate(item.sales, item.stockout), [item]);
  const base = planStock({ rate, onShelf: setup.shelf, toVisit: setup.toVisit, cycle: CYCLE, packSize: item.packSize, safety: SAFETY });
  const order = setup.order ?? base.suggested;
  const plan = planStock({
    rate,
    onShelf: setup.shelf,
    toVisit: setup.toVisit,
    cycle: CYCLE,
    packSize: item.packSize,
    safety: SAFETY,
    order,
  });
  const nextVisit = setup.toVisit + CYCLE;
  const out = plan.runsOutDay;
  const outEarly = out !== null && out < nextVisit;
  const beforeFirst = out !== null && out < setup.toVisit;

  const shelfMax = Math.max(item.onShelf * 3, Math.ceil(rate * 10));

  return (
    <KhataPage
      name="Stock"
      hi="माल"
      promise="Knows what runs out before the salesman comes, and how much to order."
      reads={["bill", "wa", "voice"]}
      method="Croston with the Syntetos-Boylan correction, built for items bought in lumps and gaps. Days the shelf was empty are left out, because an empty shelf sells nothing."
      limit="Without item-level cash sales it learns from what you buy and what your closing note says ran out."
      aside={
        <Stamp
          stampKey={`${id}-${base.suggested}`}
          title={`Make it ${base.suggested} ${plural(base.suggested, item.packName)} of ${item.short}?`}
          detail={
            item.id === "maggi"
              ? "Last week it ran out 2 days before the salesman."
              : `Sells about ${rate.toFixed(1)} a day. Lasts to the next visit, with ${SAFETY} days spare.`
          }
          tilt={0.9}
        />
      }
    >
      <div className="tool tool-stock">
        <div className="tool-side">
          <Segmented
            label="Item"
            value={id}
            onChange={setId}
            options={STOCK_ITEMS.map((s) => ({ value: s.id, label: s.short }))}
          />
          <Slider
            label="On the shelf now"
            value={setup.shelf}
            min={0}
            max={shelfMax}
            onChange={(v) => update({ shelf: v })}
            display={`${setup.shelf} ${item.packSize > 1 ? "packs" : plural(setup.shelf, item.packName)}`}
          />
          <Slider
            label="Days until the salesman"
            value={setup.toVisit}
            min={1}
            max={7}
            onChange={(v) => update({ toVisit: v })}
            display={`${setup.toVisit} ${setup.toVisit === 1 ? "day" : "days"}`}
          />
          <div className="stepper">
            <span className="ctl-label" id={`order-${id}`}>
              Order this visit
            </span>
            <div className="stepper-row" role="group" aria-labelledby={`order-${id}`}>
              <button
                type="button"
                className="step-btn"
                aria-label="One less"
                disabled={order <= 0}
                onClick={() => update({ order: Math.max(0, order - 1) })}
              >
                <Minus size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <output className="stepper-val" aria-live="polite">
                {order} {plural(order, item.packName)}
              </output>
              <button type="button" className="step-btn" aria-label="One more" onClick={() => update({ order: order + 1 })}>
                <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
              {setup.order !== null && setup.order !== base.suggested && (
                <button type="button" className="link-btn" onClick={() => update({ order: null })}>
                  Use Galla's {base.suggested}
                </button>
              )}
            </div>
          </div>
          <table className="ledger mini">
            <caption className="mini-cap">From {item.supplier}'s bills and your closing notes</caption>
            <thead>
              <tr>
                <th scope="col">Visit</th>
                <th scope="col">Bought</th>
                <th scope="col">Lasted</th>
              </tr>
            </thead>
            <tbody>
              {item.history.map((h) => (
                <tr key={h.visit}>
                  <th scope="row">{h.visit}</th>
                  <td className="hand">{h.bought}</td>
                  <td className="hand">{h.lasted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="tool-main">
          <SalesChart item={item} rate={rate} />
          <ProjectionChart
            path={plan.path}
            rate={rate}
            toVisit={setup.toVisit}
            horizon={plan.horizon}
            runsOut={out}
            item={item}
            order={order}
          />
          <p className="verdict" data-bad={outEarly || undefined} aria-live="polite">
            {beforeFirst ? (
              <>
                {(out ?? 0) < 0.5
                  ? `The shelf is already empty, and the salesman is ${setup.toVisit} ${setup.toVisit === 1 ? "day" : "days"} away.`
                  : `The shelf runs out in ${(out ?? 0).toFixed(1)} days, before the salesman comes.`}{" "}
                Galla would say so today, so you can call him early.
              </>
            ) : outEarly ? (
              <>
                With {order} {plural(order, item.packName)}, {item.short} runs out on day {Math.ceil(out ?? 0)},{" "}
                {Math.max(1, Math.round(nextVisit - (out ?? 0)))} {nextVisit - (out ?? 0) >= 1.5 ? "days" : "day"} before the
                next visit.
              </>
            ) : (
              <>
                With {order} {plural(order, item.packName)}, the shelf lasts past the next visit
                {plan.runsOutDay === null ? `, with stock to spare` : ""}.
              </>
            )}
          </p>
        </div>
      </div>
    </KhataPage>
  );
}

function SalesChart({ item, rate }: { item: StockItem; rate: number }) {
  const [figRef, W] = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);
  const n = item.sales.length;
  const L = 34;
  const R = W - 8;
  const T = 10;
  const B = 112;
  const max = Math.max(...item.sales, rate) * 1.12;
  const band = (R - L) / n;
  const sy = linear(0, max, B, T);
  const ticks = max > 20 ? [0, 10, 20, 30] : max > 6 ? [0, 2, 4, 6, 8] : [0, 1, 2, 3, 4];
  const shown = hover !== null ? hover : null;
  return (
    <figure className="chart" ref={figRef}>
      <svg viewBox={`0 0 ${W} 136`} className="chart-svg" role="img" aria-label={`${item.name}: daily sales for the last six weeks`}>
        {ticks
          .filter((t) => t <= max)
          .map((t) => (
            <g key={t}>
              <line x1={L} x2={R} y1={sy(t)} y2={sy(t)} className={t === 0 ? "axis" : "grid"} />
              <text x={L - 6} y={sy(t) + 4} textAnchor="end" className="chart-num">
                {t}
              </text>
            </g>
          ))}
        {item.sales.map((v, i) => {
          const x0 = L + i * band;
          const h = B - sy(v);
          return (
            <g key={i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <rect x={x0} y={T} width={band} height={B - T + 14} fill="transparent" />
              {item.stockout[i] ? (
                <path d={`M${x0 + band / 2 - 4} ${B - 10} l8 8 m0 -8 l-8 8`} className="out-x" />
              ) : (
                <path
                  d={barPath(x0 + 1, B, band - 2, h)}
                  className="bar"
                  data-on={shown === i || undefined}
                />
              )}
            </g>
          );
        })}
        <line x1={L} x2={R} y1={sy(rate)} y2={sy(rate)} className="forecast" />
        <text x={R} y={sy(rate) - 6} textAnchor="end" className="chart-val">
          forecast {rate.toFixed(1)} a day
        </text>
        <text x={L} y={B + 20} className="chart-label">
          6 weeks ago
        </text>
        <text x={R} y={B + 20} textAnchor="end" className="chart-label">
          yesterday
        </text>
      </svg>
      <figcaption className="chart-cap">
        {shown !== null ? (
          <>
            {n - shown} {n - shown === 1 ? "day" : "days"} ago:{" "}
            {item.stockout[shown] ? <b className="out-word">shelf empty</b> : `${item.sales[shown]} sold`}
          </>
        ) : (
          <>
            Sold per day. <span className="out-key">×</span> marks days the shelf was empty; the forecast leaves them out.
            <SampleTag />
          </>
        )}
      </figcaption>
    </figure>
  );
}

function barPath(x: number, base: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(3, w / 2, h);
  return `M${x} ${base} V${base - h + r} Q${x} ${base - h} ${x + r} ${base - h} H${x + w - r} Q${x + w} ${base - h} ${x + w} ${base - h + r} V${base} Z`;
}

function ProjectionChart({
  path,
  rate,
  toVisit,
  horizon,
  runsOut,
  item,
  order,
}: {
  path: number[];
  rate: number;
  toVisit: number;
  horizon: number;
  runsOut: number | null;
  item: StockItem;
  order: number;
}) {
  const [figRef, W] = useChartWidth();
  const L = 34;
  const R = W - 8;
  const T = 22;
  const B = 140;
  const end = horizon + 1;
  const sx = linear(0, end, L, R);
  const peak = Math.max(...path, order * item.packSize) * 1.1 || 1;
  const sy = linear(0, peak, B, T);
  const step = peak > 150 ? 50 : peak > 60 ? 20 : peak > 25 ? 10 : 5;
  const yTicks = Array.from({ length: Math.floor(peak / step) + 1 }, (_, i) => i * step);

  // Shelf level through the days, with the delivery as a jump on the visit day.
  const pts: [number, number][] = [];
  let level = path[0];
  for (let day = 0; day <= end; day += 0.25) {
    if (Math.abs(day - toVisit) < 1e-6) {
      pts.push([day, level]);
      level += order * item.packSize;
    }
    pts.push([day, level]);
    level = Math.max(0, level - rate * 0.25);
  }
  const line = pts.map(([d, v], i) => `${i ? "L" : "M"}${sx(d).toFixed(1)} ${sy(v).toFixed(1)}`).join(" ");
  const emptyRuns: [number, number][] = [];
  let start: number | null = null;
  for (const [d, v] of pts) {
    if (v <= 0.001 && start === null) start = d;
    if (v > 0.001 && start !== null) {
      emptyRuns.push([start, d]);
      start = null;
    }
  }
  if (start !== null) emptyRuns.push([start, end]);

  return (
    <figure className="chart" ref={figRef}>
      <svg viewBox={`0 0 ${W} 166`} className="chart-svg" role="img" aria-label="Projected shelf stock until the visit after next">
        <defs>
          <pattern id={`hatch-${item.id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" className="hatch" />
          </pattern>
        </defs>
        {emptyRuns.map(([a, b]) => (
          <g key={a}>
            <rect x={sx(a)} y={T} width={Math.max(2, sx(b) - sx(a))} height={B - T} fill={`url(#hatch-${item.id})`} />
            <text x={sx(a) + 4} y={T + 12} className="chart-alert">
              empty shelf
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={L} x2={R} y1={sy(t)} y2={sy(t)} className={t === 0 ? "axis" : "grid"} />
            <text x={L - 6} y={sy(t) + 4} textAnchor="end" className="chart-num">
              {t}
            </text>
          </g>
        ))}
        {[toVisit, toVisit + CYCLE].map((v, i) => (
          <g key={v}>
            <line x1={sx(v)} x2={sx(v)} y1={T - 8} y2={B} className="visit-line" />
            <text x={sx(v)} y={T - 12} textAnchor="middle" className="chart-label">
              {i === 0 ? "salesman" : "next visit"}
            </text>
          </g>
        ))}
        <path d={line} className="curve" />
        <text x={sx(0)} y={B + 18} className="chart-label">
          today
        </text>
        <text x={R} y={B + 18} textAnchor="end" className="chart-label">
          day {end}
        </text>
        <text x={sx(toVisit) + 6} y={sy(path[toVisit] ?? 0) + 4} className="chart-val">
          +{order * item.packSize}
        </text>
        {runsOut !== null && (
          <circle cx={sx(runsOut)} cy={B} r={5} className="out-dot" />
        )}
      </svg>
      <figcaption className="chart-cap">Shelf stock in {item.packSize > 1 ? "packs" : `${item.packName}s`}, from today to the visit after next.</figcaption>
    </figure>
  );
}
