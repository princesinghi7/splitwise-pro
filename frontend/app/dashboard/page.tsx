"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import { useRequireUser } from "@/lib/auth-context";
import { formatMoney } from "@/lib/money";
import type { GroupSummary } from "@/lib/types";
import Header from "@/components/Header";
import NewGroupForm from "@/components/NewGroupForm";
import { FullPageMessage, LoadError } from "@/components/ui";

function balanceLabel(net: number) {
  if (net > 0) return { text: `You're owed ${formatMoney(net)}`, className: "text-owed" };
  if (net < 0) return { text: `You owe ${formatMoney(-net)}`, className: "text-owe" };
  return { text: "Settled up", className: "text-charcoal/50" };
}

export default function DashboardPage() {
  const { ready } = useRequireUser();
  const [groups, setGroups] = useState<GroupSummary[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setGroups((await api<{ groups: GroupSummary[] }>("/groups")).groups);
    } catch (err) {
      setError(errorMessage(err, "Could not load your groups"));
    }
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  if (!ready) return <FullPageMessage>Loading…</FullPageMessage>;

  const totalOwed = (groups ?? []).reduce((a, g) => a + Math.max(0, g.myNetBalance), 0);
  const totalOwe = (groups ?? []).reduce((a, g) => a + Math.max(0, -g.myNetBalance), 0);

  return (
    // The paper sheet stretches to the bottom of the screen, so short lists never leave a dark void.
    <main className="min-h-screen px-6 pt-10 pb-10 max-w-6xl mx-auto flex flex-col">
      <Header />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-owed-light border border-owed/20 rounded-sm px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-wide text-owed/80">You&apos;re owed</div>
          <div className="font-display font-bold text-2xl text-owed mt-1">{formatMoney(totalOwed)}</div>
        </div>
        <div className="bg-owe-light border border-owe/20 rounded-sm px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-wide text-owe/80">You owe</div>
          <div className="font-display font-bold text-2xl text-owe mt-1">{formatMoney(totalOwe)}</div>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-paper-dim border border-charcoal/10 rounded-sm px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-wide text-charcoal/60">Groups</div>
          <div className="font-display font-bold text-2xl text-charcoal mt-1">{groups ? groups.length : "–"}</div>
        </div>
      </div>

      <section className="flex-1 flex flex-col bg-paper receipt-edge rounded-b-sm shadow-2xl px-6 py-6 sm:px-8 sm:py-8">
        <h2 className="font-display font-bold text-lg text-charcoal mb-4">Your groups</h2>
        <div>
          <NewGroupForm />
        </div>

        {error ? (
          <LoadError message={error} onRetry={load} />
        ) : groups === null ? (
          <p className="text-charcoal/40 text-sm py-8 text-center" role="status">Loading…</p>
        ) : groups.length === 0 ? (
          <div className="mt-10 text-center max-w-sm mx-auto py-10">
            <p className="font-display font-semibold text-charcoal">No groups yet</p>
            <p className="text-charcoal/60 text-sm mt-2 leading-relaxed">
              Create a group for a trip, a flat or a dinner, add the people who shared the costs, and log the first expense.
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((g) => {
              const b = balanceLabel(g.myNetBalance);
              return (
                <li key={g.id}>
                  <Link
                    href={`/groups/${g.id}`}
                    className="block h-full border border-charcoal/15 bg-white/50 rounded-sm px-5 py-4 hover:border-owed/50 hover:bg-white/80 transition-colors"
                  >
                    <div className="font-display font-semibold text-lg text-charcoal break-words">{g.name}</div>
                    <div className="text-xs text-charcoal/50 font-mono mt-0.5">
                      {g.memberCount} member{g.memberCount !== 1 ? "s" : ""}
                    </div>
                    <div className={`mt-5 pt-3 border-t border-dashed border-charcoal/20 font-mono text-sm font-semibold ${b.className}`}>
                      {b.text}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {groups !== null && groups.length > 0 && (
          <dl className="mt-auto pt-12 ml-auto w-full max-w-sm font-mono text-sm">
            <div className="flex justify-between border-t border-dashed border-charcoal/30 pt-4">
              <dt className="text-charcoal/60">Owed to you</dt>
              <dd className="text-owed font-semibold">{formatMoney(totalOwed)}</dd>
            </div>
            <div className="flex justify-between mt-1.5">
              <dt className="text-charcoal/60">You owe</dt>
              <dd className="text-owe font-semibold">{formatMoney(totalOwe)}</dd>
            </div>
            <div className="flex justify-between mt-3 pt-3 border-t border-charcoal/40 font-bold text-base text-charcoal">
              <dt>Net across {groups.length} group{groups.length !== 1 ? "s" : ""}</dt>
              <dd>{totalOwed - totalOwe > 0 ? "+" : ""}{formatMoney(totalOwed - totalOwe)}</dd>
            </div>
          </dl>
        )}
      </section>
    </main>
  );
}
