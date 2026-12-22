"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg-base)] px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-8">
        <div className="space-y-2 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-bold">ModGrid Admin</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Sign in with your Supabase admin account or local demo credentials from{" "}
            <code className="font-mono text-[var(--color-text-secondary)]">.env.local</code>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Email
            </label>
            <Input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@modgrid.in"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Password
            </label>
            <Input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] p-3 text-xs text-[var(--color-legal-offroad)]">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading} data-testid="admin-login-btn">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="text-center text-xs text-[var(--color-text-muted)]">
          <Link href="/" className="hover:text-[var(--color-text-primary)]">
            ← Back to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
