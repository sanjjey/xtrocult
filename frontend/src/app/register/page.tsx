"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ClientOnly } from "@/components/ClientOnly";
import { CREATIVE_ROLES } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const { loginWithToken } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("Chennai, Tamil Nadu");
  const [selectedRoles, setSelectedRoles] = useState<string[]>(["Actor"]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggleRole = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRoles.length === 0) {
      setError("Select at least one creative role.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch<{ access_token: string }>("/api/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          display_name: displayName,
          email,
          password,
          location,
          roles: selectedRoles,
        }),
      });
      await loginWithToken(res.access_token);
      router.push("/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 py-6">
      <div className="space-y-2 text-center">
        <img src="/logo.png" alt="Xtrocult" className="mx-auto h-14 w-14 object-contain" />
        <h1 className="font-serif text-3xl text-ink">Join the Creative Community</h1>
        <p className="text-sm text-muted">
          Multi-role identity — no prior studio credits required to start.
        </p>
      </div>

      <ClientOnly fallback={<div className="card-panel h-96 animate-pulse p-6" />}>
      <form onSubmit={handleSubmit} className="card-panel space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-xs text-terracotta">
            {error}
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Full Name / Artist Name</label>
          <input
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="input-field"
            placeholder="e.g., Kavya Ramesh"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
            <label className="mb-1.5 block text-xs font-medium text-muted">Location</label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field"
              placeholder="Chennai, Tamil Nadu"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted">Password (min 6 chars)</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="••••••••"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-muted">
            Your Creative Roles (select all that apply)
          </label>
          <div className="flex flex-wrap gap-2">
            {CREATIVE_ROLES.map((role) => {
              const active = selectedRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-amberfilm bg-amberfilm/20 text-amberfilm"
                      : "border-white/10 bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Creating profile..." : "Create Free Profile"}
        </button>

        <div className="text-center text-xs text-muted">
          Already registered?{" "}
          <Link href="/login" className="text-amberfilm hover:underline">
            Sign in
          </Link>
        </div>
      </form>
      </ClientOnly>
    </div>
  );
}
