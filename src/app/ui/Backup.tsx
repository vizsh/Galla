/* Backup and other phones: linking to the shop's own server, who else is on it, and what came in. */
import { useEffect, useState, type FormEvent } from "react";
import { ago, clock } from "../brain/format.ts";
import { askGalla } from "../chat.ts";
import { go } from "../route.ts";
import { removeShop, setLink, useStore, type Role } from "../store.ts";
import { blockedByHttps, forOthers, guessServer, leave, linkTo, onServer, SyncError, syncNow, tidyAddress, useSync, type Linked } from "../sync.ts";
import { copyText, Row, Seg, toast, useWords } from "./kit.tsx";
import type { Word } from "./strings.ts";

const ROLE: Record<Role, Word> = { owner: "role_owner", helper: "helper", accountant: "accountant" };
const CAN: Record<Role, Word> = { owner: "owner_can", helper: "helper_can", accountant: "accountant_can" };

/** The phone's own clock, for "last synced 5:31 PM". */
const at = (ms: number) => {
  const d = new Date(ms);
  return clock(`0000-00-00T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
};

/** `offer`: this phone's open shop may be put on the server. Without it, the form only joins. */
export function LinkForm({ offer, onDone }: { offer: boolean; onDone: () => void }) {
  const { w } = useWords();
  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [me, setMe] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const [choose, setChoose] = useState<Extract<Linked, { kind: "choose" }>["shops"]>();
  useEffect(() => {
    let live = true;
    void guessServer().then((u) => live && u && setUrl((x) => x || u));
    return () => void (live = false);
  }, []);

  const run = async (shopId?: string) => {
    const to = tidyAddress(url);
    if (!to) return setWrong(w("link_reach"));
    if (blockedByHttps(to)) return setWrong(w("link_https", { u: to }));
    setBusy(true);
    setWrong("");
    try {
      const r = await linkTo(to, code, offer, shopId, me);
      if (r.kind === "choose") return setChoose(r.shops);
      toast(w("linked", { s: r.name }));
      onDone();
    } catch (e) {
      const x = e as SyncError;
      setWrong(x.code === "wrong_code" ? w("link_wrong") : x.code === "slow_down" ? w("link_slow", { n: Math.max(1, Math.ceil(x.wait / 60)) }) : x.code === "needs_shop" ? w("link_empty") : w("link_reach"));
    } finally {
      setBusy(false);
    }
  };
  if (choose)
    return (
      <section>
        <h2 className="h2 label">{w("which_shop")}</h2>
        <div className="card">
          {choose.map((s) => (
            <Row key={s.id} title={s.name} sub={s.area || undefined} onClick={() => void run(s.id)} />
          ))}
        </div>
      </section>
    );
  return (
    <form
      className="start-form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void run();
      }}
    >
      <label className="field">
        <span>{w("sync_address")}</span>
        <input className="inp" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={url} placeholder="192.168.1.5:8787" onChange={(e) => setUrl(e.target.value)} />
      </label>
      <label className="field">
        <span>{w("code")}</span>
        <input className="inp code-in" autoCapitalize="characters" autoComplete="one-time-code" autoCorrect="off" spellCheck={false} value={code} maxLength={12} aria-describedby="code-from" onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <small id="code-from" className="soft">
          {w("code_from")}
        </small>
      </label>
      {!offer && (
        <label className="field">
          <span>{w("your_name")}</span>
          <input className="inp" value={me} maxLength={20} autoComplete="given-name" aria-describedby="name-why" onChange={(e) => setMe(e.target.value)} />
          <small id="name-why" className="soft">
            {w("your_name_sub")}
          </small>
        </label>
      )}
      {wrong && (
        <p className="t-bad" role="alert">
          {wrong}
        </p>
      )}
      <button type="submit" className="b b-main b-wide" disabled={busy || !url.trim() || code.replace(/\W/g, "").length < 6}>
        {busy ? w("linking") : w("sync_link")}
      </button>
    </form>
  );
}

export function BackupPage() {
  const link = useStore((s) => s.links[s.active]);
  const { w } = useWords();
  if (!link)
    return (
      <>
        <p className="soft">{w("backup_sub")}</p>
        <LinkForm offer onDone={() => {}} />
      </>
    );
  return (
    <>
      <Status />
      {link.role === "owner" && <Inbox />}
      {link.role === "owner" && <Phones />}
      {link.role === "owner" && <SmsKey />}
      <Leave />
    </>
  );
}

/** One line for the menu and the page: is it working, and is anything waiting? */
export function useSyncLine(): { text: string; tone: "good" | "warn" | "" } {
  const link = useStore((s) => s.links[s.active]);
  const s = useSync();
  const { w } = useWords();
  if (!link) return { text: "", tone: "" };
  if (s.state === "offline") return { text: w("sync_fail"), tone: "warn" };
  if (link.waiting.length) return { text: w("sync_wait", { n: link.waiting.length }), tone: "warn" };
  return s.at ? { text: w("sync_ok", { t: at(s.at) }), tone: "good" } : { text: w("linking"), tone: "" };
}

function Status() {
  const link = useStore((s) => s.links[s.active])!;
  const line = useSyncLine();
  const { w } = useWords();
  return (
    <div className="card">
      <div className="row">
        <div className="row-main" role="status">
          <p className={`row-title ${line.tone ? `t-${line.tone}` : ""}`}>{line.text}</p>
          <p className="row-sub">
            {link.url.replace(/^https?:\/\//, "")}, {w(ROLE[link.role])}
          </p>
        </div>
        <button type="button" className="b b-sm" onClick={syncNow}>
          {w("sync_now")}
        </button>
      </div>
    </div>
  );
}

/* ───────── what came in and needs the owner ───────── */

type Waiting = { id: string; source: "sms" | "order" | "note"; at: string; text: string };

function Inbox() {
  const { review } = useSync();
  const { w } = useWords();
  const [list, setList] = useState<Waiting[]>([]);
  useEffect(() => {
    if (!review) return setList([]);
    let live = true;
    onServer<{ inbox: Waiting[] }>("GET", "/v1/inbox").then((r) => live && setList(r.inbox), () => {});
    return () => void (live = false);
  }, [review]);
  if (!list.length) return null;
  const settle = (x: Waiting, status: "done" | "ignored") => {
    setList(list.filter((y) => y.id !== x.id));
    void onServer("POST", `/v1/inbox/${x.id}`, { status }).catch(() => {});
  };
  return (
    <section aria-labelledby="inbox">
      <h2 id="inbox" className="h2 label">
        {w("inbox")}
      </h2>
      <div className="card">
        {list.map((x) => (
          <div key={x.id} className="row row-tall">
            <div className="row-main">
              <p className="row-sub">{w(x.source === "sms" ? "in_sms" : x.source === "order" ? "in_order" : "in_note")}</p>
              <p className="row-title said">{x.text}</p>
              <div className="b-row">
                {x.source !== "sms" && (
                  <button
                    type="button"
                    className="b b-sm b-main"
                    onClick={() => {
                      settle(x, "done");
                      askGalla(x.text);
                    }}
                  >
                    {w("open")}
                  </button>
                )}
                <button type="button" className="b b-sm" onClick={() => settle(x, "ignored")}>
                  {w("not_needed")}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────── who else has the shop ───────── */

type Phone = { id: string; name: string; role: Role | "alerts"; since: string; seen: string | null; me: boolean };

function Phones() {
  const { lang, w } = useWords();
  const link = useStore((s) => s.links[s.active])!;
  const { at: beat } = useSync();
  const [list, setList] = useState<Phone[]>([]);
  const [role, setRole] = useState<Role>("helper");
  const [code, setCode] = useState("");
  const [at0, setAt] = useState<string[]>([]);
  const [sure, setSure] = useState("");
  const phones = () => onServer<{ devices: Phone[] }>("GET", "/v1/devices").then((r) => r.devices);
  const load = () => phones().then(setList, () => {});
  // A new phone shows up by itself while the code is on screen.
  useEffect(() => {
    void load();
    if (!code) return;
    const t = window.setInterval(load, 3000);
    return () => window.clearInterval(t);
  }, [code, link.token]);
  // Told by who is on the list, not by the time: this phone's clock may be wrong.
  const [known, setKnown] = useState<string[]>([]);
  useEffect(() => {
    if (code && list.some((d) => !known.includes(d.id))) setCode("");
  }, [list, code]);
  const make = async () => {
    try {
      const now = await phones();
      const r = await onServer<{ code: string; at: string[] }>("POST", "/v1/codes", { role });
      setAt(r.at);
      setList(now);
      setKnown(now.map((d) => d.id));
      setCode(r.code);
    } catch {
      toast(w("sync_fail"));
    }
  };
  const drop = async (d: Phone) => {
    await onServer("DELETE", `/v1/devices/${d.id}`).catch(() => {});
    setSure("");
    void load();
  };
  const seen = (d: Phone) => {
    if (d.me) return w("this_phone");
    const m = d.seen ? (Date.now() - Date.parse(d.seen)) / 60_000 : Infinity;
    return m < 1440 ? w("last_seen", { t: at(Date.parse(d.seen!)) }) : Number.isFinite(m) ? w("last_seen", { t: ago(lang, Math.floor(m / 1440)) }) : "";
  };
  const people = list.filter((d) => d.role !== "alerts");
  const there = forOthers(link.url, at0);
  return (
    <section aria-labelledby="phones">
      <h2 id="phones" className="h2 label">
        {w("phones")}
      </h2>
      {people.length > 0 && (
        <div className="card" data-beat={beat}>
          {people.map((d) => (
            <div key={d.id}>
              <Row
                title={d.name}
                sub={`${w(ROLE[d.role as Role])}, ${seen(d)}`}
                end={
                  !d.me && sure !== d.id ? (
                    <button type="button" className="link-b" onClick={() => setSure(d.id)}>
                      {w("remove")}
                    </button>
                  ) : undefined
                }
              />
              {sure === d.id && (
                <div className="ask-sure">
                  <p>{w("remove_sure", { s: d.name })}</p>
                  <div className="b-row b-row-fill">
                    <button type="button" className="b b-red" onClick={() => void drop(d)}>
                      {w("remove")}
                    </button>
                    <button type="button" className="b" onClick={() => setSure("")}>
                      {w("keep")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="stack gap-top">
        <p className="row-title">{w("sync_share")}</p>
        <Seg
          label={w("sync_share")}
          value={role}
          onChange={(r) => {
            setRole(r);
            setCode("");
          }}
          options={(["helper", "owner", "accountant"] as const).map((r) => ({ id: r, text: w(ROLE[r]) }))}
        />
        <p className="small soft">{w(CAN[role])}</p>
        {code ? (
          <div className="code-out" role="status">
            <p className="num">
              {code.slice(0, 3)} {code.slice(3)}
            </p>
            <p className="small">{w("sync_share_sub")}</p>
            {there ? <p className="small soft">{w("code_use", { u: there, j: w("join") })}</p> : <p className="small t-warn">{w("only_here")}</p>}
          </div>
        ) : (
          <button type="button" className="b b-main" onClick={() => void make()}>
            {w("make_code")}
          </button>
        )}
      </div>
    </section>
  );
}

/* ───────── bank messages without any typing ───────── */

function SmsKey() {
  const { w } = useWords();
  const link = useStore((s) => s.links[s.active])!;
  const [key, setKey] = useState("");
  const [at0, setAt] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const copy = async (x: string) => (await copyText(x)) && toast(w("copied"));
  const there = forOthers(link.url, at0);
  const make = async () => {
    try {
      const r = await onServer<{ token: string; at: string[] }>("POST", "/v1/alerts-key");
      setAt(r.at);
      setKey(r.token);
    } catch {
      toast(w("sync_fail"));
    }
  };
  return (
    <section className="card">
      <button type="button" className="row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="row-main">
          <span className="row-title">{w("sms_key")}</span>
        </span>
      </button>
      {open && (
        <div className="ask-sure">
          <p className="small">{w("sms_key_sub")}</p>
          {key ? (
            <>
              {!there && <p className="small t-warn">{w("only_here")}</p>}
              <code className="key">{there ?? link.url}/v1/inbox</code>
              <button type="button" className="b b-sm" onClick={() => void copy(`${there ?? link.url}/v1/inbox`)}>
                {w("copy_addr")}
              </button>
              <code className="key">Bearer {key}</code>
              <button type="button" className="b b-sm b-main" onClick={() => void copy(`Bearer ${key}`)}>
                {w("copy_key")}
              </button>
              <p className="small t-warn">{w("key_once")}</p>
            </>
          ) : (
            <button type="button" className="b" onClick={() => void make()}>
              {w("make_key")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/* ───────── leaving ───────── */

function Leave() {
  const { w } = useWords();
  const link = useStore((s) => s.links[s.active])!;
  const id = useStore((s) => s.active);
  const name = useStore((s) => s.seed?.name ?? "");
  const [step, setStep] = useState<"" | "leave" | "delete">("");
  const [typed, setTyped] = useState("");
  const wipe = async () => {
    try {
      await onServer("DELETE", "/v1/shop", { name: typed.trim() });
      setLink(id, undefined);
      toast(w("done"));
    } catch {
      toast(w("sync_fail"));
    }
  };
  if (step === "delete")
    return (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void wipe();
        }}
      >
        <p>{w("srv_delete_sure", { s: name })}</p>
        <input className="inp" value={typed} aria-label={w("shop_name")} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
        <div className="b-row b-row-fill">
          <button type="submit" className="b b-red" disabled={typed.trim() !== name}>
            {w("delete_yes")}
          </button>
          <button type="button" className="b" onClick={() => setStep("")}>
            {w("keep")}
          </button>
        </div>
      </form>
    );
  return (
    <section className="danger">
      {step === "leave" && link.role !== "owner" ? (
        <div className="stack">
          <p>{w("delete_sure", { s: name })}</p>
          <div className="b-row b-row-fill">
            <button type="button" className="b b-red" onClick={() => void leave().catch(() => removeShop(id)).then(() => go("chat", true))}>
              {w("sync_leave")}
            </button>
            <button type="button" className="b" onClick={() => setStep("")}>
              {w("keep")}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="b b-plain b-wide" onClick={() => (link.role === "owner" ? void leave().then(() => toast(w("news_unlinked"))) : setStep("leave"))}>
          {w("sync_leave")}
        </button>
      )}
      {link.role === "owner" && (
        <button type="button" className="b b-plain b-wide" onClick={() => setStep("delete")}>
          {w("srv_delete")}
        </button>
      )}
    </section>
  );
}
