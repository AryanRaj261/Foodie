import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "fh-input-3d flex h-11 w-full rounded-xl px-3.5 py-2 text-sm text-charcoal placeholder:text-[#78716C] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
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
        "fh-input-3d flex min-h-22 w-full rounded-xl px-3.5 py-2.5 text-sm text-charcoal placeholder:text-[#78716C] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-xs font-semibold uppercase tracking-wide text-charcoal-muted", className)} {...props} />;
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "orange" | "veg" | "nonveg" | "outline" | "dark";
}) {
  const styles = {
    default: "bg-cream-warm/90 text-charcoal border-white/80",
    orange: "bg-linear-to-b from-orange-50 to-orange-100/95 text-[#C2410C] border-orange-200/90",
    veg: "bg-linear-to-b from-emerald-50 to-emerald-100/90 text-veg border-emerald-200/90",
    nonveg: "bg-linear-to-b from-red-50 to-red-100/90 text-nonveg border-red-200/90",
    outline: "bg-white/60 backdrop-blur-sm text-charcoal-muted border-border-warm",
    dark: "bg-linear-to-b from-[#292524] to-charcoal text-cream border-white/15",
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
        "fh-shimmer rounded-2xl border border-border-warm/70",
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
          "inline-flex h-4 w-4 items-center justify-center rounded-sm border-[1.5px] bg-white/80 shadow-xs",
          isVeg ? "border-veg" : "border-nonveg",
        )}
        aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      >
        <span className={cn("h-2 w-2 rounded-full", isVeg ? "bg-veg" : "bg-nonveg")} />
      </span>
      {showLabel && (
        <span className={isVeg ? "text-veg" : "text-nonveg"}>{isVeg ? "Pure Veg" : "Non-Veg"}</span>
      )}
    </span>
  );
}
