"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/money";

interface Transaction {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
}

export default function SettleUpView({
  groupId,
  transactions,
  currentUserId,
  onSettled,
}: {
  groupId: string;
  transactions: Transaction[];
  currentUserId: string;
  onSettled: () => void;
}) {
  const [paying, setPaying] = useState<string | null>(null);

  async function markPaid(t: Transaction, idx: number) {
    setPaying(`${idx}`);
    await fetch(`/api/groups/${groupId}/settlements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: t.from, to: t.to, amount: t.amount }),
    });
    setPaying(null);
    onSettled();
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="inline-block border-4 border-owed text-owed font-display font-bold text-lg px-6 py-3 rounded-sm rotate-[-3deg]">
          ALL SETTLED
        </div>
        <p className="text-charcoal/50 text-sm mt-4">Nobody owes anybody anything. Nice.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-mono uppercase tracking-wide text-charcoal/50 mb-4">
        {transactions.length} transaction{transactions.length !== 1 ? "s" : ""} to settle up
        — minimum computed by the greedy matcher
      </p>
      <div className="space-y-3">
        {transactions.map((t, idx) => {
          const involvesMe = t.from === currentUserId || t.to === currentUserId;
          return (
            <div
              key={idx}
              className={`flex items-center justify-between border rounded-sm px-4 py-3 ${
                involvesMe ? "border-owed/40 bg-owed-light/40" : "border-charcoal/10 bg-white/40"
              }`}
            >
              <div className="text-sm text-charcoal">
                <span className="font-semibold">{t.fromName}</span>
                <span className="text-charcoal/50"> pays </span>
                <span className="font-semibold">{t.toName}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold text-charcoal">{formatMoney(t.amount)}</span>
                <button
                  onClick={() => markPaid(t, idx)}
                  disabled={paying === `${idx}`}
                  className="text-xs font-mono uppercase tracking-wide bg-owed text-white px-3 py-1.5 rounded-sm hover:bg-owed/90 transition-colors disabled:opacity-50"
                >
                  {paying === `${idx}` ? "…" : "Mark as paid"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
