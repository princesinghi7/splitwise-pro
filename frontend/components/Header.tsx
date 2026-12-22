"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function Header() {
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="flex items-center justify-between mb-8">
      <Link href="/dashboard" className="font-display font-bold text-2xl text-paper">
        SplitWise <span className="text-stamp">Pro</span>
      </Link>
      <div className="flex items-center gap-4">
        <span className="font-mono text-xs text-paper/60 hidden sm:inline">{user?.name}</span>
        <button
          onClick={handleLogout}
          className="text-xs font-mono uppercase tracking-wide text-paper/60 hover:text-paper border border-paper/20 rounded-sm px-3 py-1.5 transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
