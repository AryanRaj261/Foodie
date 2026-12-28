import Link from "next/link";
import { FoodieHubLogo } from "./FoodieHubLogo";

export function Footer() {
  return (
    <footer className="relative mt-20 overflow-hidden border-t border-emerald-400/15 bg-linear-to-b from-[#143028] via-[#10261F] to-[#0B1B16] pb-20 text-cream shadow-[0_-20px_60px_-24px_rgba(11,27,22,0.55)] md:pb-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-[#F59E0B]/70 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <FoodieHubLogo compact />
              <span className="font-display text-2xl font-bold text-cream">
                Foodie<span className="text-orange-bright">Hub</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#A8A29E]">
              Curated neighborhood kitchens, wood-fired classics, and artisanal desserts delivered warm with live order tracking and transparent GST invoicing.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-orange-bright">Discover</h4>
            <ul className="space-y-2 text-sm text-[#D6D3D1]">
              <li><Link href="/restaurants" className="hover:text-white">All Restaurants</Link></li>
              <li><Link href="/restaurants?vegOnly=true" className="hover:text-white">Pure Vegetarian</Link></li>
              <li><Link href="/restaurants?sort=rating" className="hover:text-white">Top Rated</Link></li>
              <li><Link href="/cart" className="hover:text-white">Shopping Cart</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-orange-bright">Partner Portals</h4>
            <ul className="space-y-2 text-sm text-[#D6D3D1]">
              <li><Link href="/partner-onboarding" className="hover:text-white">Restaurant Onboarding</Link></li>
              <li><Link href="/restaurant-dashboard" className="hover:text-white">Restaurant Management</Link></li>
              <li><Link href="/delivery" className="hover:text-white">Delivery Partner Hub</Link></li>
              <li><Link href="/admin" className="hover:text-white">Admin Console</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-orange-bright">Legal &amp; Support</h4>
            <ul className="space-y-2 text-sm text-[#D6D3D1]">
              <li><Link href="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-white">Privacy &amp; Data Retention</Link></li>
              <li><Link href="/legal/refund-policy" className="hover:text-white">Cancellation &amp; Refund Policy</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Support Tickets &amp; Orders</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#A8A29E] sm:flex-row">
          <p>© {new Date().getFullYear()} FoodieHub Technologies Pvt. Ltd. Built with Next.js, Express, MongoDB &amp; Socket.IO.</p>
          <p>HttpOnly JWT Rotation · Server-Verified GST &amp; Pricing · Razorpay &amp; Stripe Verified Webhooks</p>
        </div>
      </div>
    </footer>
  );
}
