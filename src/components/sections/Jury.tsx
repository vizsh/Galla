import { Suspense, lazy, useMemo, useState, type ReactNode } from "react";
import CountUp from "@/components/reactbits/CountUp";
import { AI_METHODS, MARKET, ROADMAP } from "@/content/copy";
import { STRUGGLES } from "@/content/struggles";
import { seeded } from "@/lib/models";
import { Head } from "./Head";
import { PlusSign } from "../signs";

const Sums = lazy(() => import("./Sums"));

/** One folded page: its name, the one fact worth knowing, and the rest for whoever opens it. */
function Fact({ id, title, fact, children }: { id: string; title: string; fact: string; children: (open: boolean) => ReactNode }) {
  const [seen, setSeen] = useState(false);
  return (
    <details className="fact" id={id} onToggle={(e) => e.currentTarget.open && setSeen(true)}>
      <summary>
        <h3 className="fact-title">{title}</h3>
        <span className="fact-line">{fact}</span>
        <PlusSign size={26} />
      </summary>
      <div className="fact-body">{children(seen)}</div>
    </details>
  );
}

export function Jury() {
  return (
    <section id="jury" className="jury" aria-labelledby="jury-title">
      <div className="wrap">
        <Head id="jury-title" title="For the jury and investors">
          One fact on each line. Open a line for the rest.
        </Head>

        <Fact id="problem" title="The problem" fact="Twelve things an owner carries in one head, and what Galla does with each.">
          {() => (
            <table className="ledger struggles">
              <thead>
                <tr>
                  <th scope="col">The moment</th>
                  <th scope="col">What Galla does</th>
                  <th scope="col">Our proof that it matters</th>
                </tr>
              </thead>
              <tbody>
                {STRUGGLES.map((s) => (
                  <tr key={s.moment}>
                    <th scope="row">{s.moment}</th>
                    <td>{s.does}</td>
                    <td className="source" data-guess={!s.proof || undefined}>
                      {s.proof ?? "Our assumption, to check with owners"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Fact>

        <Fact id="market" title="The market" fact="About 2 lakh kiranas closed in the year to October 2024, by the distributors' federation's count.">
          {(seen) => (
            <div className="market">
              <dl>
                {MARKET.map((m) => (
                  <div key={m.what}>
                    <dt>{m.value === undefined ? m.figure : seen ? <CountUp to={m.value} separator="," grouping="indian" suffix={m.suffix ?? ""} duration={1.1} /> : `${m.value}${m.suffix ?? ""}`}</dt>
                    <dd>
                      {m.what}
                      <small>{m.source}</small>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="market-say">
                Quick commerce wins on memory as much as speed: it knows every household's rhythm. A kirana already produces
                the same signals in payment alerts, distributor bills, orders and the khata. Nobody reads them. Galla does.
              </p>
            </div>
          )}
        </Fact>

        <Fact id="ai" title="How the AI works" fact="87% right on 113 sentences it had never seen. We wrote them ourselves.">
          {() => (
            <table className="ledger methods">
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">How it is done</th>
                  <th scope="col">What keeps it honest</th>
                </tr>
              </thead>
              <tbody>
                {AI_METHODS.map((m) => (
                  <tr key={m.job}>
                    <th scope="row">
                      {m.job}
                      <span className="who" data-by={m.now ? m.by : "later"}>
                        {!m.now ? "Planned for the pilot" : m.by === "model" ? "A model reads" : "Code decides"}
                      </span>
                    </th>
                    <td>{m.method}</td>
                    <td>{m.check}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Fact>

        <Fact id="sums" title="The sums, to try yourself" fact="Regulars, stock, payments and orders. Change a number and watch the decision change.">
          {(seen) =>
            seen && (
              <Suspense fallback={<p className="fact-wait">Opening the sums…</p>}>
                <Sums />
              </Suspense>
            )
          }
        </Fact>

        <Fact id="pilot" title="How the pilot will be measured" fact="One flagged household in five is left alone, to see who would have come back anyway.">
          {() => (
            <div className="pilot">
              <Holdout />
              <RailMap />
            </div>
          )}
        </Fact>

        <Fact id="stands" title="Where Galla stands" fact="A working prototype on sample data. No customers, no pilot and no revenue yet.">
          {() => (
            <div className="stands">
              <ul>
                <li>
                  <b>Next:</b> a pilot with one Ghatkopar distributor and about 30 shops in Ghatkopar, Vidyavihar and Kurla.
                </li>
                <li>
                  <b>Business model:</b> open, to be tested in the pilot. One route is through distributors: the salesman
                  already visits every week, and Galla's reorder lists make cleaner orders, shared only with the shop's
                  consent.
                </li>
                <li>
                  <b>Built for</b> Bharat AI Launchpad 2027, Retail and Local Markets track.
                </li>
              </ul>
              <div>
                <h4>Later, not built yet</h4>
                <ul>
                  {ROADMAP.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Fact>

        <Fact id="fine" title="Fine print and sources" fact="Every shop, person, message and amount in the samples is made up.">
          {() => (
            <div className="fine">
              <p>
                <b>Sample data.</b> That includes the phone numbers, prices and the sample shops in the app. The app and the
                sums run in your browser.
              </p>
              <p>
                <b>Limits.</b> Galla doesn't itemise cash sales, unfreeze accounts, give legal or tax advice, or lend money.
                It never messages a customer; it writes the message and the owner sends it.
              </p>
              <p>
                <b>Data.</b> The prototype keeps a shop's records on the owner's own device, unless they connect it to a shop
                server they run themselves. Galla is designed to read only what the shop shares with it.
              </p>
              <p>
                <b>Sources.</b> AICPDF (closures in the year to October 2024, as claimed by the federation; near-expiry stock, reported by
                Storyboard18); Business Today, December 2026 (closures projected to 2031) and 2020 (one owner's udhaar);
                Datum Intelligence (quick-commerce spend); Flourish Ventures, 2022 (survey of 200 owners); Kotak Neo, 2026
                (distributor credit); a profile of one owner on Medium; news reports on merchant UPI freezes in Indore and an
                Andhra Pradesh High Court order.
              </p>
              <p>
                <b>Not affiliated</b> with WhatsApp, Meta, NPCI, any bank or any UPI app. Product names in the samples belong
                to their owners.
              </p>
            </div>
          )}
        </Fact>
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
      <p>
        Every household Galla flags is drawn at random into one of two groups. Most get the reminder; one in five gets
        nothing. After four weeks, the difference in who came back is what Galla earned the shop.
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
          Draw again
        </button>
      </div>
      <p>
        Also measured: stockout days avoided, flagged payments, udhaar recovered, and the owner's minutes a day.{" "}
        <b>No results yet:</b> the pilot hasn't run.
      </p>
    </div>
  );
}

const STATIONS = [
  { name: "Sion", pilot: false },
  { name: "Kurla", pilot: true },
  { name: "Vidyavihar", pilot: true },
  { name: "Ghatkopar", pilot: true },
  { name: "Vikhroli", pilot: false },
];

/** Where the pilot is planned, as a line of stations. */
function RailMap() {
  return (
    <figure className="rail">
      <ol aria-label="Stations on Mumbai's Central line">
        {STATIONS.map((s) => (
          <li key={s.name} data-pilot={s.pilot || undefined}>
            {s.name}
            {s.pilot && <span className="sr-only">, pilot planned nearby</span>}
          </li>
        ))}
      </ol>
      <figcaption>Planned with shops near the three marked stations on Mumbai's Central line. It hasn't started.</figcaption>
    </figure>
  );
}
