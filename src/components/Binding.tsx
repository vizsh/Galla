import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV } from "@/content/copy";
import { startLink } from "@/lib/cta";

/** The red cloth binding: mark, five links, and the gold Start on WhatsApp plate. */
export function Binding() {
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = ["top", ...NAV.map((n) => n.href.slice(1))];
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="binding on-cloth" data-compact={compact || undefined}>
      <a className="mark" href="#top">
        <b>Galla</b>
        <span lang="hi">गल्ला</span>
        <span className="sr-only">, back to top</span>
      </a>
      <nav className="bind-nav" aria-label="Sections">
        {NAV.map((n) => (
          <a key={n.href} href={n.href} aria-current={current === n.href.slice(1) ? "location" : undefined}>
            {n.label}
          </a>
        ))}
      </nav>
      <a className="plate" {...startLink}>
        Start on WhatsApp
      </a>
      <button
        type="button"
        className="menu-btn"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        <span className="sr-only">Sections</span>
      </button>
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
