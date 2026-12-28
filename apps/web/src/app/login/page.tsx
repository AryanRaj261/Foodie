"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/primitives";

const DEV_ACCOUNTS = [
  { label: "Customer", email: "customer@foodiehub.dev", redirect: "/dashboard" },
  { label: "Restaurant Owner", email: "owner@foodiehub.dev", redirect: "/restaurant-dashboard" },
  { label: "Delivery Partner", email: "rider@foodiehub.dev", redirect: "/delivery" },
  { label: "Admin", email: "admin@foodiehub.dev", redirect: "/admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, notify } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const redirectByRole = (role: string) => {
    if (role === "ADMIN") router.push("/admin");
    else if (role === "RESTAURANT_OWNER") router.push("/restaurant-dashboard");
    else if (role === "DELIVERY_PARTNER") router.push("/delivery");
    else router.push("/dashboard");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const user = await login(email.trim(), password);
      redirectByRole(user.role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        <CardHeader>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Welcome Back</p>
          <CardTitle className="text-3xl">Sign in to FoodieHub</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link href="/forgot-password" className="text-xs font-semibold text-orange-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
              />
            </div>
            {error && <p role="alert" className="text-xs font-semibold text-red-600">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="rounded-xl border border-border-warm bg-cream p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">
              Development Seed Accounts (Password@123)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEV_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("Password@123");
                  }}
                  className="rounded-lg border border-border-warm bg-cream-soft px-2.5 py-1.5 text-left text-xs font-semibold text-charcoal hover:border-orange-primary"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-charcoal-muted">
            New to FoodieHub?{" "}
            <Link href="/register" className="font-bold text-orange-primary hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
