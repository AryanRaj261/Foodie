"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export function AuthScreen({ mode }: { mode: "login" | "register" | "verify" | "forgot" | "reset" }) {
  const [complete, setComplete] = useState(false);
  const copy = { login: ["Welcome back.", "Sign in to your local Foodie demo account."], register: ["Set the table.", "Create a local demo profile — no provider credentials are used."], verify: ["Verify your email.", "Enter the verification code from your local demo flow."], forgot: ["Find your way back.", "We’ll prepare a local reset flow; no email is sent."], reset: ["Choose a fresh password.", "This is a local demo reset only."] } as const;
  const [title, description] = copy[mode];
  function submit(event: FormEvent) { event.preventDefault(); setComplete(true); }
  return <main className="route-state auth-route"><p className="eyebrow">Foodie account · demo</p><h1>{title}</h1><p>{complete ? "Complete. Your local demo session is ready." : description}</p>{!complete && <form onSubmit={submit}><label>Email<input type="email" required placeholder="you@example.com"/></label>{mode !== "forgot" && mode !== "verify" && <label>Password<input type="password" required minLength={6} placeholder="At least 6 characters"/></label>}{mode === "verify" && <label>Verification code<input inputMode="numeric" required placeholder="123456"/></label>}<button className="ink-button">Continue <span>→</span></button></form>}<Link href="/" className="route-link">Return home</Link></main>;
}
