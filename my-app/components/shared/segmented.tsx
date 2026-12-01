"use client";

import { cn } from "@/lib/utils";

/** Bordered tab strip: "7 Days | 1 Month | …". */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  size = "default",
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  size?: "default" | "sm";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md font-medium text-foreground/80 outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
            size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-sm",
            value === o.value && "bg-accent text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
