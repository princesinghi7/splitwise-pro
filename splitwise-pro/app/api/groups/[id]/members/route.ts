import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, findUserByEmail, addMemberToGroup } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "email is required" }, { status: 400 });

  const user = findUserByEmail(email);
  if (!user) {
    return NextResponse.json(
      { error: "no account found with that email — they need to register first" },
      { status: 404 }
    );
  }

  const updated = addMemberToGroup(params.id, user.id);
  return NextResponse.json({ group: updated });
}
