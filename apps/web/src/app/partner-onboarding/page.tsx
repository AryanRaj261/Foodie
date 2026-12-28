import Link from "next/link";
import { CheckCircle2, FileCheck, ShieldCheck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function PartnerOnboardingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">Partner With FoodieHub</p>
          <h1 className="font-display text-4xl font-bold text-[#1C1917]">Restaurant Onboarding Requirements</h1>
          <p className="mt-1 text-sm text-[#57534E]">Compliance, food-safety, GST, and operational checklist for new kitchens</p>
        </div>
        <Button asChild size="lg">
          <Link href="/register">Register Restaurant Account →</Link>
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            icon: FileCheck,
            title: "1. Food Safety & Licensing",
            items: [
              "Valid FSSAI License / Registration number",
              "Clean commercial kitchen address & verified phone",
              "Accurate Veg / Non-Veg dietary labeling on every dish",
            ],
          },
          {
            icon: ShieldCheck,
            title: "2. Tax & Financial Readiness",
            items: [
              "Valid 15-digit Indian GSTIN (or applicable composition declaration)",
              "Bank settlement details for weekly payouts",
              "Transparent GST invoicing (SAC 996331 · 2.5% CGST + 2.5% SGST)",
            ],
          },
          {
            icon: Store,
            title: "3. Operational Standards",
            items: [
              "Configured opening hours, holiday calendar & delivery radius",
              "Accurate dish stock inventory & realistic prep times",
              "Real-time order acceptance via Restaurant Studio dashboard",
            ],
          },
        ].map((col) => (
          <Card key={col.title} className="p-6 space-y-3">
            <col.icon className="h-6 w-6 text-[#EA580C]" />
            <h2 className="font-display text-xl font-bold text-[#1C1917]">{col.title}</h2>
            <ul className="space-y-2 text-sm text-[#57534E]">
              {col.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="p-6 text-sm text-[#57534E]">
        <p className="font-bold text-[#1C1917]">Approval Workflow</p>
        <p className="mt-1">
          Every newly registered restaurant enters our <strong>PENDING</strong> verification queue and is reviewed by a
          FoodieHub Administrator in the Admin Console before appearing in public search results. All onboarding
          approvals and menu updates are recorded in our immutable audit log.
        </p>
      </Card>
    </div>
  );
}
