"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Header({ userName }: { userName: string }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between mb-8">
      <Link href="/dashboard" className="font-display font-bold text-2xl text-paper">
        SplitWise <span className="text-stamp">Pro</span>
      </Link>
      <div className="flex items-center gap-4">
        <span className="font-mono text-xs text-paper/60 hidden sm:inline">{userName}</span>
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
