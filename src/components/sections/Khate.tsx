import { useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { ArrowRight } from "lucide-react";
import { DECISIONS } from "@/content/copy";
import { SOURCES, type SourceId } from "@/lib/sources";
import { Circled, InkDraw, Struck } from "../Ink";
import { useOpening } from "../state";

/** A decision stamp that comes down when it scrolls into view. */
export function StampMark({ title, detail, tilt }: { title: string; detail: string; tilt: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.8 });
  const { reduced } = useOpening();
  return (
    <motion.div
      ref={ref}
      className="stamp"
      style={{ rotate: tilt }}
      initial={reduced ? false : { opacity: 0, scale: 1.45, rotate: tilt + 7 }}
      animate={seen || reduced ? { opacity: 1, scale: 1, rotate: tilt } : undefined}
      transition={{ type: "spring", stiffness: 560, damping: 16, mass: 0.9, opacity: { duration: 0.1 } }}
    >
      <span className="stamp-title">{title}</span>
      <span className="stamp-detail">{detail}</span>
    </motion.div>
  );
}

type KhataProps = {
  id: string;
  name: string;
  hi: string;
  promise: string;
  body: string;
  feeds: (SourceId | "voice")[];
  limit: string;
  children: ReactNode;
};

function Khata({ id, name, hi, promise, body, feeds, limit, children }: KhataProps) {
  return (
    <article className="khata" aria-labelledby={id}>
      <div className="khata-text">
        <h3 id={id} className="h3">
          {name}{" "}
          <span className="h3-hi" lang="hi">
            {hi}
          </span>
        </h3>
        <p className="khata-promise">{promise}</p>
        <p>{body}</p>
        <p className="khata-feeds">
          <span>Reads</span>
          {feeds.map((s) => (
            <span key={s} style={{ color: s === "voice" ? "var(--color-ink)" : SOURCES[s].ink }}>
              {s === "voice" ? "Closing note" : SOURCES[s].label}
            </span>
          ))}
        </p>
        <p className="khata-limit">
          <span className="hand">Limit:</span> {limit}
        </p>
      </div>
      <div className="khata-proof">{children}</div>
    </article>
  );
}

export function Khate() {
  const [regulars, stock, raksha] = DECISIONS;
  return (
    <section id="khate" className="section sheet-pad" aria-labelledby="khate-title">
      <header className="head">
        <h2 id="khate-title" className="h2">
          Four khate, one memory
          <span className="gloss" lang="hi">
            चार खाते
          </span>
        </h2>
        <p className="lead">Each khata shows the evidence behind its decision, and says what it can't do.</p>
      </header>

      <Khata
        id="k-regulars"
        name="Regulars"
        hi="ग्राहक"
        promise="Notices when a regular goes quiet."
        body="Galla joins a household's UPI name, WhatsApp number and khata page into one regular, learns how often they come, and tells you when the rhythm breaks. You confirm every name match once."
        feeds={["upi", "wa", "khata"]}
        limit="It can't know why someone stopped coming. You decide whether to remind, make an offer, or let it go."
      >
        <RegularsProof />
        <StampMark title={regulars.title} detail={regulars.detail} tilt={regulars.tilt} />
      </Khata>

      <Khata
        id="k-stock"
        name="Stock"
        hi="माल"
        promise="Knows what runs out before the salesman comes."
        body="Bills say what you buy and when each supplier visits. Closing notes say what ran out. Galla puts them together and tells you what to order more of, on the day the salesman comes."
        feeds={["bill", "wa", "voice"]}
        limit="Without item-level cash sales it learns from what you buy, not what you sell. Your khatam notes correct it."
      >
        <StockProof />
        <StampMark title={stock.title} detail={stock.detail} tilt={stock.tilt} />
      </Khata>

      <Khata
        id="k-raksha"
        name="Raksha"
        hi="रक्षा"
        promise="Flags a payment that looks wrong, the moment it lands."
        body="Each incoming UPI payment is checked against your shop's usual amounts, the payer's history and the hour. If it looks like the 'sent by mistake, give it back in cash' trick, Galla tells you at once, in words and by voice."
        feeds={["upi"]}
        limit="Galla can't unfreeze an account or give legal advice. It keeps the proof ready: the payment, the sale, the payer's history."
      >
        <RakshaProof />
        <StampMark title={raksha.title} detail={raksha.detail} tilt={raksha.tilt} />
      </Khata>

      <Khata
        id="k-orders"
        name="Orders and udhaar"
        hi="ऑर्डर और उधार"
        promise="Turns chats into packing lists, and keeps udhaar in view."
        body="Orders come in as texts or voice notes. Galla matches them to the catalogue and to what that household usually buys, then writes the packing list and the total. Udhaar from the khata is kept by age, with polite reminders drafted."
        feeds={["wa", "khata"]}
        limit="Reminders are drafted, never sent on their own."
      >
        <OrdersProof />
      </Khata>
    </section>
  );
}

