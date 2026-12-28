import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Customer Protection</p>
        <h1 className="font-display text-4xl font-bold text-charcoal">Cancellation, Refund &amp; Fee Policy</h1>
        <p className="mt-1 text-sm text-charcoal-muted">Transparent delivery fees, GST charges, and refund timelines</p>
      </div>

      <Card className="p-6 space-y-4 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">1. Free 5-Minute Cancellation Window</h2>
          <p className="mt-1">
            Customers may cancel orders directly from the live tracking screen within 5 minutes of placement provided the
            kitchen has not started preparing the food (`FOOD_PREPARING`). Reserved dish stock is restored immediately.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">2. Automatic Refunds &amp; Compensation</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>If a paid online order is cancelled within the window or rejected by a kitchen, a 100% refund is queued automatically (`REFUND_PENDING` → `REFUNDED`).</li>
            <li>If a payment gateway captures funds after an order could not be confirmed, our reliability guard automatically initiates refund compensation and opens a priority support ticket.</li>
            <li>Missing, spilled, or incorrect items can be reported in <Link href="/dashboard" className="font-semibold text-orange-primary underline">Dashboard → Support</Link> for partial or full admin refund review.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">3. Delivery Charges &amp; GST Transparency</h2>
          <p className="mt-1">
            Standard delivery charges (₹29–₹39 per kitchen) are automatically waived on orders ₹499+ or for active FoodieHub
            Plus members. Restaurant food services attract 5% GST (2.5% CGST + 2.5% SGST under SAC 996331), itemized on
            every downloadable GST Tax Invoice.
          </p>
        </section>
      </Card>
    </div>
  );
}
