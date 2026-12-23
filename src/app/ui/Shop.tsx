/* Settings: one short list, and one job on each page behind it. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { dateText, itemName, langLabel, qty, rupees, t } from "../brain/format.ts";
import type { Draft, ShopSeed } from "../data/ledger.ts";
import { isBackup, readBackup } from "../data/backup.ts";
import { newPayments, readFile, toItem, toPayment, type ReadFile } from "../data/imports.ts";
import { TABLES, toCsv } from "../data/exports.ts";
import { addDays } from "../data/dates.ts";
import type { LangCode, ShopData } from "../data/types.ts";
import { aiStatus, canTranslate, findAi, useAi, useModel } from "../llm.ts";
import { back, go, openSheet, useRoute } from "../route.ts";
import { install, useInstall } from "../install.ts";
import { get, missingFrom, removeShop, renameShop, restoreShop, setPrefs, useRole, useShop, usePrefs, useStore, type Role } from "../store.ts";
import { SAMPLE_LINE, speak, speakerFor, useVoices } from "../voice.ts";
import { BackupPage, useSyncLine } from "./Backup.tsx";
import { TickSign } from "./icons.tsx";
import { Bar, Find, Row, Seg, Toggle, toast, useWords } from "./kit.tsx";
import { saveAndSay } from "./save.ts";
import { DayPicker, Samples } from "./Start.tsx";
import { LANG_LIST, type Word } from "./strings.ts";

const PAGES: Record<string, { title: Word; body: () => ReactNode }> = {
  language: { title: "language", body: () => <LanguagePage /> },
  voice: { title: "voice", body: () => <VoicePage /> },
  brain: { title: "brain", body: () => <BrainPage /> },
  items: { title: "items_prices", body: () => <ItemsPage /> },
  suppliers: { title: "suppliers", body: () => <SuppliersPage /> },
  import: { title: "import_list", body: () => <ImportPage /> },
  details: { title: "my_shop", body: () => <DetailsPage /> },
  about: { title: "about", body: () => <AboutPage /> },
  samples: { title: "samples", body: () => <Samples /> },
  backup: { title: "backup", body: () => <BackupPage /> },
  export: { title: "export_data", body: () => <ExportPage /> },
};
/** What each login may open here. The owner sees every page. */
const ALLOWED: Record<Role, string[] | undefined> = { owner: undefined, helper: ["language", "voice", "about", "samples", "backup"], accountant: ["language", "voice", "about", "samples", "backup", "export"] };

export function Shop() {
  const { rest } = useRoute();
  const { w } = useWords();
  const may = ALLOWED[useRole()];
  const page = !may || may.includes(rest[0]) ? PAGES[rest[0]] : undefined;
  if (page)
    return (
      <div className="sub" key={rest[0]}>
        <Bar title={w(page.title)} onBack={() => back("shop")} />
        <div className="sub-body">{page.body()}</div>
      </div>
    );
  return <Menu />;
}

