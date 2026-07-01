import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { findUserById, findGroupsForUser, findExpensesForGroup, findSettlementsForGroup, findUserById as findUser } from "@/lib/db";
import { calculateGroupBalances } from "@/lib/balances";
import { formatMoney } from "@/lib/money";
import Header from "@/components/Header";
import NewGroupForm from "@/components/NewGroupForm";

export default async function DashboardPage() {
  const session = getCurrentUser();
  if (!session) redirect("/login");

  const user = findUserById(session.userId);
  if (!user) redirect("/login");

  const groups = findGroupsForUser(session.userId);

  const groupSummaries = groups.map((g) => {
    const members = g.members.map((id) => findUser(id)).filter(Boolean) as NonNullable<
      ReturnType<typeof findUser>
    >[];
    const balances = calculateGroupBalances(
      members,
      findExpensesForGroup(g.id),
      findSettlementsForGroup(g.id)
    );
    const mine = balances.find((b) => b.userId === session.userId)?.amount ?? 0;
    return { id: g.id, name: g.name, memberCount: g.members.length, myNetBalance: mine };
  });

  const totalOwed = groupSummaries.reduce((a, g) => a + Math.max(0, g.myNetBalance), 0);
  const totalOwe = groupSummaries.reduce((a, g) => a + Math.max(0, -g.myNetBalance), 0);

  return (
    <main className="min-h-screen px-6 py-10 max-w-4xl mx-auto">
      <Header userName={user.name} />

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-owed-light border border-owed/20 rounded-sm px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-wide text-owed/80">You're owed</div>
          <div className="font-display font-bold text-2xl text-owed mt-1">{formatMoney(totalOwed)}</div>
        </div>
        <div className="bg-owe-light border border-owe/20 rounded-sm px-5 py-4">
          <div className="font-mono text-xs uppercase tracking-wide text-owe/80">You owe</div>
          <div className="font-display font-bold text-2xl text-owe mt-1">{formatMoney(totalOwe)}</div>
        </div>
      </div>

      <div className="bg-paper receipt-edge rounded-b-sm shadow-2xl px-6 py-6 sm:px-8 sm:py-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg text-charcoal">Your groups</h2>
        </div>

        <NewGroupForm />

        <div className="mt-6 divide-y divide-dashed divide-charcoal/15">
          {groupSummaries.length === 0 && (
            <p className="text-charcoal/50 text-sm py-6 text-center">
              No groups yet — create one above to add your first shared expense.
            </p>
          )}
          {groupSummaries.map((g) => (
            <Link
              key={g.id}
              href={`/groups/${g.id}`}
              className="flex items-center justify-between py-4 hover:bg-charcoal/[0.03] -mx-2 px-2 rounded-sm transition-colors"
            >
              <div>
                <div className="font-medium text-charcoal">{g.name}</div>
                <div className="text-xs text-charcoal/50 font-mono">
                  {g.memberCount} member{g.memberCount !== 1 ? "s" : ""}
                </div>
              </div>
              <div
                className={`font-mono text-sm font-semibold ${
                  g.myNetBalance > 0 ? "text-owed" : g.myNetBalance < 0 ? "text-owe" : "text-charcoal/40"
                }`}
              >
                {g.myNetBalance === 0
                  ? "settled"
                  : g.myNetBalance > 0
                  ? `+${formatMoney(g.myNetBalance)}`
                  : formatMoney(g.myNetBalance)}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
