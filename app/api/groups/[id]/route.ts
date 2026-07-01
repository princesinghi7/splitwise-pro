import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, findUserById } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const group = findGroupById(params.id);
  if (!group) return NextResponse.json({ error: "group not found" }, { status: 404 });
  if (!group.members.includes(session.userId)) {
    return NextResponse.json({ error: "you are not a member of this group" }, { status: 403 });
  }

  const members = group.members
    .map((id) => findUserById(id))
    .filter(Boolean)
    .map((u) => ({ id: u!.id, name: u!.name, email: u!.email }));

  return NextResponse.json({ group: { id: group.id, name: group.name, createdBy: group.createdBy, members } });
}
