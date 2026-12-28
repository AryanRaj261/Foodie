import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Data Governance (DPDP / GDPR)</p>
        <h1 className="font-display text-4xl font-bold text-charcoal">Privacy &amp; Data Retention Policy</h1>
        <p className="mt-1 text-sm text-charcoal-muted">Effective December 2026 · FoodieHub Technologies Pvt. Ltd.</p>
      </div>

      <Card className="p-6 space-y-4 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">1. Information We Collect</h2>
          <p className="mt-1">
            We collect only the personal details required to fulfill deliveries and issue GST tax invoices: name, email,
            phone number, delivery addresses, order history, and optional loyalty/referral preferences. Payment card and
            UPI details are handled exclusively by PCI-DSS compliant gateways (Razorpay / Stripe) and never stored by FoodieHub.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">2. Location &amp; Address Privacy</h2>
          <p className="mt-1">
            Customer delivery addresses are shared solely with the assigned restaurant and active delivery partner for
            order fulfillment. Delivery partner GPS updates require explicit opt-in consent and are streamed only to the
            authenticated order room while the order is active.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">3. Data Retention Schedule</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Authentication refresh sessions: auto-expire after 7 days via MongoDB TTL index.</li>
            <li>Administrative &amp; kitchen audit logs: retained for 365 days, then automatically purged.</li>
            <li>GST Tax Invoices &amp; order financial ledgers: retained for 8 years to satisfy Indian statutory GST rules.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal">4. Your Data Rights</h2>
          <p className="mt-1">
            Signed-in users can download a complete portable JSON export of their data from{" "}
            <Link href="/dashboard" className="font-semibold text-orange-primary underline">Customer Dashboard → Profile</Link>,
            manage notification opt-ins, or request account anonymization via `DELETE /api/v1/auth/account`.
          </p>
        </section>
      </Card>
    </div>
  );
}
