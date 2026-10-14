"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Icons } from "@/components/icons";

const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO_LOGIN === "true";

function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(SHOW_DEMO ? "amara@nexus.com" : "");
  const [password, setPassword] = useState(SHOW_DEMO ? "nexus-demo" : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl: params.get("callbackUrl") || "/",
    });
    setBusy(false);
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    window.location.assign(res?.url || "/");
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--bg)" }}>
      <div
        style={{
          width: 420,
          flexShrink: 0,
          background: "var(--nav-bg)",
          color: "#fff",
          padding: 40,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "linear-gradient(135deg,#ff8534,#e65c00)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {Icons.lightning({ size: 18 })}
            </div>
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              Events<span style={{ color: "#ff9d5c" }}> AI</span>
            </span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-.6px", marginTop: 48, lineHeight: 1.15 }}>
            Event intelligence for teams that run the room.
          </div>
          <div style={{ color: "var(--nav-text)", marginTop: 14, lineHeight: 1.55 }}>
            Registrations, payments, check-in, campaigns and analytics — one live workspace.
          </div>
        </div>
        <div style={{ fontSize: 11, color: "#5b6472" }}>v3.2 · Production · Nexus Events</div>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
        <form onSubmit={onSubmit} className="card" style={{ width: 400, padding: 28 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px" }}>Sign in</div>
          <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4, marginBottom: 22 }}>
            Sign in with your workspace credentials.
          </div>
          <label className="label">Email</label>
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <div style={{ height: 14 }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label className="label">Password</label>
            <a href="/forgot-password" style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>Forgot password?</a>
          </div>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && (
            <div style={{ marginTop: 12, color: "var(--error)", fontSize: 12.5, fontWeight: 600 }}>{error}</div>
          )}
          <button className="btn-primary" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center", marginTop: 20 }}>
            {busy ? "Signing in…" : "Continue"}
          </button>
          {SHOW_DEMO && (
            <div style={{ marginTop: 16, fontSize: 11.5, color: "var(--text-3)", lineHeight: 1.5 }}>
              Demo: <span className="mono">amara@nexus.com</span> / <span className="mono">nexus-demo</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
