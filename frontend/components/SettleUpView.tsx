"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Settlement, Transaction } from "@/lib/types";
import { ErrorNote } from "./ui";

interface Props {
  groupId: string;
  transactions: Transaction[];
  settlements: Settlement[];
  currentUserId: string;
  onChanged: () => void;
}

export default function SettleUpView({ groupId, transactions, settlements, currentUserId, onChanged }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError("");
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "That didn't work — please try again"));
    } finally {
      setBusy(null);
    }
  }

  const markPaid = (t: Transaction, key: string) =>
    run(key, () => api(`/groups/${groupId}/settlements`, { method: "POST", body: { from: t.from, to: t.to, amount: t.amount } }));

  const undo = (s: Settlement) => run(s.id, () => api(`/groups/${groupId}/settlements/${s.id}`, { method: "DELETE" }));

  return (
    <div>
      <ErrorNote className="mb-3">{error}</ErrorNote>

      {transactions.length === 0 ? (
        <div className="text-center py-10">
          <div className="inline-block border-4 border-owed text-owed font-display font-bold text-lg px-6 py-3 rounded-sm rotate-[-3deg]">ALL SETTLED</div>
          <p className="text-charcoal/50 text-sm mt-4">Nobody owes anybody anything. Nice.</p>
        </div>
      ) : (
        <>
          <p className="text-xs font-mono uppercase tracking-wide text-charcoal/50 mb-4">
            {transactions.length} payment{transactions.length !== 1 ? "s" : ""} to settle everything
          </p>
          <div className="space-y-3">
            {transactions.map((t) => {
              const key = `${t.from}->${t.to}:${t.amount}`;
              const involvesMe = t.from === currentUserId || t.to === currentUserId;
              return (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-3 flex-wrap border rounded-sm px-4 py-3 ${
                    involvesMe ? "border-owed/40 bg-owed-light/40" : "border-charcoal/10 bg-white/40"
                  }`}
                >
                  <div className="text-sm text-charcoal">
                    <span className="font-semibold">{t.fromName}{t.from === currentUserId ? " (you)" : ""}</span>
                    <span className="text-charcoal/50"> pays </span>
                    <span className="font-semibold">{t.toName}{t.to === currentUserId ? " (you)" : ""}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-charcoal">{formatMoney(t.amount)}</span>
                    {involvesMe ? (
                      <button
                        onClick={() => markPaid(t, key)}
                        disabled={busy !== null}
                        className="text-xs font-mono uppercase tracking-wide bg-owed text-white px-3 py-1.5 rounded-sm hover:bg-owed/90 transition-colors disabled:opacity-50"
                      >
                        {busy === key ? "…" : "Mark as paid"}
                      </button>
                    ) : (
                      <span className="text-xs font-mono text-charcoal/40" title={`Only ${t.fromName} or ${t.toName} can confirm this payment`}>
                        awaiting them
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {settlements.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xs font-mono uppercase tracking-wide text-charcoal/50 mb-3">Payment history</h3>
          <ul className="divide-y divide-dashed divide-charcoal/15">
            {settlements.map((s) => {
              const mine = s.from === currentUserId || s.to === currentUserId;
              return (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="text-charcoal">
                    <span className="font-medium">{s.fromName}</span> paid <span className="font-medium">{s.toName}</span>
                    <div className="text-xs text-charcoal/50 font-mono">{new Date(s.settledAt).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-charcoal">{formatMoney(s.amount)}</span>
                    {mine && (
                      <button
                        onClick={() => undo(s)}
                        disabled={busy !== null}
                        className="text-xs font-mono uppercase text-owe hover:underline disabled:opacity-50"
                      >
                        {busy === s.id ? "…" : "Undo"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
