import type { ReactNode } from "react";

/** A section's title and its opening lines. */
export function Head({ id, title, children }: { id: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="head">
      <h2 id={id} className="h2">
        {title}
      </h2>
      {children && <p className="lead">{children}</p>}
    </header>
  );
}
