"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center" role="alert">
      <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">Kitchen Hiccup</p>
      <h1 className="mt-2 font-display text-4xl font-bold text-[#1C1917]">Something went wrong</h1>
      <p className="mt-2 text-sm text-[#57534E]">Please retry or head back to the homepage.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button type="button" onClick={reset}>Try Again</Button>
        <Button asChild variant="outline"><Link href="/">Go Home</Link></Button>
      </div>
    </div>
  );
}
