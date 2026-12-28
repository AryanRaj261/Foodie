import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "fh-input-3d flex h-11 w-full rounded-xl px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#78716C] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "fh-input-3d flex min-h-[88px] w-full rounded-xl px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-xs font-semibold uppercase tracking-wide text-[#57534E]", className)} {...props} />;
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "orange" | "veg" | "nonveg" | "outline" | "dark";
}) {
  const styles = {
    default: "bg-[#F3EADC]/90 text-[#1C1917] border-white/80",
    orange: "bg-gradient-to-b from-orange-50 to-orange-100/95 text-[#C2410C] border-orange-200/90",
    veg: "bg-gradient-to-b from-emerald-50 to-emerald-100/90 text-[#15803D] border-emerald-200/90",
    nonveg: "bg-gradient-to-b from-red-50 to-red-100/90 text-[#B91C1C] border-red-200/90",
    outline: "bg-white/60 backdrop-blur-sm text-[#57534E] border-[#E7DECB]",
    dark: "bg-gradient-to-b from-[#292524] to-[#1C1917] text-[#FAF6EE] border-white/15",
  };
  return (
    <span
      className={cn(
        "fh-pill-3d inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "fh-shimmer rounded-2xl border border-[#E7DECB]/70",
        className,
      )}
      {...props}
    />
  );
}

export function VegIndicator({ isVeg, showLabel = false }: { isVeg: boolean; showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
      <span
        className={cn(
          "inline-flex h-4 w-4 items-center justify-center rounded-[4px] border-[1.5px] bg-white/80 shadow-xs",
          isVeg ? "border-[#15803D]" : "border-[#B91C1C]",
        )}
        aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      >
        <span className={cn("h-2 w-2 rounded-full", isVeg ? "bg-[#15803D]" : "bg-[#B91C1C]")} />
      </span>
      {showLabel && (
        <span className={isVeg ? "text-[#15803D]" : "text-[#B91C1C]"}>{isVeg ? "Pure Veg" : "Non-Veg"}</span>
      )}
    </span>
  );
}
