"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/primitives";

function VerifyEmailInner() {
  const params = useSearchParams();
  const { refreshUser, notify } = useApp();
  const [token, setToken] = useState(params.get("token") || "");
  const [verified, setVerified] = useState(false);

  const verify = async (raw: string) => {
    try {
      await apiFetch("/auth/verify-email", { method: "POST", json: { token: raw } });
      setVerified(true);
      await refreshUser();
      notify("Email verified!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Verification failed", "error");
    }
  };

  useEffect(() => {
    const initial = params.get("token");
    if (!initial) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void verify(initial);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void verify(token);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Verify Email</CardTitle>
        </CardHeader>
        <CardContent>
          {verified ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#15803D]" />
              <p className="font-semibold text-[#1C1917]">Your email is verified!</p>
              <Button asChild><Link href="/dashboard">Go to Dashboard</Link></Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Verification Token</Label>
                <Input required value={token} onChange={(e) => setToken(e.target.value)} className="mt-1" />
              </div>
              <Button type="submit" size="lg" className="w-full">Verify Email</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
