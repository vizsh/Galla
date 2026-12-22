import type { ReactNode } from "react";

/** A section's page head: the title and its Hindi gloss on the left, the lead on the right. */
export function Head({ id, title, hi, children }: { id: string; title: ReactNode; hi: string; children?: ReactNode }) {
  return (
    <header className="head">
      <h2 id={id} className="h2">
        {title}
        <span className="gloss" lang="hi">
          {hi}
        </span>
      </h2>
      {children && <div className="head-lead">{children}</div>}
    </header>
  );
}
