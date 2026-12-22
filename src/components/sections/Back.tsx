import { ArrowRight } from "lucide-react";
import CountUp from "@/components/reactbits/CountUp";
import { AI_METHODS, MARKET, ROADMAP } from "@/content/copy";
import { WHATSAPP_READY, startLink } from "@/lib/cta";
import { Struck, Tick } from "../Ink";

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
  "Lend money, or share your shop's data without your say",
];

export function Limits() {
  return (
    <section id="limits" className="section sheet-pad" aria-labelledby="limits-title">
      <header className="head">
        <h2 id="limits-title" className="h2">
          What Galla will and won't do
          <span className="gloss" lang="hi">
            इस खाते के नियम
          </span>
        </h2>
      </header>
      <div className="limits">
        <div>
          <h3 className="h3">Will</h3>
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
          <h3 className="h3">Won't</h3>
          <ul className="marks wont">
            {WONT.map((w, i) => (
              <li key={w}>
                <Struck delay={i * 0.12}>{w}</Struck>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="ai-rule">
        <span className="hand">The AI rule:</span> language models only read bills, pages, messages and voice. Every
        total, forecast and alert is worked out by code you can check.
      </p>
    </section>
  );
}

export function Close() {
  return (
    <section id="start" className="section sheet-pad close" aria-labelledby="start-title">
      <header className="head">
        <h2 id="start-title" className="h2">
          Open a fresh page
          <span className="gloss" lang="hi">
            नया पन्ना
          </span>
        </h2>
        <p className="lead">
          The first pilot is planned with shops in Ghatkopar, Vidyavihar and Kurla. If your shop is nearby, say
          namaste.
        </p>
      </header>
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
    </section>
  );
}

export function Investors() {
  return (
    <section id="investors" className="section sheet-pad" aria-labelledby="investors-title">
      <header className="head">
        <h2 id="investors-title" className="h2">
          The back pages
          <span className="gloss" lang="hi">
            पीछे के पन्ने
          </span>
        </h2>
        <p className="lead">
          For the Bharat AI Launchpad jury and for investors: the market, how the AI works, where Galla stands and
          what comes next.
        </p>
      </header>

      <div className="folio">
        <div className="folio-block wide">
          <h3 className="h3">The market, from desk research</h3>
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

        <div className="folio-block">
          <h3 className="h3">The insight</h3>
          <p className="insight">
            Quick commerce wins on memory as much as speed: it knows every household's rhythm. A kirana already
            produces the same signals in UPI alerts, distributor bills, WhatsApp orders and the khata. Nobody reads
            them. Galla does, without asking the owner to type.
          </p>
        </div>

        <div className="folio-block">
          <h3 className="h3">How it makes money</h3>
          <ul className="plain">
            <li>
              <b>Free for shops:</b> the UPI ledger, bill reading and the order desk.
            </li>
            <li>
              <b>A paid tier:</b> Regulars, Raksha and the morning briefing, priced after pilot interviews.
            </li>
            <li>
              <b>Through distributors:</b> the salesman already visits every week. Galla's reorder lists make cleaner,
              larger orders, shared only with the shop's consent.
            </li>
            <li>
              <b>Later:</b> a consented record for lenders, and aggregated, anonymised demand data for brands.
            </li>
          </ul>
        </div>

        <div className="folio-block wide">
          <h3 className="h3">How the AI works</h3>
          <table className="ledger methods">
            <thead>
              <tr>
                <th scope="col">Job</th>
                <th scope="col">Method</th>
                <th scope="col">Checked by</th>
              </tr>
            </thead>
            <tbody>
              {AI_METHODS.map((m) => (
                <tr key={m.job}>
                  <th scope="row">{m.job}</th>
                  <td>{m.method}</td>
                  <td>{m.check}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ai-rule">
            <span className="hand">Rule:</span> language models only read. Every number comes from code.
          </p>
        </div>

        <div className="folio-block">
          <h3 className="h3">Where Galla stands</h3>
          <ul className="plain">
            <li>
              <b>Stage:</b> concept and prototype, built for Bharat AI Launchpad 2027, Retail and Local Markets track.
            </li>
            <li>
              <b>Not yet:</b> no customers, no pilot, no revenue.
            </li>
            <li>
              <b>Next:</b> a pilot with one Ghatkopar distributor and about 30 shops in Ghatkopar, Vidyavihar and
              Kurla.
            </li>
            <li>
              <b>The pilot will measure:</b> revenue kept from regulars won back against a 20% holdout, stockout days
              avoided, flagged payments, udhaar recovered, and the owner's minutes per day.
            </li>
          </ul>
        </div>

        <div className="folio-block">
          <h3 className="h3">Later pages, not built</h3>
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

export function FinePrint() {
  return (
    <section className="fineprint sheet-pad" aria-labelledby="fine-title">
      <h2 id="fine-title" className="fine-title">
        Fine print
      </h2>
      <div className="fine-cols">
        <p>
          <b>Sample data.</b> Every shop, person, phone number, message and amount on this page is made up to show how
          Galla is designed to work.
        </p>
        <p>
          <b>Limits.</b> Galla doesn't itemise cash sales, unfreeze accounts, give legal or tax advice, or lend money.
          It never messages a customer without the owner's tap.
        </p>
        <p>
          <b>Data.</b> Galla reads only what the shop shares with it: payment alerts on the shop phone, and the photos,
          voice notes and orders sent to its WhatsApp number.
        </p>
        <p>
          <b>Sources.</b> AICPDF (kirana closures in FY25, as claimed by the federation); Datum Intelligence
          (quick-commerce spend shift); PayNearby MSME Digital Index 2026 (cash share); news reports on merchant UPI
          freezes in Indore and an Andhra Pradesh High Court order.
        </p>
        <p>
          <b>About.</b> Galla is an entry in Bharat AI Launchpad 2027, Retail and Local Markets track. It is not
          affiliated with WhatsApp, Meta, NPCI or any UPI app. Product names in the samples belong to their owners.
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
