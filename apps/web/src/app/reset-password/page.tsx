"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/primitives";

function ResetInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { notify } = useApp();
  const [token, setToken] = useState(params.get("token") || "");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/auth/reset-password", { method: "POST", json: { token, password } });
      notify("Password updated! Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Reset failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Reset Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Reset Token</Label>
              <Input required value={token} onChange={(e) => setToken(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>New Password (min 8 chars)</Label>
              <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Updating..." : "Update Password"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm">
            <Link href="/login" className="font-bold text-orange-primary hover:underline">Back to Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <ResetInner />
    </Suspense>
  );
}
