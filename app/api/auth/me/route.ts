import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { findUserById } from "@/lib/db";

export async function GET() {
  const session = getCurrentUser();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const user = findUserById(session.userId);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
}
