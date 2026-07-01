import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, findExpensesForGroup, findSettlementsForGroup, findUserById } from "@/lib/db";
import { calculateGroupBalances } from "@/lib/balances";
import { settleDebts } from "@/lib/settleDebts";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const members = group.members.map((id) => findUserById(id)).filter(Boolean) as NonNullable<
    ReturnType<typeof findUserById>
  >[];

  const balances = calculateGroupBalances(
    members,
    findExpensesForGroup(params.id),
    findSettlementsForGroup(params.id)
  );

  try {
    const transactions = settleDebts(balances);
    return NextResponse.json({ transactions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
