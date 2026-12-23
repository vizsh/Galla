import "@fontsource-variable/anek-latin/wght.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "@fontsource-variable/anek-gujarati/wght.css";
import "./ui/app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { indexFor } from "./brain/index.ts";
import { onTalk, restoreTalks, send } from "./chat.ts";
import { PACKS } from "./data/packs/index.ts";
import type { ShopTypeId } from "./data/types.ts";
import { keepOffline } from "./install.ts";
import { findAi, ON_THIS_COMPUTER } from "./llm.ts";
import { learn } from "./brain/model.ts";
import { go } from "./route.ts";
import { boot, EMBED, get, openSample } from "./store.ts";
import { startSync } from "./sync.ts";
import { App } from "./ui/App.tsx";
import { watchArrivals } from "./ui/arrivals.tsx";
import { Stuck } from "./ui/Stuck.tsx";

/* The landing page opens the app with ?shop=, ?ask=, ?start=1 or, in its own phone, ?embed=1. */
const q = new URLSearchParams(location.search);
const type = q.get("shop") as ShopTypeId | null;
const question = q.get("ask")?.slice(0, 300);

const root = createRoot(document.getElementById("root")!);
const opened = await boot();
if (opened) await restoreTalks();
else root.render(<Stuck />);

if (opened) start();

function start() {
  if (type && Object.hasOwn(PACKS, type)) openSample(type);
  else if ((question || EMBED) && !get().shop) openSample("kirana");
  if (q.get("start") === "1") go(get().shop ? "shop/new" : "chat", true);
  else if (question || (EMBED && !location.hash)) go("chat", true);
  // The question is asked once, not again on every reload.
  if (question || type || q.has("start")) {
    for (const k of ["ask", "shop", "start"]) q.delete(k);
    const rest = q.toString();
    history.replaceState(history.state, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);
  }

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

  watchArrivals();
  startSync();

  const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
  idle(() => {
    // Ready before the first question: the word index is the only slow part.
    const { shop, prefs } = get();
    if (shop) indexFor(shop);
    void learn();
    if (!EMBED) keepOffline();
    if (question) void send(question, "text");
    if (prefs.ai && ON_THIS_COMPUTER) void findAi(prefs.model);
  });

  if (EMBED && window.parent !== window) {
    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin || e.data?.type !== "galla:ask" || typeof e.data.text !== "string") return;
      go("chat");
      void send(e.data.text, "tap");
    });
    const tell = (m: object) => window.parent.postMessage(m, location.origin);
    onTalk((now) => tell({ type: "galla:now", ...now }));
    tell({ type: "galla:ready" });
  }
}
