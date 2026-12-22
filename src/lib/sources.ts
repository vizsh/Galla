export type SourceId = "upi" | "bill" | "wa" | "khata";

export const SOURCES: Record<SourceId, { label: string; ink: string }> = {
  upi: { label: "UPI", ink: "var(--color-upi)" },
  bill: { label: "Bill", ink: "var(--color-bill)" },
  wa: { label: "WhatsApp", ink: "var(--color-wa)" },
  khata: { label: "Khata", ink: "var(--color-khata)" },
};

export const SOURCE_ORDER: SourceId[] = ["upi", "bill", "wa", "khata"];

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
