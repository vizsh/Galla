import { useEffect, useState } from "react";
import { NAV } from "@/content/copy";
import { appUrl } from "@/lib/cta";

/** `ready`: the sections below the first screen have arrived, so they can be watched. */
export function Nav({ ready }: { ready: boolean }) {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const els = ["top", ...NAV.map((n) => n.href.slice(1))]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ready]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="nav" data-solid={solid || open || undefined}>
      <div className="nav-in">
        <a className="mark" href="#top">
          <b>Galla</b>
          <span lang="hi">गल्ला</span>
          <span className="sr-only">, back to top</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} aria-current={current === n.href.slice(1) ? "location" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
        <a className="btn btn-red btn-small" href={appUrl()}>
          Open the app
        </a>
        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav id="menu" className="menu-panel" aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)}>
              {n.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
