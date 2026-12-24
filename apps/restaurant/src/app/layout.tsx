import type { Metadata } from "next";
import "./globals.css";
import "./passion.css";
export const metadata: Metadata = { title: "Foodie | Restaurant Studio", description: "Restaurant operations dashboard" };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
