"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "login failed");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("something went wrong — try again");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-paper receipt-edge rounded-b-sm shadow-2xl px-8 py-10">
        <h1 className="font-display font-bold text-2xl text-charcoal mb-1">Sign in</h1>
        <p className="text-charcoal/60 text-sm mb-6">Welcome back to your ledgers.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed"
            />
          </div>

          {error && <p className="text-owe text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-ink text-paper font-medium px-6 py-3 rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-charcoal/60">
          New here?{" "}
          <Link href="/register" className="text-owed font-medium underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
