import { ArrowRight } from "lucide-react";
import { useKhata, type KhataId } from "../state";
import { feedInk, feedLabel, type Feed } from "../tools/kit";

const LEAKS: { slip: string; where: Feed[]; khata: KhataId; name: string }[] = [
  {
    slip: "A regular stops coming, and nobody notices for weeks.",
    where: ["upi", "wa"],
    khata: "regulars",
    name: "Regulars",
  },
  {
    slip: "A fast seller runs out two days before the salesman comes.",
    where: ["bill", "voice"],
    khata: "stock",
    name: "Stock",
  },
  {
    slip: "A stranger's payment turns out to be a trap.",
    where: ["upi"],
    khata: "raksha",
    name: "Raksha",
  },
  {
    slip: "Udhaar grows old on loose pages.",
    where: ["khata"],
    khata: "orders",
    name: "Orders and udhaar",
  },
];

export function Why() {
  const { open } = useKhata();
  return (
    <section id="why" className="section section-tight sheet-pad" aria-labelledby="why-title">
      <div className="why">
        <div className="why-copy">
          <h2 id="why-title" className="h2 h2-sm">
            The delivery apps remember every household. Your shop remembers in your head.
          </h2>
          <p className="lead">
            A kirana runs on knowing its people: who comes every four days, what runs out before the salesman visits, whose
            udhaar is getting old. Quick commerce made that a machine's job. In a busy shop it is still one person's memory.
          </p>
          <p className="cite-note">About 2 lakh kiranas closed in FY25, by the distributors' federation's count (AICPDF).</p>
        </div>
        <table className="ledger leaks">
          <caption className="leaks-cap">What slips, where it was already written, and the khata that catches it</caption>
          <thead>
            <tr>
              <th scope="col">What slips</th>
              <th scope="col">Already on record</th>
              <th scope="col">
                <span className="sr-only">Open the khata</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {LEAKS.map((leak) => (
              <tr key={leak.slip}>
                <td className="hand leak-slip">{leak.slip}</td>
                <td className="leak-where">
                  {leak.where.map((w) => (
                    <span key={w} className="src" style={{ color: feedInk(w) }}>
                      {feedLabel(w)}
                    </span>
                  ))}
                </td>
                <td className="leak-go">
                  <button type="button" className="feed-link" onClick={() => open(leak.khata, true)}>
                    {leak.name}
                    <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
