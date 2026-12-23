import { useId, type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/sources";
import "@/styles/seg.css";

/** Choices that behave as radio buttons, drawn as one switch. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  hideLabel,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className={cn("seg", className)}>
      <legend className={cn("ctl-label", hideLabel && "sr-only")}>{label}</legend>
      <div className="seg-row">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label key={o.value} className="seg-opt" data-on={on || undefined}>
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span className="seg-text">{o.label}</span>
              {on && (
                <motion.span
                  layoutId={`${name}-ink`}
                  className="seg-ink"
                  transition={{ type: "spring", stiffness: 520, damping: 40 }}
                />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
