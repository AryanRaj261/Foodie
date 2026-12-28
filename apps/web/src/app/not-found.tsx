import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">404</p>
      <h1 className="mt-2 font-display text-4xl font-bold text-[#1C1917]">Page not found</h1>
      <p className="mt-2 text-sm text-[#57534E]">The dish or route you looked for isn&apos;t on our menu.</p>
      <Button asChild className="mt-6">
        <Link href="/">Back to FoodieHub</Link>
      </Button>
    </div>
  );
}
