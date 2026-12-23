import { useId, useState } from "react";
import { SHOPS } from "@/content/copy";
import { WHATSAPP_READY, appUrl, whatsappHref } from "@/lib/cta";
import { Front } from "../art/Front";
import { useReduced } from "../state";

/** The visitor's own shop: they paint the board, choose the trade, and walk in. */
export function Board() {
  const still = useReduced();
  const id = useId();
  const [name, setName] = useState("");
  const [shop, setShop] = useState(SHOPS[0]);

  /** What was painted here is waiting in the app's first questions. */
  const carry = () => {
    try {
      if (name.trim()) sessionStorage.setItem("galla.board", JSON.stringify({ name: name.trim(), type: shop.id }));
      else sessionStorage.removeItem("galla.board");
    } catch {
      /* Private windows may refuse; the app asks for the name then. */
    }
  };

  const letters = Math.max(9, (name || "Your shop's name").length);
  return (
    <section id="shop" className="own" aria-labelledby="own-title">
      <div className="wrap own-in">
        <div className="own-copy">
          <h2 id="own-title" className="h2">
            Now put your name on the board
          </h2>
          <p className="lead">
            Pick what you sell. Galla opens with that trade's usual items, suppliers and seasons, then learns yours.
          </p>
          <div className="own-kinds" role="radiogroup" aria-label="Kind of shop">
            {SHOPS.map((s) => (
              <label key={s.id}>
                <input type="radio" name="kind" value={s.id} checked={s.id === shop.id} onChange={() => setShop(s)} />
                <span>{s.name}</span>
              </label>
            ))}
          </div>
          <div className="own-go">
            <a className="btn btn-red" href={appUrl({ start: true })} onClick={carry}>
              Set up my shop
            </a>
            <a className="own-look" href={appUrl({ shop: shop.id, ask: shop.ask })}>
              Look inside a sample first
            </a>
            {WHATSAPP_READY && (
              <a className="own-look" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                Talk to us on WhatsApp
              </a>
            )}
          </div>
          <p className="own-note">
            A stock list or bank statement helps, but nothing is needed. For the first two weeks Galla says which figures
            are typical and which are your own.
          </p>
        </div>

        <div className="own-shop">
          <Front trade={shop.id} still={still} />
          <label className="sign" htmlFor={id}>
            <span className="sr-only">Your shop's name</span>
            <input
              id={id}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your shop's name"
              maxLength={34}
              autoComplete="organization"
              spellCheck={false}
              enterKeyHint="done"
              // Hindi and Gujarati letters stand taller than English ones.
              style={{ fontSize: `min(${/[\u0900-\u0aff]/.test(name) ? 5.4 : 6.7}cqw, ${(134 / letters).toFixed(2)}cqw)` }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
            <span className="sign-kind">{shop.sign}</span>
            {!name && (
              <span className="sign-hint" aria-hidden="true">
                Tap and type
              </span>
            )}
          </label>
          <a className="own-ask" lang="hi-Latn" key={shop.id} href={appUrl({ shop: shop.id, ask: shop.ask })}>
            {shop.ask}
          </a>
        </div>
      </div>
    </section>
  );
}
