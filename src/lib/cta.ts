const digits = (import.meta.env.VITE_GALLA_WHATSAPP ?? "").replace(/\D/g, "");

/** True once the team's WhatsApp number is set at build time. */
export const WHATSAPP_READY = digits.length >= 10;

const PREFILL = "Namaste! Meri dukaan ke liye Galla ke baare mein jaanna hai. Dukaan ka naam aur area:";

export const whatsappHref = `https://wa.me/${digits}?text=${encodeURIComponent(PREFILL)}`;

/** The working app, with optional settings: ask a question, open a sample shop, or start a new one. */
export function appUrl(opts: { ask?: string; shop?: string; embed?: boolean; start?: boolean } = {}) {
  const q = new URLSearchParams();
  if (opts.ask) q.set("ask", opts.ask);
  if (opts.shop) q.set("shop", opts.shop);
  if (opts.embed) q.set("embed", "1");
  if (opts.start) q.set("start", "1");
  const s = q.toString();
  return `${import.meta.env.BASE_URL}app/${s ? `?${s}` : ""}`;
}
