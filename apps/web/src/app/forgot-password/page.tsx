"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/primitives";

export default function ForgotPasswordPage() {
  const { notify } = useApp();
  const [email, setEmail] = useState("");
  const [devResetToken, setDevResetToken] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await apiFetch<{ message: string; devResetToken?: string }>("/auth/forgot-password", {
        method: "POST",
        json: { email },
      });
      setSent(true);
      if (data.devResetToken) setDevResetToken(data.devResetToken);
      notify(data.message, "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Request failed", "error");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        <CardHeader>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Account Recovery</p>
          <CardTitle className="text-3xl">Forgot Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sent ? (
            <div className="space-y-3 rounded-xl border border-border-warm bg-cream p-4 text-sm">
              <p className="font-semibold text-charcoal">Reset instructions generated.</p>
              {devResetToken && (
                <>
                  <p className="text-xs text-charcoal-muted">Dev reset token:</p>
                  <code className="block break-all rounded-lg bg-white p-2 text-xs">{devResetToken}</code>
                  <Button asChild size="sm">
                    <Link href={`/reset-password?token=${encodeURIComponent(devResetToken)}`}>
                      Reset Password Now →
                    </Link>
                  </Button>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="fp-email">Registered Email</Label>
                <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" />
              </div>
              <Button type="submit" size="lg" className="w-full">Send Reset Token</Button>
            </form>
          )}
          <p className="text-center text-sm text-charcoal-muted">
            <Link href="/login" className="font-bold text-orange-primary hover:underline">Back to Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
