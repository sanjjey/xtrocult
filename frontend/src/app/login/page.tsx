"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ClientOnly } from "@/components/ClientOnly";

const DEMO_ACCOUNTS = [
  { label: "Karthik (Director · Chennai)", email: "karthik@xtrocult.in" },
  { label: "Ananya (Beginner Actor)", email: "ananya@xtrocult.in" },
  { label: "Vignesh (Cinematographer)", email: "vignesh@xtrocult.in" },
  { label: "Meera (Music Director)", email: "meera@xtrocult.in" },
  { label: "Admin Moderator", email: "admin@xtrocult.in" },
];

export default function LoginPage() {
  const router = useRouter();
  const { loginWithToken } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submitLogin = async (loginEmail: string, loginPassword: string) => {
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch<{ access_token: string }>("/api/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      await loginWithToken(res.access_token);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <div className="space-y-2 text-center">
        <img src="/logo.png" alt="Xtrocult" className="mx-auto h-14 w-14 object-contain" />
        <h1 className="font-serif text-3xl text-ink">Welcome back to Xtrocult</h1>
        <p className="text-sm text-muted">Sign in to manage projects, applications, and messages.</p>
      </div>

      <ClientOnly fallback={<div className="card-panel h-80 animate-pulse p-6" />}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitLogin(email, password);
        }}
        className="card-panel space-y-4 p-6"
      >
        {error && (
          <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-xs text-terracotta">
            {error}
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="••••••••"
          />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Signing in..." : "Sign in"}
        </button>

        <div className="text-center text-xs text-muted">
          New to the community?{" "}
          <Link href="/register" className="text-amberfilm hover:underline">
            Create an account
          </Link>
        </div>
      </form>

      <div className="card-panel space-y-3 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-amberfilm">
          Demo Accounts (Password: xtrocult123)
        </p>
        <div className="grid gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              disabled={busy}
              onClick={() => submitLogin(acc.email, "xtrocult123")}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-canvas px-3 py-2 text-left text-xs text-ink transition hover:border-amberfilm/40"
            >
              <span>{acc.label}</span>
              <span className="text-[11px] text-muted">{acc.email}</span>
            </button>
          ))}
        </div>
      </div>
      </ClientOnly>
    </div>
  );
}