const VISITS: { day: number; source: SourceId }[] = [
  { day: 0, source: "upi" },
  { day: 4, source: "wa" },
  { day: 8, source: "khata" },
  { day: 12, source: "upi" },
  { day: 16, source: "upi" },
  { day: 20, source: "wa" },
  { day: 24, source: "khata" },
  { day: 29, source: "upi" },
];

function RegularsProof() {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const { reduced } = useOpening();
  const show = seen || reduced;
  const x = (d: number) => 16 + d * (568 / 42);
  return (
    <figure className="proof">
      <svg
        ref={ref}
        viewBox="0 0 600 118"
        className="visit-rail"
        role="img"
        aria-label="Sharma ji's household came about every 4 days for four weeks, then not at all for the last 13 days."
      >
        <line x1="16" x2="584" y1="70" y2="70" stroke="var(--color-rule)" strokeWidth="1.5" />
        {Array.from({ length: 43 }, (_, d) => (
          <line key={d} x1={x(d)} x2={x(d)} y1="66" y2="74" stroke="var(--color-rule)" strokeWidth="1" />
        ))}
        {VISITS.map((v, i) => (
          <motion.path
            key={v.day}
            d={`M${x(v.day) - 1.5} 44C${x(v.day) + 1} 52 ${x(v.day)} 60 ${x(v.day) + 1} 70`}
            stroke={SOURCES[v.source].ink}
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
            initial={reduced ? false : { pathLength: 0 }}
            animate={show ? { pathLength: 1 } : undefined}
            transition={{ delay: i * 0.09, duration: 0.25 }}
          />
        ))}
        <motion.path
          d="M446 47C462 30 566 28 594 47C610 62 578 92 512 92C454 92 422 79 431 61C435 52 448 45 465 41"
          stroke="var(--color-ink)"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
          initial={reduced ? false : { pathLength: 0, opacity: 0 }}
          animate={show ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ delay: 0.95, duration: 0.7, ease: [0.65, 0, 0.35, 1], opacity: { delay: 0.95, duration: 0.01 } }}
        />
        <text x="512" y="22" textAnchor="middle" className="svg-hand">
          13 days, nothing
        </text>
        <text x="16" y="104" className="svg-label">
          6 weeks ago
        </text>
        <text x="584" y="104" textAnchor="end" className="svg-label">
          today
        </text>
      </svg>
      <div className="join">
        <ul className="join-names">
          <li style={{ color: SOURCES.upi.ink }}>
            <span className="src">UPI</span> S K SHARMA
          </li>
          <li style={{ color: SOURCES.wa.ink }}>
            <span className="src">WhatsApp</span> Neha B-3
          </li>
          <li style={{ color: SOURCES.khata.ink }}>
            <span className="src">Khata</span> <span className="hand">Sharma ji, B-3</span>
          </li>
        </ul>
        <InkDraw shape="brace" className="join-brace" width={2} />
        <p className="join-result">
          <span className="hand">One household</span>
          <b>Sharma ji, B-3</b>
          <span>About ₹3,200 a month. Last 30 days: ₹900.</span>
        </p>
      </div>
    </figure>
  );
}

