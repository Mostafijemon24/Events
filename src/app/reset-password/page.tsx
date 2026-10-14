"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/password/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not reset your password.");
      return;
    }
    setDone(true);
    setTimeout(() => router.replace("/login"), 2200);
  }

  return (
    <form onSubmit={onSubmit} className="card" style={{ width: 400, padding: 28 }}>
      <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px" }}>Set a new password</div>
      {done ? (
        <div style={{ fontSize: 13, color: "var(--success)", marginTop: 12, fontWeight: 600 }}>
          Password updated. Redirecting you to sign in…
        </div>
      ) : !token ? (
        <>
          <div style={{ fontSize: 13, color: "var(--error)", marginTop: 10, lineHeight: 1.55 }}>
            This reset link is missing its token. Request a new one.
          </div>
          <Link href="/forgot-password" className="btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 22 }}>
            Request a new link
          </Link>
        </>
      ) : (
        <>
          <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4, marginBottom: 22 }}>
            Choose a strong password you don&apos;t use anywhere else.
          </div>
          <label className="label">New password</label>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
          <div style={{ height: 14 }} />
          <label className="label">Confirm password</label>
          <input className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          {error && <div style={{ marginTop: 12, color: "var(--error)", fontSize: 12.5, fontWeight: 600 }}>{error}</div>}
          <button className="btn-primary" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 20 }}>
            {busy ? "Updating…" : "Update password"}
          </button>
        </>
      )}
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