function Menu() {
  const shop = useShop();
  const prefs = usePrefs();
  const ai = useAi();
  const who = useRole();
  const sync = useSyncLine();
  const home = useInstall();
  const { lang, w } = useWords();
  const owner = who === "owner";
  return (
    <>
      <Bar
        title={shop.name}
        sub={[shop.pack.name[lang], shop.area].filter(Boolean).join(", ")}
        end={
          <button type="button" className="bar-b" onClick={() => openSheet("shops")}>
            {w("switch_shop")}
          </button>
        }
      />

      {shop.sample && owner && (
        <div className="block">
          <div className="card">
            <Row title={w("new_shop")} onClick={() => go("shop/new")} />
            <Row title={w("try_it")} sub={w("try_sub")} onClick={() => openSheet("try")} />
          </div>
        </div>
      )}

      {owner && (
        <section className="block" aria-labelledby="m-shop">
          <h2 id="m-shop" className="h2 label">
            {w("shop")}
          </h2>
          <div className="card">
            <Row title={w("items_prices")} end={String(shop.items.length)} onClick={() => go("shop/items")} />
            <Row title={w("suppliers")} end={String(shop.suppliers.length)} onClick={() => go("shop/suppliers")} />
            <Row title={w("import_list")} onClick={() => go("shop/import")} />
            <Row title={w("my_shop")} onClick={() => go("shop/details")} />
          </div>
        </section>
      )}

      <section className="block" aria-labelledby="m-galla">
        <h2 id="m-galla" className="h2 label">
          {w("galla")}
        </h2>
        <div className="card">
          <Row title={w("language")} end={LANG_LIST.find((l) => l.id === lang)?.own} onClick={() => go("shop/language")} />
          <Row title={w("voice")} end={prefs.quiet ? w("quiet_mode") : prefs.read ? w("on") : undefined} onClick={() => go("shop/voice")} />
          {owner && <Row title={w("brain")} sub={prefs.ai && ai.state === "ready" ? w("ai_ready", { m: ai.model }) : undefined} onClick={() => go("shop/brain")} />}
          <Row title={w("about")} onClick={() => go("shop/about")} />
          {home && <Row title={w("add_home")} sub={w(home === "ask" ? "add_home_sub" : "add_home_ios")} onClick={home === "ask" ? () => void install() : undefined} />}
        </div>
      </section>

      <section className="block" aria-labelledby="m-khata">
        <h2 id="m-khata" className="h2 label">
          {w("khata")}
        </h2>
        <div className="card">
          <Row title={w("history")} onClick={() => openSheet("history")} />
          <Row title={w("backup")} sub={sync.text || undefined} tone={sync.tone || undefined} onClick={() => go("shop/backup")} />
          {who !== "helper" && <Row title={w("export_data")} onClick={() => go("shop/export")} />}
        </div>
      </section>
    </>
  );
}

/* ───────── taking the records away ───────── */

