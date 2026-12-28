import Link from "next/link";

export function FoodieHubLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group focus-visible:outline-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-orange-bright to-[#C2410C] shadow-sm transition-transform duration-200 group-hover:scale-105">
        <svg width="22" height="22" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <circle cx="64" cy="38" r="7" fill="#FFFDF9" />
          <path d="M26 82 C26 55, 43 44, 64 44 C85 44, 102 55, 102 82 Z" fill="#FFFDF9" />
          <path d="M84 44 C92 31, 103 30, 107 32 C106 41, 97 49, 86 48 Z" fill="#15803D" />
          <rect x="18" y="86" width="92" height="10" rx="5" fill="#1C1917" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-2xl font-bold tracking-tight text-charcoal">
          Foodie<span className="text-orange-primary">Hub</span>
        </span>
      )}
    </Link>
  );
}
