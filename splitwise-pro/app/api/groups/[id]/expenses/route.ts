import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, createExpense, findExpensesForGroup, findUserById } from "@/lib/db";
import { calculateSplit } from "@/lib/splitCalculator";
import { SplitType } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const expenses = findExpensesForGroup(params.id).map((e) => ({
    ...e,
    paidByName: findUserById(e.paidBy)?.name ?? "Unknown",
  }));

  return NextResponse.json({ expenses });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const body = await req.json();
  const {
    amount, // integer minor units, required
    description,
    paidBy,
    splitType,
    participantIds,
    customAmounts,
    percentages,
  }: {
    amount: number;
    description: string;
    paidBy: string;
    splitType: SplitType;
    participantIds: string[];
    customAmounts?: Record<string, number>;
    percentages?: Record<string, number>;
  } = body;

  if (!amount || amount <= 0 || !Number.isInteger(amount)) {
    return NextResponse.json(
      { error: "amount must be a positive integer (minor units, e.g. paise/cents)" },
      { status: 400 }
    );
  }
  if (!description) return NextResponse.json({ error: "description is required" }, { status: 400 });
  if (!paidBy || !group.members.includes(paidBy)) {
    return NextResponse.json({ error: "paidBy must be a member of this group" }, { status: 400 });
  }
  if (!participantIds || participantIds.length === 0) {
    return NextResponse.json({ error: "at least one participant is required" }, { status: 400 });
  }
  for (const pid of participantIds) {
    if (!group.members.includes(pid)) {
      return NextResponse.json({ error: `${pid} is not a member of this group` }, { status: 400 });
    }
  }

  let splitAmong;
  try {
    splitAmong = calculateSplit(splitType, amount, participantIds, customAmounts, percentages);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  const expense = {
    id: uuidv4(),
    groupId: params.id,
    paidBy,
    amount,
    description,
    splitType,
    splitAmong,
    createdAt: new Date().toISOString(),
  };
  createExpense(expense);

  return NextResponse.json({ expense });
}
