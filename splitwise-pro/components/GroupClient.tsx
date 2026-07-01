"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import AddMemberForm from "./AddMemberForm";
import AddExpenseForm from "./AddExpenseForm";
import SettleUpView from "./SettleUpView";

interface Member {
  id: string;
  name: string;
  email: string;
}

interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  paidByName: string;
  splitType: string;
  createdAt: string;
}

interface Balance {
  userId: string;
  name: string;
  amount: number;
}

interface Transaction {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
}

type Tab = "expenses" | "balances" | "settle";

export default function GroupClient({
  groupId,
  groupName,
  currentUserId,
  initialMembers,
}: {
  groupId: string;
  groupName: string;
  currentUserId: string;
  initialMembers: Member[];
}) {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [tab, setTab] = useState<Tab>("expenses");
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshMembers = useCallback(async () => {
    const res = await fetch(`/api/groups/${groupId}`);
    if (res.ok) {
      const data = await res.json();
      setMembers(data.group.members);
    }
  }, [groupId]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    const [expRes, balRes, settleRes] = await Promise.all([
      fetch(`/api/groups/${groupId}/expenses`),
      fetch(`/api/groups/${groupId}/balances`),
      fetch(`/api/groups/${groupId}/settle`),
    ]);
    if (expRes.ok) setExpenses((await expRes.json()).expenses);
    if (balRes.ok) setBalances((await balRes.json()).balances);
    if (settleRes.ok) setTransactions((await settleRes.json()).transactions);
    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <div>
      <Link href="/dashboard" className="text-paper/60 text-xs font-mono uppercase tracking-wide hover:text-paper">
        ← All groups
      </Link>

      <div className="mt-3 mb-6 flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-3xl text-paper">{groupName}</h1>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
            {members.map((m) => (
              <span key={m.id} className="text-xs font-mono text-paper/60">
                {m.name}
                {m.id === currentUserId ? " (you)" : ""}
              </span>
            ))}
          </div>
          <div className="mt-2">
            <AddMemberForm groupId={groupId} onAdded={refreshMembers} />
          </div>
        </div>
      </div>

      <div className="bg-paper receipt-edge rounded-b-sm shadow-2xl px-6 py-6 sm:px-8 sm:py-8">
        <div className="flex gap-1 mb-6 border-b border-charcoal/10">
          {(
            [
              ["expenses", "Expenses"],
              ["balances", "Balances"],
              ["settle", "Settle up"],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === key
                  ? "border-owed text-owed"
                  : "border-transparent text-charcoal/50 hover:text-charcoal"
              }`}
            >
              {label}
              {key === "settle" && transactions.length > 0 && (
                <span className="ml-1.5 text-xs bg-owe text-white rounded-full px-1.5 py-0.5">
                  {transactions.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-charcoal/40 text-sm py-8 text-center">Loading…</p>
        ) : (
          <>
            {tab === "expenses" && (
              <div>
                {!showAddExpense ? (
                  <button
                    onClick={() => setShowAddExpense(true)}
                    className="text-sm font-medium bg-ink text-paper px-4 py-2 rounded-sm hover:bg-ink-light transition-colors mb-5"
                  >
                    + Add expense
                  </button>
                ) : (
                  <div className="mb-5">
                    <AddExpenseForm
                      groupId={groupId}
                      members={members}
                      currentUserId={currentUserId}
                      onAdded={() => {
                        setShowAddExpense(false);
                        refreshAll();
                      }}
                      onClose={() => setShowAddExpense(false)}
                    />
                  </div>
                )}

                <div className="divide-y divide-dashed divide-charcoal/15">
                  {expenses.length === 0 && (
                    <p className="text-charcoal/50 text-sm py-6 text-center">
                      No expenses logged yet.
                    </p>
                  )}
                  {expenses.map((e) => (
                    <div key={e.id} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-charcoal">{e.description}</div>
                        <div className="text-xs text-charcoal/50 font-mono">
                          paid by {e.paidByName} · {e.splitType} split ·{" "}
                          {new Date(e.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-charcoal">
                        {formatMoney(e.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "balances" && (
              <div className="space-y-2">
                {balances.map((b) => (
                  <div
                    key={b.userId}
                    className="flex items-center justify-between border border-charcoal/10 rounded-sm px-4 py-3"
                  >
                    <span className="text-sm text-charcoal">
                      {b.name}
                      {b.userId === currentUserId ? " (you)" : ""}
                    </span>
                    <span
                      className={`font-mono font-semibold text-sm ${
                        b.amount > 0 ? "text-owed" : b.amount < 0 ? "text-owe" : "text-charcoal/40"
                      }`}
                    >
                      {b.amount === 0
                        ? "settled up"
                        : b.amount > 0
                        ? `is owed ${formatMoney(b.amount)}`
                        : `owes ${formatMoney(Math.abs(b.amount))}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tab === "settle" && (
              <SettleUpView
                groupId={groupId}
                transactions={transactions}
                currentUserId={currentUserId}
                onSettled={refreshAll}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
