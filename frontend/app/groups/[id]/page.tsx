"use client";

import { useParams } from "next/navigation";
import { useRequireUser } from "@/lib/auth-context";
import GroupClient from "@/components/GroupClient";
import Header from "@/components/Header";
import { FullPageMessage } from "@/components/ui";

export default function GroupPage() {
  const params = useParams<{ id: string }>();
  const { user, ready } = useRequireUser();

  if (!ready || !user) return <FullPageMessage>Loading…</FullPageMessage>;

  return (
    <main className="min-h-screen px-6 pt-10 pb-10 max-w-6xl mx-auto flex flex-col">
      <Header />
      <GroupClient groupId={params.id} currentUserId={user.id} />
    </main>
  );
}
