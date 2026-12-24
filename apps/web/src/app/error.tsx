"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="route-state" role="alert">
      <p className="eyebrow">A small kitchen hiccup</p>
      <h1>We couldn’t serve that page.</h1>
      <p>Something unexpected happened while loading this view. Try again or head back home.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        <button type="button" className="ink-button" onClick={reset}>
          Try again <span>→</span>
        </button>
        <Link className="outline-button" href="/" style={{ textDecoration: "none" }}>
          Return home
        </Link>
      </div>
    </main>
  );
}