function download(text: string, type: string, end: string) {
  const { seed } = get();
  if (!seed) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = `galla-${seed.name.toLowerCase().replace(/[^a-z0-9\u0900-\u0aff]+/g, "-")}-${end}`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function ExportPage() {
  const shop = useShop();
  const { w } = useWords();
  const day = shop.today;
  return (
    <>
      <div className="card">
        <Row title={w("exp_all")} sub={w("exp_all_sub")} end={<span className="link-b">JSON</span>} onClick={() => download(JSON.stringify({ galla: 1, shop: get().seed }, null, 1), "application/json", `${day}.json`)} />
      </div>
      <section>
        <h2 className="h2 label">{w("exp_sheets")}</h2>
        <div className="card">
          {TABLES.map((x) => (
            <Row key={x} title={w(`exp_${x}`)} end={<span className="link-b">CSV</span>} onClick={() => download(toCsv(shop, x), "text/csv", `${x}-${day}.csv`)} />
          ))}
        </div>
      </section>
    </>
  );
}

/* ───────── language ───────── */

const REPLIES: ("auto" | LangCode)[] = ["auto", "hi", "hinglish", "en", "mr", "gu", "ta", "te", "bn", "kn", "ml", "pa"];

function LanguagePage() {
  const prefs = usePrefs();
  const ai = useAi();
  const { lang, w } = useWords();
  const extra = prefs.ai && ai.state === "ready" && canTranslate();
  return (
    <>
      <div className="langs">
        {LANG_LIST.map((l) => (
          <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setPrefs({ ui: l.id })}>
            <b lang={l.id === "hinglish" ? "hi-Latn" : l.id}>{l.own}</b>
            {l.own !== l.note && <span>{l.note}</span>}
            {lang === l.id && <TickSign size={22} className="t-good" />}
          </button>
        ))}
      </div>
      <section>
        <h2 className="h2 label">{w("reply_in")}</h2>
        <div className="chip-row">
          {REPLIES.filter((r) => extra || ["auto", "hi", "hinglish", "en", "mr", "gu"].includes(r) || r === prefs.reply).map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={prefs.reply === r} onClick={() => setPrefs({ reply: r })}>
              {r === "auto" ? w("reply_auto") : langLabel(r)}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/* ───────── voice ───────── */

function VoicePage() {
  const prefs = usePrefs();
  const { lang, w } = useWords();
  useVoices();
  const s = speakerFor(lang);
  const own = LANG_LIST.find((l) => l.id === lang)!.own;
  const short = (n: string) => n.replace(/^Microsoft |^Google /, "").replace(/ Online.*$| - .*$/, "");
  return (
    <>
      <div className="card">
        <Toggle title={w("voice_read")} sub={w("voice_read_sub")} on={prefs.read} onChange={(read) => setPrefs({ read })} />
        <Toggle title={w("quiet_mode")} sub={w("quiet_sub")} on={prefs.quiet} onChange={(quiet) => setPrefs({ quiet })} />
      </div>
      <section>
        <h2 className="h2 label">{w("speed")}</h2>
        <Seg
          label={w("speed")}
          value={prefs.speed < 0.95 ? 0.85 : prefs.speed > 1.05 ? 1.2 : 1}
          onChange={(speed) => setPrefs({ speed })}
          options={[
            { id: 0.85, text: w("slower") },
            { id: 1, text: w("normal") },
            { id: 1.2, text: w("faster") },
          ]}
        />
      </section>
      <section className="stack">
        <button type="button" className="b b-main b-wide" disabled={!s.voice} onClick={() => speak(SAMPLE_LINE[lang], lang, prefs.speed)}>
          {w("test_voice")}
        </button>
        <p className="small soft">{!s.voice ? w("voice_no") : s.stand ? w("voice_missing", { l: own, v: short(s.voice.name) }) : w("voice_using", { v: short(s.voice.name) })}</p>
      </section>
    </>
  );
}

/* ───────── understanding ───────── */

function BrainPage() {
  const prefs = usePrefs();
  const ai = useAi();
  const { w } = useWords();
  useEffect(() => {
    if (prefs.ai && aiStatus().state === "idle") void findAi(prefs.model);
  }, [prefs.ai]);
  return (
    <>
      <div className="card">
        <Row end={w("on")} title={w("brain_core")} sub={w("brain_core_sub")} />
      </div>
      <div className="card">
        <Toggle title={w("ai_local")} sub={w("ai_sub")} on={prefs.ai} onChange={(on) => setPrefs({ ai: on })} />
        {prefs.ai && (
          <div className="row row-line">
            <p className="row-main small">
              {ai.state === "checking" ? (
                w("ai_checking")
              ) : ai.state === "ready" ? (
                w("ai_ready", { m: ai.model })
              ) : (
                w("ai_off")
              )}
            </p>
            {ai.state !== "checking" && ai.state !== "ready" && (
              <button type="button" className="b b-sm" onClick={() => void findAi(prefs.model)}>
                {w("try_again")}
              </button>
            )}
          </div>
        )}
        {prefs.ai && ai.state === "ready" && ai.models.length > 1 && (
          <label className="row row-line">
            <span className="row-main row-title">{w("model")}</span>
            <select
              className="inp sel"
              value={ai.model}
              onChange={(e) => {
                useModel(e.target.value);
                setPrefs({ model: e.target.value });
              }}
            >
              {ai.models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        )}
      </div>
    </>
  );
}

/* ───────── items and suppliers ───────── */

function ItemsPage() {
  const shop = useShop();
  const { lang, w } = useWords();
  const [q, setQ] = useState("");
  const [n, setN] = useState(40);
  const find = q.trim().toLowerCase();
  const list = shop.items.filter((i) => !find || i.name.toLowerCase().includes(find) || i.aliases.some((a) => a.toLowerCase().includes(find)));
  return (
    <>
      <Find value={q} onChange={setQ} />
      <button type="button" className="b b-main b-wide" onClick={() => openSheet("additem", q.trim())}>
        {w("add_item")}
      </button>
      {list.length > 0 && (
        <div className="card">
          {list.slice(0, n).map((i) => (
            <Row key={i.id} title={itemName(lang, i)} sub={i.cost > 0 ? `${w("buys_at")} ${rupees(i.cost)}` : undefined} end={rupees(i.price)} endSub={t(lang, `unit_${i.unit}`)} onClick={() => openSheet("item", i.id)} />
          ))}
          {list.length > n && (
            <button type="button" className="row row-more" onClick={() => setN(n + 80)}>
              {w("show_more", { n: Math.min(80, list.length - n) })}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function SuppliersPage() {
  const shop = useShop();
  const { w } = useWords();
  return (
    <>
      <p className="soft">{w("ob_days_sub")}</p>
      <div className="card">
        {shop.suppliers.map((s) => (
          <DayPicker key={s.id} s={s} onChange={(days) => saveAndSay([{ kind: "supplier", data: { ...s, days } }])} />
        ))}
      </div>
    </>
  );
}

/* ───────── bringing things in ───────── */

/** What a billing app exports: this shop's own goods, recounted, plus two it didn't have. */
function sampleList(s: ShopData): string {
  const rows = s.items.filter((i) => !i.service).slice(0, 8).map((i) => [i.name, i.unit, i.price, i.cost, Math.max(1, Math.round((s.stock[i.id] ?? 10) * 0.9))]);
  return ["Item Name,Unit,Sale Price,Purchase Price,Current Stock", ...[...rows, ["Gift Wrap Sheet", "pc", 10, 6, 40], ["Rakhi Assorted", "pc", 25, 14, 60]].map((r) => r.map((x) => (String(x).includes(",") ? `"${x}"` : x)).join(","))].join("\n");
}
/** A bank's download, with the header lines and the payments out that a real one has. */
function sampleBank(s: ShopData): string {
  const day = (n: number) => addDays(s.today, -n).split("-").reverse().join("/");
  const c = s.customers.filter((x) => x.vpa).slice(0, 3);
  const line = (n: number, name: string, vpa: string, amount: number, k: number) => `${day(n)},UPI-${name.toUpperCase()}-${vpa}-6${String(35600000000 + k * 7919)},,${amount}.00`;
  return ["Account Statement,,,", "Sample Bank,,,", "Date,Narration,Withdrawal Amt.,Deposit Amt.", ...c.map((x, i) => line(i, x.name, x.vpa, Math.round(x.spend), i + 1)), `${day(1)},UPI-ELECTRICITY BOARD-power@sbi-635600099999,1840.00,`, line(2, "Nikita Rao", "nikita.rao@okaxis", 185, 9)].join("\n");
}

function ImportPage() {
  const shop = useShop();
  const { lang, w } = useWords();
  const file = useRef<HTMLInputElement>(null);
  const [got, setGot] = useState<ReadFile | { kind: "backup"; seed: ShopSeed }>();
  const read = async (f: File) => {
    if (f.size > 8_000_000) return setGot({ kind: "none" });
    const text = await f.text();
    const seed = isBackup(text) ? readBackup(text) : undefined;
    setGot(seed ? { kind: "backup", seed } : readFile(text, shop.today));
  };
  const fresh = got?.kind === "payments" ? newPayments(got.payments, shop) : [];
  const n = got?.kind === "items" ? got.items.length : got?.kind === "payments" ? fresh.length : got?.kind === "backup" ? missingFrom(got.seed).length : 0;
  const here = got?.kind === "backup" && get().shops.some((s) => s.id === got.seed.id);
  const ready = n > 0 || (got?.kind === "backup" && !here);
  // Read fine, but it's all here already.
  const known = here || (got?.kind === "payments" && got.payments.length > 0);
  const add = () => {
    if (!got) return;
    if (got.kind === "backup") {
      restoreShop(got.seed);
      toast(w("import_done", { n }));
      return go("chat");
    }
    const drafts: Draft[] =
      got.kind === "items"
        ? got.items.flatMap((r) => {
            const it = toItem(r, [...shop.items, ...shop.pack.items], shop.pack);
            return [{ kind: "item", data: it }, ...(r.qty !== undefined && !it.service ? [{ kind: "count", data: { itemId: it.id, qty: r.qty, was: shop.stock[it.id] ?? 0 } }] : [])] as Draft[];
          })
        : got.kind === "payments"
          ? fresh.map((p) => toPayment(p, shop))
          : [];
    saveAndSay(drafts, w("import_done", { n }));
    setGot(undefined);
  };
  return (
    <>
      <p className="soft">{w("import_sub")}</p>
      <input
        ref={file}
        type="file"
        accept=".csv,.tsv,.txt,.json,text/csv,application/json"
        className="sr"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
          e.target.value = "";
        }}
      />
      <button type="button" className={got && ready ? "b b-wide" : "b b-main b-wide"} onClick={() => file.current?.click()}>
        {w("choose_file")}
      </button>
      {shop.sample && !got && (
        <section>
          <h2 className="small soft label">{w("try_file")}</h2>
          <div className="b-row b-row-fill">
            <button type="button" className="b" onClick={() => setGot(readFile(sampleList(shop), shop.today))}>
              {w("try_list")}
            </button>
            <button type="button" className="b" onClick={() => setGot(readFile(sampleBank(shop), shop.today))}>
              {w("try_bank")}
            </button>
          </div>
        </section>
      )}
      {got && !ready && <p className={known ? "ans-text" : "t-bad"}>{w(known ? "import_have" : "import_none")}</p>}
      {got && ready && (
        <>
          <p className="ans-text">{got.kind === "backup" ? got.seed.name : w("import_found", { n })}</p>
          {got.kind === "items" && (
            <div className="card">
              {got.items.slice(0, 12).map((r, i) => (
                <Row key={i} title={r.name} sub={r.qty === undefined ? undefined : `${t(lang, "l_on_shelf")} ${qty(lang, { unit: r.unit } as never, r.qty)}`} end={r.price ? rupees(r.price) : undefined} />
              ))}
              {n > 12 && <p className="card-more">{t(lang, "l_more", { n: n - 12 })}</p>}
            </div>
          )}
          {got.kind === "payments" && (
            <div className="card">
              {fresh.slice(0, 12).map((p, i) => (
                <Row key={i} title={p.payer} sub={dateText(lang, p.ts.slice(0, 10))} end={rupees(p.amount)} />
              ))}
              {n > 12 && <p className="card-more">{t(lang, "l_more", { n: n - 12 })}</p>}
            </div>
          )}
          <button type="button" className="b b-main b-wide" onClick={add}>
            {w("add")}
            {n > 0 && ` (${n})`}
          </button>
        </>
      )}
    </>
  );
}

/* ───────── the shop itself ───────── */

function DetailsPage() {
  const seed = useStore((s) => s.seed)!;
  const { w } = useWords();
  const [name, setName] = useState(seed.name);
  const [area, setArea] = useState(seed.area);
  const [sure, setSure] = useState(false);
  return (
    <>
      <form
        className="start-form"
        onSubmit={(e) => {
          e.preventDefault();
          renameShop(name.trim() || seed.name, area.trim());
          toast(w("saved"));
        }}
      >
        <label className="field">
          <span>{w("shop_name")}</span>
          <input className="inp" value={name} maxLength={50} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>{w("area")}</span>
          <input className="inp" value={area} maxLength={50} onChange={(e) => setArea(e.target.value)} />
        </label>
        <button type="submit" className="b b-main b-wide" disabled={!name.trim() || (name === seed.name && area === seed.area)}>
          {w("save")}
        </button>
      </form>
      <section className="danger">
        {!sure ? (
          <button type="button" className="b b-plain b-wide" onClick={() => setSure(true)}>
            {w("delete_shop")}
          </button>
        ) : (
          <div className="stack">
            <p className="row-title">{w("delete_sure", { s: seed.name })}</p>
            <div className="b-row b-row-fill">
              <button
                type="button"
                className="b b-red"
                onClick={() => {
                  removeShop(seed.id);
                  go("chat", true);
                }}
              >
                {w("delete_yes")}
              </button>
              <button type="button" className="b" onClick={() => setSure(false)}>
                {w("keep")}
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

function AboutPage() {
  const { w } = useWords();
  return (
    <ul className="about">
      {(["about_1", "about_2", "about_3", "about_4"] as Word[]).map((k) => (
        <li key={k}>{w(k)}</li>
      ))}
    </ul>
  );
}
