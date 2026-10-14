"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
    } catch {
      // Ignore — we always show the same confirmation to avoid email enumeration.
    }
    setBusy(false);
    setSent(true);
  }

  return (
    <AuthShell>
      <form onSubmit={onSubmit} className="card" style={{ width: 400, padding: 28 }}>
        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px" }}>Reset your password</div>
        {sent ? (
          <>
            <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 10, lineHeight: 1.55 }}>
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a reset link. Check your inbox — the
              link expires in one hour.
            </div>
            <Link href="/login" className="btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 22 }}>
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4, marginBottom: 22 }}>
              Enter your email and we&apos;ll send you a link to set a new password.
            </div>
            <label className="label">Email</label>
            <input
              className="field"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
            <button className="btn-primary" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 20 }}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
            <div style={{ marginTop: 16, fontSize: 12.5, textAlign: "center" }}>
              <Link href="/login" style={{ color: "var(--primary)", fontWeight: 600 }}>
                Back to sign in
              </Link>
            </div>
          </>
        )}
      </form>
    </AuthShell>
  );
}
