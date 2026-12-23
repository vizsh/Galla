import { appUrl } from "@/lib/cta";

/** The khata, closed. */
export function Foot() {
  return (
    <footer className="foot">
      <div className="foot-cover">
        <p className="foot-word" lang="hi" aria-hidden="true">
          गल्ला
        </p>
        <p className="foot-say">Dukaan ki yaaddasht. The shop's memory, kept for it.</p>
        <a className="btn foot-btn" href={appUrl()}>
          Open the app
        </a>
        <p className="foot-small">
          <span>© 2026 the Galla team</span>
          <a href="#top">Back to top</a>
        </p>
      </div>
    </footer>
  );
}
