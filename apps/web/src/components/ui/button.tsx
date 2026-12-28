import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "fh-btn-3d inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer hover:-translate-y-0.5 active:translate-y-[1.5px] active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-[#F97316] to-[#EA580C] text-white border border-orange-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_0_#B43C09,0_12px_24px_-8px_rgba(234,88,12,0.72)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_4px_0_#B43C09,0_16px_32px_-8px_rgba(234,88,12,0.85)] active:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_1px_0_#B43C09]",
        dark:
          "bg-gradient-to-b from-[#292524] to-[#1C1917] text-[#FAF6EE] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_3px_0_#0C0A09,0_12px_24px_-10px_rgba(12,10,9,0.65)] hover:brightness-110",
        outline:
          "border border-white/80 bg-[#FFFDF9]/82 backdrop-blur-md text-[#1C1917] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2.5px_0_rgba(214,198,173,0.7),0_8px_20px_-10px_rgba(28,25,23,0.14)] hover:border-[#EA580C]/70 hover:text-[#EA580C] hover:shadow-[0_3px_0_rgba(234,88,12,0.25),0_12px_26px_-10px_rgba(234,88,12,0.3)]",
        secondary:
          "bg-gradient-to-b from-[#F7F0E4] to-[#EDE2CF] text-[#1C1917] border border-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2.5px_0_rgba(209,192,165,0.7)] hover:brightness-[0.98]",
        ghost: "text-[#1C1917] hover:bg-[#F3EADC]/80",
        destructive:
          "bg-gradient-to-b from-red-500 to-red-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_0_#991B1B,0_10px_22px_-8px_rgba(220,38,38,0.65)] hover:brightness-105",
        veg:
          "bg-gradient-to-b from-[#16A34A] to-[#15803D] text-white border border-emerald-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_3px_0_#14532D,0_12px_24px_-8px_rgba(21,128,61,0.65)] hover:brightness-105",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-2xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";
