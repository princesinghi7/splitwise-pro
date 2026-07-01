import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, createSettlement, findSettlementsForGroup } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  return NextResponse.json({ settlements: findSettlementsForGroup(params.id) });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const { from, to, amount } = await req.json();
  if (!from || !to || !amount || amount <= 0) {
    return NextResponse.json({ error: "from, to, and a positive amount are required" }, { status: 400 });
  }
  if (!group.members.includes(from) || !group.members.includes(to)) {
    return NextResponse.json({ error: "from/to must be members of this group" }, { status: 400 });
  }

  const settlement = {
    id: uuidv4(),
    groupId: params.id,
    from,
    to,
    amount,
    settledAt: new Date().toISOString(),
  };
  createSettlement(settlement);

  return NextResponse.json({ settlement });
}
