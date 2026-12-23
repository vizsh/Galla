import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { back, basePath, go, listenNow, startAt, useRoute, type Tab } from "../route.ts";
import { dismissNotice, EMBED, useRole, useStore } from "../store.ts";
import { Home } from "./Home.tsx";
import { CloseSign, MicSign } from "./icons.tsx";
import { Khata } from "./Khata.tsx";
import { htmlLang, Toasts, useWords } from "./kit.tsx";
import { SheetHost } from "./Sheets.tsx";
import { Shop } from "./Shop.tsx";
import { Start } from "./Start.tsx";
import type { Word } from "./strings.ts";

const EventsList = lazy(() => import("./Events.tsx").then((m) => ({ default: m.EventsList })));

const TABS: { id: Tab; word: Word }[] = [
  { id: "chat", word: "galla" },
  { id: "khata", word: "khata" },
  { id: "shop", word: "shop" },
];

/** The books and the settings keep the same box at the bottom as the talk, so asking is always in one place. */
function AskBar() {
  const { w } = useWords();
  const write = () => {
    // Within the tap itself, or a phone won't bring up its keyboard.
    flushSync(() => go("chat"));
    document.querySelector<HTMLTextAreaElement>(".composer textarea")?.focus();
  };
  return (
    <div className="ask-bar">
      <button type="button" className="ask-bar-box" onClick={write}>
        {w("type_here")}
      </button>
      <button type="button" className="mic" onClick={listenNow} aria-label={w("speak")}>
        <MicSign size={28} />
      </button>
    </div>
  );
}

export function App() {
  const shop = useStore((s) => s.shop);
  const notice = useStore((s) => s.notice);
  const owner = useRole() === "owner";
  const { tab, rest, sheet } = useRoute();
  const { lang, w } = useWords();
  const path = basePath({ tab, rest });

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  // A new screen starts at its top; Back returns to where you were.
  const seen = useRef(path);
  useLayoutEffect(() => {
    if (seen.current !== path) scrollTo(0, startAt());
    seen.current = path;
  }, [path]);

  const fresh = tab === "shop" && rest[0] === "new";
  if (!shop || fresh)
    return (
      <>
        <Start onBack={shop ? () => back("chat") : undefined} />
        <Toasts />
      </>
    );

  return (
    <div className="app" data-embed={EMBED || undefined} data-tab={tab} data-voice={sheet?.name === "voice" || undefined}>
      <nav className="tabs" aria-label="Galla">
        <p className="rail-name" lang="hi" aria-hidden="true">
          गल्ला
        </p>
        {TABS.map(({ id, word }) => (
          <a
            key={id}
            className="tab"
            href={`#/${id}`}
            aria-current={tab === id ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              go(id);
            }}
          >
            {w(word)}
          </a>
        ))}
      </nav>

      <main className="screen" id="main">
        {notice && (
          <div className="notice" role="alert">
            <p>{w(notice === "reset" ? "reset_notice" : "storage_full")}</p>
            <button type="button" className="icon-b" onClick={dismissNotice} aria-label={w("close")}>
              <CloseSign size={18} />
            </button>
          </div>
        )}
        {tab === "chat" && <Home key={shop.id} />}
        {tab === "khata" && <Khata />}
        {tab === "shop" && <Shop />}
        {tab !== "chat" && <AskBar />}
      </main>

      {shop.sample && !EMBED && owner && (
        <aside className="side" aria-label={w("try_it")}>
          <h2 className="h2">{w("try_it")}</h2>
          <p className="small soft">{w("try_sub")}</p>
          <Suspense fallback={null}>
            <EventsList inline />
          </Suspense>
        </aside>
      )}

      <SheetHost />
      <Toasts />
    </div>
  );
}
