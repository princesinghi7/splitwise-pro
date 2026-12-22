"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Balance, Expense, GroupDetail, Settlement, Transaction } from "@/lib/types";
import AddExpenseForm from "./AddExpenseForm";
import AddMemberForm from "./AddMemberForm";
import SettleUpView from "./SettleUpView";
import { ErrorNote, LoadError, primaryButton } from "./ui";

type Tab = "expenses" | "balances" | "settle";

export default function GroupClient({ groupId, currentUserId }: { groupId: string; currentUserId: string }) {
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [tab, setTab] = useState<Tab>("expenses");
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current; // ignore stale responses if several loads overlap
    setLoadError("");
    try {
      const [g, e, b, s, h] = await Promise.all([
        api<{ group: GroupDetail }>(`/groups/${groupId}`),
        api<{ expenses: Expense[] }>(`/groups/${groupId}/expenses`),
        api<{ balances: Balance[] }>(`/groups/${groupId}/balances`),
        api<{ transactions: Transaction[] }>(`/groups/${groupId}/settle`),
        api<{ settlements: Settlement[] }>(`/groups/${groupId}/settlements`),
      ]);
      if (id !== requestId.current) return;
      setGroup(g.group);
      setExpenses(e.expenses);
      setBalances(b.balances);
      setTransactions(s.transactions);
      setSettlements(h.settlements);
    } catch (err) {
      if (id !== requestId.current) return;
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setLoadError(errorMessage(err, "Could not load this group"));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  async function deleteExpense(e: Expense) {
    if (!window.confirm(`Delete "${e.description}" (${formatMoney(e.amount)})? Balances will be recalculated.`)) return;
    setDeleting(e.id);
    setActionError("");
    try {
      await api(`/groups/${groupId}/expenses/${e.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setActionError(errorMessage(err, "Could not delete the expense"));
    } finally {
      setDeleting(null);
    }
  }

  if (notFound) {
    return (
      <div className="bg-paper receipt-edge rounded-b-sm shadow-2xl px-8 py-10 text-center">
        <h1 className="font-display font-bold text-2xl text-charcoal">Group not found</h1>
        <p className="text-charcoal/60 text-sm mt-2">It may have been removed, or you may not be a member.</p>
        <Link href="/dashboard" className={`inline-block mt-6 px-5 py-2.5 ${primaryButton}`}>Back to your groups</Link>
      </div>
    );
  }

  const members = group?.members ?? [];

  return (
    <div className="flex flex-col flex-1">
      <Link href="/dashboard" className="text-paper/60 text-xs font-mono uppercase tracking-wide hover:text-paper">
        ← All groups
      </Link>

      <div className="mt-3 mb-6">
        <h1 className="font-display font-bold text-3xl text-paper">{group?.name ?? "Loading…"}</h1>
        {group && (
          <>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
              {members.map((m) => (
                <span key={m.id} className="text-xs font-mono text-paper/60">
                  {m.name}{m.id === currentUserId ? " (you)" : ""}
                </span>
              ))}
            </div>
            <div className="mt-2">
              <AddMemberForm groupId={groupId} onAdded={load} />
            </div>
          </>
        )}
      </div>

      <div className="flex-1 flex flex-col bg-paper receipt-edge rounded-b-sm shadow-2xl px-6 py-6 sm:px-8 sm:py-8">
        <div className="flex gap-1 mb-6 border-b border-charcoal/10" role="tablist">
          {([["expenses", "Expenses"], ["balances", "Balances"], ["settle", "Settle up"]] as [Tab, string][]).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === key ? "border-owed text-owed" : "border-transparent text-charcoal/50 hover:text-charcoal"
              }`}
            >
              {label}
              {key === "settle" && transactions.length > 0 && (
                <span className="ml-1.5 text-xs bg-owe text-white rounded-full px-1.5 py-0.5">{transactions.length}</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-charcoal/40 text-sm py-8 text-center" role="status">Loading…</p>
        ) : !group ? (
          <LoadError message={loadError || "Could not load this group"} onRetry={load} />
        ) : (
          <div className="flex-1 flex flex-col">
            {loadError && (
              <div className="mb-4 flex items-center justify-between gap-3 bg-owe-light rounded-sm px-3 py-2">
                <ErrorNote>{`Couldn't refresh: ${loadError}`}</ErrorNote>
                <button onClick={load} className="text-xs font-mono uppercase text-owe underline">Retry</button>
              </div>
            )}
            <ErrorNote className="mb-3">{actionError}</ErrorNote>

            {tab === "expenses" && (
              <div className="flex-1 flex flex-col">
                {!showAddExpense ? (
                  <div className="mb-5">
                    <button onClick={() => setShowAddExpense(true)} className={`text-sm px-4 py-2 ${primaryButton}`}>
                      + Add expense
                    </button>
                  </div>
                ) : (
                  <div className="mb-5">
                    <AddExpenseForm
                      groupId={groupId}
                      members={members}
                      currentUserId={currentUserId}
                      onAdded={() => {
                        setShowAddExpense(false);
                        load();
                      }}
                      onClose={() => setShowAddExpense(false)}
                    />
                  </div>
                )}

                <ul className="divide-y divide-dashed divide-charcoal/15">
                  {expenses.length === 0 && (
                    <li className="text-charcoal/50 text-sm py-6 text-center">No expenses logged yet.</li>
                  )}
                  {expenses.map((e) => {
                    const canDelete = e.createdBy === currentUserId || e.paidBy === currentUserId;
                    return (
                      <li key={e.id} className="py-3">
                        <div className="flex items-start justify-between gap-3">
                          <details className="flex-1 min-w-0 group">
                            <summary className="cursor-pointer list-none">
                              <div className="text-sm font-medium text-charcoal break-words">{e.description}</div>
                              <div className="text-xs text-charcoal/50 font-mono">
                                paid by {e.paidByName} · {e.splitType} split · {new Date(e.createdAt).toLocaleDateString()} · <span className="underline">details</span>
                              </div>
                            </summary>
                            <ul className="mt-2 ml-1 space-y-0.5 text-xs font-mono text-charcoal/70">
                              {e.splitAmong.map((s) => (
                                <li key={s.userId} className="flex justify-between max-w-xs">
                                  <span>{s.name}{s.userId === currentUserId ? " (you)" : ""}</span>
                                  <span>{formatMoney(s.amount)}</span>
                                </li>
                              ))}
                            </ul>
                          </details>
                          <div className="flex flex-col items-end gap-1">
                            <div className="font-mono font-semibold text-charcoal">{formatMoney(e.amount)}</div>
                            {canDelete && (
                              <button
                                onClick={() => deleteExpense(e)}
                                disabled={deleting !== null}
                                className="text-[11px] font-mono uppercase text-owe/80 hover:text-owe hover:underline disabled:opacity-50"
                              >
                                {deleting === e.id ? "…" : "Delete"}
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {expenses.length > 0 && (
                  <dl className="mt-auto pt-12 ml-auto w-full max-w-sm font-mono text-sm">
                    <div className="flex justify-between border-t border-dashed border-charcoal/30 pt-4 text-charcoal/60">
                      <dt>Expenses logged</dt>
                      <dd>{expenses.length}</dd>
                    </div>
                    <div className="flex justify-between mt-3 pt-3 border-t border-charcoal/40 font-bold text-base text-charcoal">
                      <dt>Total spent</dt>
                      <dd>{formatMoney(expenses.reduce((sum, e) => sum + e.amount, 0))}</dd>
                    </div>
                  </dl>
                )}
              </div>
            )}

            {tab === "balances" && (
              <div className="space-y-2">
                {balances.map((b) => (
                  <div key={b.userId} className="flex items-center justify-between border border-charcoal/10 rounded-sm px-4 py-3">
                    <span className="text-sm text-charcoal">{b.name}{b.userId === currentUserId ? " (you)" : ""}</span>
                    <span className={`font-mono font-semibold text-sm ${b.amount > 0 ? "text-owed" : b.amount < 0 ? "text-owe" : "text-charcoal/40"}`}>
                      {b.amount === 0 ? "settled up" : b.amount > 0 ? `is owed ${formatMoney(b.amount)}` : `owes ${formatMoney(Math.abs(b.amount))}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tab === "settle" && (
              <SettleUpView
                groupId={groupId}
                transactions={transactions}
                settlements={settlements}
                currentUserId={currentUserId}
                onChanged={load}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
