"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/primitives";

export default function RegisterPage() {
  const router = useRouter();
  const { register, notify } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "RESTAURANT_OWNER" | "DELIVERY_PARTNER">("CUSTOMER");
  const [vehicleType, setVehicleType] = useState<"SCOOTER" | "BIKE" | "BICYCLE" | "CAR">("SCOOTER");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [devToken, setDevToken] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await register({
        name,
        email,
        phone: phone || undefined,
        password,
        role,
        ...(referralCode.trim() ? { referralCode: referralCode.trim().toUpperCase() } : {}),
        ...(role === "DELIVERY_PARTNER" ? { vehicleType, vehicleNumber } : {}),
      });
      if (res.devVerificationToken) {
        setDevToken(res.devVerificationToken);
      } else {
        router.push(
          role === "RESTAURANT_OWNER"
            ? "/restaurant-dashboard"
            : role === "DELIVERY_PARTNER"
              ? "/delivery"
              : "/dashboard",
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Registration failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card>
        <CardHeader>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Join FoodieHub</p>
          <CardTitle className="text-3xl">Create your account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {devToken ? (
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
              <p className="font-bold text-veg">Account created!</p>
              <p className="text-charcoal">
                Verify your email using this development verification token:
              </p>
              <code className="block break-all rounded-lg bg-white p-2 text-xs">{devToken}</code>
              <div className="flex gap-2">
                <Button asChild size="sm">
                  <Link href={`/verify-email?token=${encodeURIComponent(devToken)}`}>Verify Email Now</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard">Continue to Dashboard</Link>
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Account Type</Label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { id: "CUSTOMER", label: "Customer" },
                    { id: "RESTAURANT_OWNER", label: "Restaurant" },
                    { id: "DELIVERY_PARTNER", label: "Delivery" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRole(opt.id as typeof role)}
                      className={
                        role === opt.id
                          ? "rounded-xl bg-orange-primary py-2 text-xs font-bold text-white"
                          : "rounded-xl border border-border-warm bg-cream py-2 text-xs font-semibold text-charcoal-muted"
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="reg-name">Full Name</Label>
                <Input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="reg-email">Email</Label>
                <Input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="reg-phone">Phone</Label>
                <Input id="reg-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="reg-pass">Password (min 8 chars)</Label>
                <Input id="reg-pass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" />
              </div>
              {role === "CUSTOMER" && (
                <div>
                  <Label htmlFor="reg-ref">Referral Code (Optional — earn 75 bonus pts)</Label>
                  <Input id="reg-ref" value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="e.g. FHARYAN26" className="mt-1 uppercase" />
                </div>
              )}

              {role === "DELIVERY_PARTNER" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Vehicle</Label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value as typeof vehicleType)}
                      className="mt-1 h-11 w-full rounded-xl border border-border-warm bg-cream-soft px-3 text-sm"
                    >
                      <option value="SCOOTER">Scooter</option>
                      <option value="BIKE">Bike</option>
                      <option value="BICYCLE">Bicycle</option>
                      <option value="CAR">Car</option>
                    </select>
                  </div>
                  <div>
                    <Label>Vehicle Number</Label>
                    <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="KA-01-XX-1234" className="mt-1" />
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Creating account..." : "Create Account"}
              </Button>
            </form>
          )}

          <p className="text-center text-sm text-charcoal-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-orange-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
