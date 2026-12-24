"use client";

import { FormEvent, useEffect, useState } from "react";

export function AuthModal({ onClose, onComplete }: { onClose: () => void; onComplete: () => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes("@") || password.length < 6) {
      setError("Use a valid email and a password with at least 6 characters.");
      return;
    }
    onComplete();
  }

  return (
    <div
      className="auth-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
      onMouseDown={onClose}
    >
      <section className="auth-modal" onMouseDown={(event) => event.stopPropagation()}>
        <button className="auth-close" onClick={onClose} aria-label="Close sign in">
          ×
        </button>
        <p className="eyebrow">Foodie account</p>
        <h2 id="auth-title">{mode === "signin" ? "Welcome back." : "Let’s make dinner easier."}</h2>
        <p className="auth-copy">
          {mode === "signin"
            ? "Sign in to save favourites, addresses and your order history."
            : "Create a local demo account. No real identity provider is used."}
        </p>
        <div className="auth-toggle">
          <button
            type="button"
            className={mode === "signin" ? "selected" : ""}
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "signup" ? "selected" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Sign up
          </button>
        </div>
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              minLength={6}
            />
          </label>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button className="auth-submit">
            {mode === "signin" ? "Sign in to demo" : "Create demo account"} <span>→</span>
          </button>
        </form>
        <button
          type="button"
          className="auth-google"
          onClick={() =>
            setError("Google OAuth needs provider credentials, so it is unavailable in this demo.")
          }
        >
          G Continue with Google
        </button>
        <small>Demo authentication only. It does not create a real account or send credentials to a provider.</small>
      </section>
    </div>
  );
}
