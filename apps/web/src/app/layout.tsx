import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { ReactScan } from "@/components/providers/ReactScan";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartSheetLoader } from "@/components/cart/CartSheetLoader";
import { CursorGlowAura, FloatingAmbientBackdrop, PageStage3D } from "@/components/motion/Motion3D";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: "FoodieHub — Curated Food Ordering & Live Delivery",
  description:
    "Order from top-rated neighborhood restaurants with multi-restaurant carts, scheduled delivery, loyalty rewards, GST invoices, and live Socket.IO tracking.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('fh-theme');var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${plusJakarta.variable} ${fraunces.variable}`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-cream text-charcoal">
        {process.env.NODE_ENV === "development" && <ReactScan />}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-orange-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <AppProvider>
          <FloatingAmbientBackdrop />
          <CursorGlowAura />
          <Navbar />
          <main id="main-content" tabIndex={-1} className="relative flex-1 focus:outline-none">
            <PageStage3D>{children}</PageStage3D>
          </main>
          <Footer />
          <MobileBottomNav />
          <CartSheetLoader />
        </AppProvider>
      </body>
    </html>
  );
}
