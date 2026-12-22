const digits = (import.meta.env.VITE_GALLA_WHATSAPP ?? "").replace(/\D/g, "");

/** True once the team's WhatsApp number is set at build time. */
export const WHATSAPP_READY = digits.length >= 10;

const PREFILL = "Namaste! Meri dukaan ke liye Galla ke baare mein jaanna hai. Dukaan ka naam aur area:";

/** Props for every Start on WhatsApp link: wa.me when configured, the #start section otherwise. */
export const startLink = WHATSAPP_READY
  ? { href: `https://wa.me/${digits}?text=${encodeURIComponent(PREFILL)}`, target: "_blank", rel: "noopener noreferrer" }
  : { href: "#start" };
