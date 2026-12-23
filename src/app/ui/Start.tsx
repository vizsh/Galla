/* Setting up: language, kind of shop, name. Everything else has a sensible answer already filled in. */
import { useMemo, useRef, useState } from "react";
import { itemName, rupees, supplierName, weekdayName } from "../brain/format.ts";
import { readBackup } from "../data/backup.ts";
import type { Draft } from "../data/ledger.ts";
import { PACK_ORDER, PACKS } from "../data/packs/index.ts";
import type { Item, ShopTypeId, Supplier } from "../data/types.ts";
import { go } from "../route.ts";
import { createShop, openSample, restoreShop, setPrefs, useStore } from "../store.ts";
import { LinkForm } from "./Backup.tsx";
import { BackSign, TickSign } from "./icons.tsx";
import { Find, Row, Seg, useWords } from "./kit.tsx";
import { LANG_LIST } from "./strings.ts";

type Step = "lang" | "type" | "join" | "name" | "items" | "days";
const SIZES = { s: 0.5, m: 1, l: 2 };

/** The name and kind of shop someone already painted on the landing page's board. */
function board(): { name: string; type?: ShopTypeId } | undefined {
  try {
    const x = JSON.parse(sessionStorage.getItem("galla.board") ?? "null") as { name?: unknown; type?: unknown } | null;
    if (typeof x?.name !== "string" || !x.name.trim()) return undefined;
    return { name: x.name.trim().slice(0, 50), type: PACK_ORDER.find((t) => t === x.type) };
  } catch {
    return undefined;
  }
}