function StockProof() {
  return (
    <figure className="proof">
      <table className="ledger compact">
        <caption className="proof-cap">Maggi 70g, from HUL bills and closing notes</caption>
        <thead>
          <tr>
            <th scope="col">HUL visit</th>
            <th scope="col">Bought</th>
            <th scope="col">Lasted</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>3 visits ago</td>
            <td className="hand">2 cartons</td>
            <td className="hand">7 days</td>
          </tr>
          <tr>
            <td>2 visits ago</td>
            <td className="hand">2 cartons</td>
            <td className="hand">6 days</td>
          </tr>
          <tr>
            <td>Last visit</td>
            <td className="hand">2 cartons</td>
            <td className="hand">
              <Circled>5 days</Circled> <span className="aside">out on Tuesday</span>
            </td>
          </tr>
          <tr>
            <td>This Thursday</td>
            <td className="hand">
              <Struck className="short">2</Struck> 3 cartons
            </td>
            <td className="aside">Galla's suggestion</td>
          </tr>
        </tbody>
      </table>
      <p className="proof-note hand">WhatsApp orders for Maggi are up this month.</p>
    </figure>
  );
}

function RakshaProof() {
  return (
    <figure className="proof raksha">
      <div className="notif" role="img" aria-label="Sample payment notification: 4,800 rupees received from a new number at 7:32 PM">
        <span className="notif-app" aria-hidden="true">
          UPI app · 7:32 PM
        </span>
        <span className="notif-title" aria-hidden="true">
          <Circled delay={0.2}>₹4,800</Circled> received
        </span>
        <span className="notif-body" aria-hidden="true">
          from <Circled delay={0.6}>+91 98••• ••412</Circled>
        </span>
      </div>
      <ul className="notes hand">
        <li>
          <InkDraw shape="arrow" className="note-arrow" width={2} /> 30 times this shop's usual UPI payment (₹160)
        </li>
        <li>
          <InkDraw shape="arrow" className="note-arrow" width={2} delay={0.3} /> this number has never paid before
        </li>
        <li>
          <InkDraw shape="arrow" className="note-arrow" width={2} delay={0.6} /> rush hour, when nobody checks
        </li>
      </ul>
    </figure>
  );
}

function OrdersProof() {
  return (
    <figure className="proof orders">
      <div className="order-in">
        <span className="order-from">Mehta ji · WhatsApp · 17:40</span>
        <span className="order-text">Bhaiya 2 Maggi, 1 kilo aata aur vo wala sabun bhej do</span>
      </div>
      <ArrowRight className="order-arrow" size={22} strokeWidth={1.8} aria-hidden="true" />
      <table className="ledger compact packing">
        <caption className="proof-cap">Packing list</caption>
        <tbody>
          <tr>
            <td className="hand">2 × Maggi 70g</td>
            <td className="hand num">30</td>
          </tr>
          <tr>
            <td className="hand">1 × Aashirvaad atta 1 kg</td>
            <td className="hand num">62</td>
          </tr>
          <tr>
            <td className="hand">
              1 × Lifebuoy 125g <span className="aside">his last 3 orders</span>
            </td>
            <td className="hand num">45</td>
          </tr>
          <tr className="total">
            <td className="hand">Total</td>
            <td className="hand num">₹137</td>
          </tr>
        </tbody>
      </table>
      <p className="udhaar">
        <span className="hand">Udhaar:</span> Gupta ji ₹340, 9 days · Khan sahab ₹520, 32 days. Reminders drafted;
        they go only when you tap.
      </p>
    </figure>
  );
}
