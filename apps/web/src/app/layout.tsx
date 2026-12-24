import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./passion-fruit.css";
import "./responsive.css";
import "./pro-effects.css";
import "./home-redesign.css";
import "./assistant.css";
import "./subpages.css";
import "./menu-explorer.css";
import "./zomato-landing.css";
import "./theme-tokens.css";
import "./midnight-citrus.css";
import { ThemeTransition } from "../components/ThemeTransition";
import { SmoothScroll } from "../components/animations/SmoothScroll";
import { ThemeProvider } from "../providers/theme-provider";

export const metadata: Metadata = {
  title: "Foodie — Midnight Citrus Culinary Marketplace",
  description: "Immersive restaurant discovery, dynamic food atmospheres, live Bhubaneswar tracking, and AI dining concierge.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf5ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0b2017" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <ThemeTransition />
          <SmoothScroll>{children}</SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
