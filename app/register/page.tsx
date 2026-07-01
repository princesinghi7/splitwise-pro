"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "registration failed");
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
        <h1 className="font-display font-bold text-2xl text-charcoal mb-1">Open a ledger</h1>
        <p className="text-charcoal/60 text-sm mb-6">Create an account to start a group.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
              Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed"
              placeholder="Priya Sharma"
            />
          </div>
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
              placeholder="priya@example.com"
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
              minLength={6}
              className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed"
              placeholder="At least 6 characters"
            />
          </div>

          {error && <p className="text-owe text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-ink text-paper font-medium px-6 py-3 rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-charcoal/60">
          Already have a ledger?{" "}
          <Link href="/login" className="text-owed font-medium underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
