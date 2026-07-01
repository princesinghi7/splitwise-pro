import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { findGroupById, findUserById } from "@/lib/db";
import Header from "@/components/Header";
import GroupClient from "@/components/GroupClient";

export default async function GroupPage({ params }: { params: { id: string } }) {
  const session = getCurrentUser();
  if (!session) redirect("/login");

  const user = findUserById(session.userId);
  if (!user) redirect("/login");

  const group = findGroupById(params.id);
  if (!group) notFound();
  if (!group.members.includes(session.userId)) {
    redirect("/dashboard");
  }

  const members = group.members
    .map((id) => findUserById(id))
    .filter(Boolean)
    .map((m) => ({ id: m!.id, name: m!.name, email: m!.email }));

  return (
    <main className="min-h-screen px-6 py-10 max-w-4xl mx-auto">
      <Header userName={user.name} />
      <GroupClient
        groupId={group.id}
        groupName={group.name}
        currentUserId={session.userId}
        initialMembers={members}
      />
    </main>
  );
}
