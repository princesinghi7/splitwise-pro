"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { User } from "@/lib/types";
import { ErrorNote, inputClass, labelClass, primaryButton } from "./ui";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { user, loading: authLoading, setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  // Already signed in? Skip the form.
  useEffect(() => {
    if (!authLoading && user) router.replace("/dashboard");
  }, [authLoading, user, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = isRegister ? { name, email, password } : { email, password };
      const res = await api<{ user: User }>(`/auth/${mode}`, { method: "POST", body });
      setUser(res.user);
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err, "Something went wrong — try again"));
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col lg:grid lg:grid-cols-2">
      {/* brand panel */}
      <section className="flex flex-col justify-between gap-10 px-6 py-8 lg:px-14 lg:py-14">
        <Link href="/" className="font-display font-bold text-2xl text-paper">
          SplitWise <span className="text-stamp">Pro</span>
        </Link>
        <div>
          <h2 className="font-display font-bold text-3xl lg:text-5xl text-paper leading-[1.1] max-w-md">
            Your group&apos;s money, squared away.
          </h2>
          <ul className="hidden lg:block mt-8 space-y-4 max-w-md text-paper/75 leading-relaxed">
            <li className="border-l-2 border-stamp pl-4">Splits that always add up to the exact paisa.</li>
            <li className="border-l-2 border-stamp pl-4">The fewest payments needed to settle everyone.</li>
            <li className="border-l-2 border-stamp pl-4">Undo any expense or payment if you get it wrong.</li>
          </ul>
        </div>
        <p className="hidden lg:block text-sm text-paper/40">Split, track and settle shared expenses.</p>
      </section>

      {/* form panel */}
      <section className="flex-1 bg-paper flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display font-bold text-2xl text-charcoal mb-1">{isRegister ? "Create account" : "Sign in"}</h1>
          <p className="text-charcoal/60 text-sm mb-6">
            {isRegister ? "Start splitting expenses in under a minute." : "Welcome back to your ledgers."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="name" className={labelClass}>Name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" className={inputClass} />
              </div>
            )}
            <div>
              <label htmlFor="email" className={labelClass}>Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className={inputClass} />
            </div>
            <div>
              <label htmlFor="password" className={labelClass}>Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isRegister ? 8 : undefined}
                maxLength={72}
                autoComplete={isRegister ? "new-password" : "current-password"}
                className={inputClass}
              />
              {isRegister && <p className="text-xs text-charcoal/50 mt-1">At least 8 characters.</p>}
            </div>

            <ErrorNote>{error}</ErrorNote>

            <button type="submit" disabled={loading} className={`w-full px-6 py-3 ${primaryButton}`}>
              {loading ? (isRegister ? "Creating account…" : "Signing in…") : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-charcoal/60">
            {isRegister ? "Already have an account? " : "New here? "}
            <Link href={isRegister ? "/login" : "/register"} className="text-owed font-medium underline">
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
