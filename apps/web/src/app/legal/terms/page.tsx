import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Legal &amp; Compliance</p>
        <h1 className="font-display text-4xl font-bold text-charcoal">Terms &amp; Conditions</h1>
        <p className="mt-1 text-sm text-charcoal-muted">Effective December 2026 · FoodieHub Technologies Pvt. Ltd.</p>
      </div>

      <Card className="p-6 space-y-4 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">1. Platform Role &amp; Marketplace Scope</h2>
          <p className="mt-1">
            FoodieHub operates an online food ordering and delivery marketplace connecting customers with independent
            FSSAI-compliant partner restaurants and independent delivery partners. Food preparation quality, allergen
            disclosures, and packaging remain the responsibility of the partner kitchen.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">2. Transparent Pricing, Fees &amp; GST</h2>
          <p className="mt-1">
            All dish prices, add-on prices, coupon discounts, loyalty redemptions, delivery fees (free on orders ₹499+
            or with active FoodieHub Plus), platform fee (₹10), and 5% GST (2.5% CGST + 2.5% SGST under SAC 996331) are
            calculated authoritatively on the server and locked as an immutable pricing snapshot upon confirmation.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">3. Payments &amp; Verification</h2>
          <p className="mt-1">
            Online transactions via Razorpay or Stripe are confirmed only after cryptographic server-side signature or
            webhook verification. Unpaid online orders automatically time out after 15 minutes and release reserved stock.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">4. Account Security &amp; Acceptable Use</h2>
          <p className="mt-1">
            Automated scraping, coupon abuse, payment fraud, or unauthorized API access is prohibited and subject to
            automated rate limiting, audit logging, and immediate account suspension.
          </p>
        </section>
        <p className="pt-2 text-xs">
          See also: <Link href="/legal/privacy" className="font-semibold text-orange-primary underline">Privacy Policy</Link> ·{" "}
          <Link href="/legal/refund-policy" className="font-semibold text-orange-primary underline">Cancellation &amp; Refund Policy</Link>
        </p>
      </Card>
    </div>
  );
}
