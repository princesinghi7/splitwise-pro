import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getCurrentUser } from "@/lib/auth";
import { createGroup, findGroupsForUser, findExpensesForGroup, findSettlementsForGroup, findUserById } from "@/lib/db";
import { calculateGroupBalances } from "@/lib/balances";

export async function GET() {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const groups = findGroupsForUser(session.userId);

  // Include an at-a-glance "you owe / you're owed" figure per group,
  // used by the dashboard.
  const withSummary = groups.map((g) => {
    const members = g.members.map((id) => findUserById(id)).filter(Boolean) as NonNullable<
      ReturnType<typeof findUserById>
    >[];
    const balances = calculateGroupBalances(
      members,
      findExpensesForGroup(g.id),
      findSettlementsForGroup(g.id)
    );
    const mine = balances.find((b) => b.userId === session.userId);
    return {
      id: g.id,
      name: g.name,
      memberCount: g.members.length,
      myNetBalance: mine?.amount ?? 0,
    };
  });

  return NextResponse.json({ groups: withSummary });
}

export async function POST(req: NextRequest) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { name } = await req.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "group name is required" }, { status: 400 });
  }

  const group = {
    id: uuidv4(),
    name,
    members: [session.userId],
    createdBy: session.userId,
    createdAt: new Date().toISOString(),
  };
  createGroup(group);

  return NextResponse.json({ group });
}
