"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewGroupForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "could not create group");
      setLoading(false);
      return;
    }
    setName("");
    setOpen(false);
    setLoading(false);
    router.push(`/groups/${data.group.id}`);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-sm font-medium bg-ink text-paper px-4 py-2 rounded-sm hover:bg-ink-light transition-colors"
      >
        + New group
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-start flex-wrap">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Goa Trip 2026"
        className="border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed flex-1 min-w-[180px]"
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="text-sm font-medium bg-ink text-paper px-4 py-2 rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50"
      >
        {loading ? "Creating…" : "Create"}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-sm font-medium text-charcoal/60 px-3 py-2"
      >
        Cancel
      </button>
      {error && <p className="text-owe text-sm w-full">{error}</p>}
    </form>
  );
}