export function Start({ onBack }: { onBack?: () => void }) {
  const { lang, w } = useWords();
  const [painted] = useState(board);
  const [step, setStep] = useState<Step>("lang");
  const [type, setType] = useState<ShopTypeId>(painted?.type ?? "kirana");
  const [name, setName] = useState(painted?.name ?? "");
  const [area, setArea] = useState("");
  const [size, setSize] = useState<keyof typeof SIZES>("m");
  const [q, setQ] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState(false);
  const pack = PACKS[type];
  const ranked = useMemo(() => [...pack.items].sort((a, b) => b.rate * b.price - a.rate * a.price), [pack]);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [days, setDays] = useState<Record<string, number[]>>({});
  const usual = new Set(ranked.slice(0, 36).map((i) => i.id));
  const has = (i: Item) => on[i.id] ?? usual.has(i.id);
  const chosen = ranked.filter(has);
  const sups = pack.suppliers.filter((s) => chosen.some((i) => i.supplier === s.id));

  const open = () => {
    const k = pack.scale * SIZES[size];
    const drafts: Draft[] = [
      ...chosen.map((i) => ({ kind: "item", data: { ...i, rate: Math.round(i.rate * k * 100) / 100 } }) as Draft),
      ...sups.filter((s) => days[s.id]).map((s) => ({ kind: "supplier", data: { ...s, days: days[s.id] } }) as Draft),
    ];
    createShop(type, name.trim() || pack.name[lang], area.trim(), drafts);
    go("chat", true);
  };
  const order: Step[] = ["lang", "type", "name", "items", "days"];
  const at = order.indexOf(step);
  const prev = step === "join" ? () => setStep("type") : at > 0 ? () => setStep(order[at - 1]) : onBack;
  const find = q.trim().toLowerCase();
  const shown = ranked.filter((i) => !find || i.name.toLowerCase().includes(find) || i.aliases.some((a) => a.toLowerCase().includes(find)));

  return (
    <div className="start" data-step={step}>
      <header className="cover">
        {prev && (
          <button type="button" className="icon-b" onClick={prev} aria-label={w("back")}>
            <BackSign />
          </button>
        )}
        <p className="cover-name" lang="hi">
          गल्ला
        </p>
        <p className="cover-sub">Galla</p>
      </header>

      <main className="start-body" key={step}>
        {step === "lang" && (
          <>
            <h1 className="h1">{w("ob_lang")}</h1>
            <div className="langs">
              {LANG_LIST.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={lang === l.id}
                  onClick={() => {
                    setPrefs({ ui: l.id });
                    window.setTimeout(() => setStep(painted?.type ? "name" : "type"), 160);
                  }}
                >
                  <b lang={l.id === "hinglish" ? "hi-Latn" : l.id}>{l.own}</b>
                  {l.own !== l.note && <span>{l.note}</span>}
                </button>
              ))}
            </div>
          </>
        )}

        {step === "type" && (
          <>
            <h1 className="h1">{w("ob_type")}</h1>
            <TypeList
              onPick={(t) => {
                setType(t);
                setOn({});
                setDays({});
                setStep("name");
              }}
            />
            <div className="card">
              <Row
                title={w("join")}
                sub={w("join_sub")}
                onClick={() => setStep("join")}
              />
              <Row
                title={w("restore")}
                sub={w("restore_sub")}
                onClick={() => file.current?.click()}
              />
            </div>
            <input
              ref={file}
              type="file"
              accept=".json,application/json"
              className="sr"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                void f.text().then((x) => {
                  const seed = f.size < 8_000_000 ? readBackup(x) : undefined;
                  setBad(!seed);
                  if (!seed) return;
                  restoreShop(seed);
                  go("chat", true);
                });
              }}
            />
            {bad && (
              <p className="t-bad" role="alert">
                {w("restore_bad")}
              </p>
            )}
          </>
        )}

        {step === "join" && (
          <>
            <h1 className="h1">{w("join")}</h1>
            <LinkForm offer={false} onDone={() => go("chat", true)} />
          </>
        )}

        {step === "name" && (
          <>
            <h1 className="h1">{w("ob_name")}</h1>
            <form
              id="name-form"
              className="start-form"
              onSubmit={(e) => {
                e.preventDefault();
                open();
              }}
            >
              <label className="field">
                <span>{w("shop_name")}</span>
                <input className="inp" autoFocus value={name} maxLength={50} autoComplete="organization" onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="field">
                <span>{w("area")}</span>
                <input className="inp" value={area} maxLength={50} autoComplete="address-level2" onChange={(e) => setArea(e.target.value)} />
              </label>
              <button type="submit" className="b b-main b-wide" disabled={!name.trim()}>
                {w("ob_open")}
              </button>
              <button type="button" className="b b-wide" disabled={!name.trim()} onClick={() => setStep("items")}>
                {w("ob_choose")}
              </button>
            </form>
            <div className="or">
              <button
                type="button"
                className="b b-plain b-wide"
                onClick={() => {
                  openSample(type);
                  go("chat", true);
                }}
              >
                {w("ob_sample")}
              </button>
            </div>
          </>
        )}

        {step === "items" && (
          <>
            <h1 className="h1">{w("ob_items")}</h1>
            <p className="soft">{w("ob_items_sub")}</p>
            <div>
              <p className="small soft label">{w("ob_size")}</p>
              <Seg
                label={w("ob_size")}
                value={size}
                onChange={setSize}
                options={[
                  { id: "s", text: w("size_s") },
                  { id: "m", text: w("size_m") },
                  { id: "l", text: w("size_l") },
                ]}
              />
            </div>
            <Find value={q} onChange={setQ} />
            <div className="chip-row">
              {shown.map((i) => (
                <button key={i.id} type="button" className="chip" aria-pressed={has(i)} onClick={() => setOn({ ...on, [i.id]: !has(i) })}>
                  {has(i) && <TickSign size={16} />}
                  {itemName(lang, i)} <span className="num chip-price">{rupees(i.price)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "days" && (
          <>
            <h1 className="h1">{w("ob_days")}</h1>
            <p className="soft">{w("ob_days_sub")}</p>
            <div className="card">
              {sups.map((s) => (
                <DayPicker key={s.id} s={{ ...s, days: days[s.id] ?? s.days }} onChange={(d) => setDays({ ...days, [s.id]: d })} />
              ))}
            </div>
          </>
        )}
      </main>

      {(step === "items" || step === "days") && (
        <footer className="start-foot">
          <button type="button" className="b b-main b-wide" disabled={!chosen.length} onClick={step === "items" ? () => (setStep("days"), scrollTo(0, 0)) : open}>
            {step === "items" ? `${w("next")} (${w("ob_picked", { n: chosen.length })})` : w("ob_open")}
          </button>
        </footer>
      )}
    </div>
  );
}

/** Nine kinds of shop, and how much of each Galla knows on the first day. */
export function TypeList({ value, onPick }: { value?: ShopTypeId; onPick: (t: ShopTypeId) => void }) {
  const { lang, w } = useWords();
  return (
    <div className="card">
      {PACK_ORDER.map((id) => (
        <button key={id} type="button" className="row row-tight" aria-pressed={value === id} onClick={() => onPick(id)}>
          <span className="row-main row-title">{PACKS[id].name[lang]}</span>
          {value === id ? <TickSign size={22} className="t-good" /> : <span className="small soft num">{w("n_items", { n: PACKS[id].items.length })}</span>}
        </button>
      ))}
    </div>
  );
}

export function DayPicker({ s, onChange }: { s: Supplier; onChange: (days: number[]) => void }) {
  const { lang } = useWords();
  return (
    <div className="row day-row" role="group" aria-label={supplierName(lang, s)}>
      <p className="row-title">{supplierName(lang, s)}</p>
      <div className="days">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const is = s.days.includes(d);
          const name = weekdayName(lang, d);
          return (
            <button key={d} type="button" aria-pressed={is} aria-label={name} onClick={() => onChange(is ? s.days.filter((x) => x !== d) : [...s.days, d].sort())}>
              {[...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name)].slice(0, lang === "en" || lang === "hinglish" ? 2 : 1).map((x) => x.segment).join("")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A finished look at any kind of shop, full of made-up history. */
export function Samples() {
  const active = useStore((s) => s.seed);
  return (
    <TypeList
      value={active?.sample ? active.type : undefined}
      onPick={(t) => {
        openSample(t);
        go("chat");
      }}
    />
  );
}
