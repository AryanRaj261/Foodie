import { useId } from "react";

type FoodieLogoProps = {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  tone?: "auto" | "light";
  className?: string;
};

const ICON_PX: Record<NonNullable<FoodieLogoProps["size"]>, number> = {
  sm: 28,
  md: 34,
  lg: 40,
};

export function FoodieMark({ size = 34 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `fbg-${uid}`;
  const domeId = `fdome-${uid}`;
  const leafId = `fleaf-${uid}`;
  const rimId = `frim-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className="foodie-logo-mark"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#143a29" />
          <stop offset="55%" stopColor="#0b2017" />
          <stop offset="100%" stopColor="#07130e" />
        </linearGradient>
        <linearGradient id={domeId} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#f8c553" />
          <stop offset="48%" stopColor="#ff7235" />
          <stop offset="100%" stopColor="#d9571e" />
        </linearGradient>
        <linearGradient id={leafId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#44d18e" />
          <stop offset="100%" stopColor="#1f6a47" />
        </linearGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8c553" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#d9571e" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="30" fill={`url(#${bgId})`} />
      <rect x="6" y="6" width="116" height="116" rx="28" stroke={`url(#${rimId})`} strokeWidth="2.5" />
      <ellipse cx="64" cy="70" rx="38" ry="26" fill="#ff7235" opacity="0.2" />
      <path d="M52 38 C49 32, 55 27, 52 21" stroke="#f8c553" strokeWidth="4" strokeLinecap="round" opacity="0.88" />
      <path d="M76 38 C73 32, 79 27, 76 21" stroke="#f8c553" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <circle cx="64" cy="40" r="6.5" fill="#f8c553" />
      <path d="M27 80 C27 56, 44 45, 64 45 C84 45, 101 56, 101 80 Z" fill={`url(#${domeId})`} />
      <path d="M40 68 C43 56, 51 51, 60 50" stroke="#fff6df" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
      <path d="M84 45 C92 33, 103 32, 106 33 C105 42, 97 49, 86 48 Z" fill={`url(#${leafId})`} />
      <rect x="19" y="84" width="90" height="11" rx="5.5" fill="#faf5ea" />
      <rect x="33" y="99" width="62" height="5" rx="2.5" fill="#f8c553" opacity="0.72" />
    </svg>
  );
}

export function FoodieLogo({
  size = "md",
  showWordmark = true,
  tone = "auto",
  className = "",
}: FoodieLogoProps) {
  return (
    <span className={`foodie-logo foodie-logo--${size} foodie-logo--${tone} ${className}`.trim()}>
      <FoodieMark size={ICON_PX[size]} />
      {showWordmark && (
        <span className="foodie-logo-wordmark">
          foodie<i aria-hidden="true">.</i>
        </span>
      )}
    </span>
  );
}
