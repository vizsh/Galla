import { useMemo, useState } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import CountUp from "@/components/reactbits/CountUp";
import { AI_METHODS, MARKET, ROADMAP } from "@/content/copy";
import { WHATSAPP_READY, startLink } from "@/lib/cta";
import { seeded } from "@/lib/models";
import { Circled, Struck, Tick } from "../Ink";
import { Segmented } from "../tools/kit";
import { Head } from "./Head";

const WILL = [
  "Read only what the shop already records.",
  "Show where every number came from.",
  "Ask before anything goes to a customer.",
  "Say when it isn't sure, and ask one question.",
];

const WONT = [
  "Ask you to type every sale",
  "Message a customer on its own",
  "Guess item-level cash sales",
  "Unfreeze an account, or give legal or tax advice",
  "Lend money",
  "Share your data without asking",
];

export function Limits() {
  return (
    <section id="limits" className="section section-tight sheet-pad" aria-labelledby="limits-title">
      <div className="limits">
        <h2 id="limits-title" className="h2 h2-sm">
          What Galla will and won't do
          <span className="gloss" lang="hi">
            इस खाते के नियम
          </span>
        </h2>
        <div>
          <h3 className="h3 h3-sm">Will</h3>
          <ul className="marks">
            {WILL.map((w, i) => (
              <li key={w}>
                <Tick delay={i * 0.12} />
                {w}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="h3 h3-sm">Won't</h3>
          <ul className="marks wont">
            {WONT.map((w, i) => (
              <li key={w}>
                <Struck delay={i * 0.12}>{w}</Struck>
              </li>
            ))}
          </ul>
        </div>
        <p className="ai-rule">
          <span className="hand">The AI rule:</span> language models only read bills, pages, messages and voice. Every total,
          forecast and alert is worked out by code you can check. Tap any underlined number in the phone above to see its
          record.
        </p>
      </div>
    </section>
  );
}

export function Close() {
  return (
    <section id="start" className="section section-tight sheet-pad close" aria-labelledby="start-title">
      <div className="close-grid">
        <div>
          <h2 id="start-title" className="h2">
            Open a fresh page
            <span className="gloss" lang="hi">
              नया पन्ना
            </span>
          </h2>
          <p className="lead">
            The first pilot is planned with shops near three stations on the Central line. If your shop is nearby, say
            namaste.
          </p>
          <ol className="steps">
            <li>
              <span className="step-n hand" aria-hidden="true">
                1
              </span>
              <span>Message us on WhatsApp with your shop's name and area.</span>
            </li>
            <li>
              <span className="step-n hand" aria-hidden="true">
                2
              </span>
              <span>We come to the shop and set Galla up on your phone, with you.</span>
            </li>
            <li>
              <span className="step-n hand" aria-hidden="true">
                3
              </span>
              <span>The next morning at 8, your first three decisions arrive.</span>
            </li>
          </ol>
          {WHATSAPP_READY ? (
            <a className="btn-stamp btn-big" {...startLink}>
              Start on WhatsApp
              <ArrowRight size={22} strokeWidth={2.2} aria-hidden="true" />
            </a>
          ) : (
            <p className="not-live">The pilot's WhatsApp line isn't live on this page yet.</p>
          )}
        </div>
        <RailMap />
      </div>
    </section>
  );
}

const STATIONS = [
  { name: "Sion", pilot: false },
  { name: "Kurla", pilot: true },
  { name: "Vidyavihar", pilot: true },
  { name: "Ghatkopar", pilot: true },
  { name: "Vikhroli", pilot: false },
];

function RailMap() {
  const x = (i: number) => 40 + i * 120;
  const y = (i: number) => 40 + i * 62;
  return (
    <figure className="rail-map">
      <svg
        className="rail-h"
        viewBox="0 0 560 124"
        role="img"
        aria-label="Central line: Sion, Kurla, Vidyavihar, Ghatkopar, Vikhroli. The pilot is planned near Kurla, Vidyavihar and Ghatkopar."
      >
        <path d="M10 70 H550" className="rail-line" />
        <path d="M10 78 H550" className="rail-line" />
        {Array.from({ length: 46 }, (_, i) => (
          <line key={i} x1={14 + i * 12} x2={14 + i * 12} y1={66} y2={82} className="rail-sleeper" />
        ))}
        {STATIONS.map((s, i) => (
          <g key={s.name}>
            <rect x={x(i) - 7} y={66} width={14} height={16} rx={2} className={s.pilot ? "stn stn-pilot" : "stn"} />
            <text x={x(i)} y={s.pilot ? 48 : 110} textAnchor="middle" className={s.pilot ? "stn-name stn-name-pilot" : "stn-name"}>
              {s.name}
            </text>
          </g>
        ))}
        <path d="M128 40 C150 14 420 10 446 44 C466 72 420 98 282 98 C160 98 104 86 116 58 C122 44 140 34 170 30" className="rail-ring" />
      </svg>
      <svg
        className="rail-v"
        viewBox="0 0 300 330"
        role="img"
        aria-label="Central line: Sion, Kurla, Vidyavihar, Ghatkopar, Vikhroli. The pilot is planned near Kurla, Vidyavihar and Ghatkopar."
      >
        <path d="M56 12 V318" className="rail-line" />
        <path d="M64 12 V318" className="rail-line" />
        {Array.from({ length: 26 }, (_, i) => (
          <line key={i} x1={50} x2={70} y1={16 + i * 12} y2={16 + i * 12} className="rail-sleeper" />
        ))}
        {STATIONS.map((s, i) => (
          <g key={s.name}>
            <rect x={52} y={y(i) - 7} width={16} height={14} rx={2} className={s.pilot ? "stn stn-pilot" : "stn"} />
            <text x={88} y={y(i) + 5} className={s.pilot ? "stn-name stn-name-pilot" : "stn-name"}>
              {s.name}
            </text>
          </g>
        ))}
        <path d="M40 86 C60 70 210 66 236 92 C258 118 254 214 226 240 C196 262 64 262 42 238 C22 214 24 112 46 88 C52 82 62 76 76 74" className="rail-ring" />
      </svg>
      <figcaption className="rail-cap">Central line. The pilot is planned near the three circled stations.</figcaption>
    </figure>
  );
}

type By = "all" | "model" | "code";

export function Investors() {
  const [by, setBy] = useState<By>("all");
  const rows = AI_METHODS.filter((m) => by === "all" || m.by === by);
  return (
    <section id="investors" className="section sheet-pad" aria-labelledby="investors-title">
      <Head id="investors-title" title="The back pages" hi="पीछे के पन्ने">
        <p className="lead">
          For the Bharat AI Launchpad jury and for investors: the market, how the AI works, how the pilot will be measured,
          and what comes next.
        </p>
      </Head>

      <div className="folio">
        <div className="folio-block span-8">
          <h3 className="h3 h3-sm">The market, from desk research</h3>
          <table className="ledger market">
            <thead>
              <tr>
                <th scope="col" className="num">
                  Figure
                </th>
                <th scope="col">What it says</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {MARKET.map((m) => (
                <tr key={m.source}>
                  <td className="num fig">
                    <CountUp to={m.value} separator="," grouping="indian" suffix={m.suffix ?? ""} duration={1.4} />
                  </td>
                  <td>{m.what}</td>
                  <td className="source">{m.source}</td>
                </tr>
              ))}
              <tr>
                <td className="num fig hand">Freezes</td>
                <td>merchant UPI accounts frozen over payments they received</td>
                <td className="source">News reports from Indore traders; an Andhra Pradesh High Court order</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="folio-block span-4 folio-note">
          <h3 className="h3 h3-sm">The insight</h3>
          <p className="insight">
            Quick commerce wins on memory as much as speed: it knows every household's rhythm. A kirana already produces the
            same signals in UPI alerts, distributor bills, WhatsApp orders and the khata. Nobody reads them. Galla does,
            without asking the owner to type.
          </p>
        </div>

        <div className="folio-block span-12">
          <div className="folio-row">
            <h3 className="h3 h3-sm">How the AI works</h3>
            <Segmented
              label="Show"
              value={by}
              onChange={setBy}
              options={[
                { value: "all", label: "Every job" },
                { value: "model", label: "A model reads" },
                { value: "code", label: "Code decides" },
              ]}
            />
          </div>
          <table className="ledger methods" aria-live="polite">
            <thead>
              <tr>
                <th scope="col">Job</th>
                <th scope="col">Method</th>
                <th scope="col">Checked by</th>
                <th scope="col">Who</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.job}>
                  <th scope="row">{m.job}</th>
                  <td>{m.method}</td>
                  <td>{m.check}</td>
                  <td>
                    <span className="who" data-by={m.by}>
                      {m.by === "model" ? "Model reads" : "Code decides"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="folio-block span-7">
          <h3 className="h3 h3-sm">How the pilot will be measured</h3>
          <Holdout />
        </div>

        <div className="folio-block span-5">
          <h3 className="h3 h3-sm">Where Galla stands</h3>
          <ul className="plain">
            <li>
              <b>Stage:</b> concept and prototype, built for Bharat AI Launchpad 2027, Retail and Local Markets track.
            </li>
            <li>
              <b>Not yet:</b> no customers, no pilot, no revenue.
            </li>
            <li>
              <b>Next:</b> a pilot with one Ghatkopar distributor and about 30 shops in Ghatkopar, Vidyavihar and Kurla.
            </li>
            <li>
              <b>Business model:</b> open, to be tested in the pilot. One route is through distributors: the salesman already
              visits every week, and Galla's reorder lists make cleaner orders, shared only with the shop's consent.
            </li>
          </ul>
          <h3 className="h3 h3-sm later-title">Later pages, not built</h3>
          <ul className="later">
            {ROADMAP.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const N = 50;

function Holdout() {
  const [draw, setDraw] = useState(1);
  const held = useMemo(() => {
    const r = seeded(draw * 7919);
    const ids = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return new Set(ids.slice(0, N / 5));
  }, [draw]);
  return (
    <div className="holdout">
      <p className="holdout-copy">
        Every household Galla flags is drawn at random into one of two groups. Most get the reminder; one in five is held
        out and gets nothing. After four weeks, the difference in who came back is what Galla earned the shop.
      </p>
      <div className="holdout-grid" role="img" aria-label={`${N} flagged households: ${N - N / 5} reminded, ${N / 5} held out at random`}>
        {Array.from({ length: N }, (_, i) => (
          <span key={`${draw}-${i}`} className="hh-dot" data-held={held.has(i) || undefined} />
        ))}
      </div>
      <div className="holdout-foot">
        <span className="key-dot">Reminded, 80%</span>
        <span className="key-dot key-held">Held out, 20%</span>
        <button type="button" className="link-btn" onClick={() => setDraw((d) => d + 1)}>
          <Shuffle size={15} aria-hidden="true" />
          Draw again
        </button>
      </div>
      <p className="holdout-note">
        Also measured: stockout days avoided, flagged payments, udhaar recovered, and the owner's minutes a day.{" "}
        <Circled>No results yet</Circled>: the pilot hasn't run.
      </p>
    </div>
  );
}

export function FinePrint() {
  return (
    <section className="fineprint sheet-pad" aria-labelledby="fine-title">
      <h2 id="fine-title" className="fine-title">
        Fine print
      </h2>
      <div className="fine-cols">
        <p>
          <b>Sample data.</b> Every shop, person, phone number, message, price and amount on this page is made up to show
          how Galla is designed to work. The tools run on that sample shop, in your browser.
        </p>
        <p>
          <b>Limits.</b> Galla doesn't itemise cash sales, unfreeze accounts, give legal or tax advice, or lend money. It
          never messages a customer without the owner's tap.
        </p>
        <p>
          <b>Data.</b> Galla reads only what the shop shares with it: payment alerts on the shop phone, and the photos,
          voice notes and orders sent to its WhatsApp number.
        </p>
        <p>
          <b>Sources.</b> AICPDF (kirana closures in FY25, as claimed by the federation); Datum Intelligence (quick-commerce
          spend shift); PayNearby MSME Digital Index 2026 (cash share); news reports on merchant UPI freezes in Indore and
          an Andhra Pradesh High Court order.
        </p>
        <p>
          <b>About.</b> Galla is an entry in Bharat AI Launchpad 2027, Retail and Local Markets track. It is not affiliated
          with WhatsApp, Meta, NPCI or any UPI app. Product names in the samples belong to their owners.
        </p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="foot on-cloth">
      <a className="mark" href="#top">
        <b>Galla</b>
        <span lang="hi">गल्ला</span>
        <span className="sr-only">, back to top</span>
      </a>
      <p className="foot-line">dukaan ki yaaddasht</p>
      <p className="foot-small">© 2026 the Galla team</p>
    </footer>
  );
}
