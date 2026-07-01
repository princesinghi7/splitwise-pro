"use client";

import { useState } from "react";

export default function AddMemberForm({
  groupId,
  onAdded,
}: {
  groupId: string;
  onAdded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(`/api/groups/${groupId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "could not add member");
      setLoading(false);
      return;
    }
    setEmail("");
    setOpen(false);
    setLoading(false);
    onAdded();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs font-mono uppercase tracking-wide text-owed hover:text-owed/70 transition-colors"
      >
        + Add member
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 flex-wrap items-start mt-2">
      <input
        autoFocus
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="friend@example.com"
        required
        className="border border-charcoal/20 rounded-sm px-3 py-1.5 text-sm bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed flex-1 min-w-[180px]"
      />
      <button
        type="submit"
        disabled={loading}
        className="text-sm font-medium bg-ink text-paper px-3 py-1.5 rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50"
      >
        {loading ? "Adding…" : "Add"}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-sm text-charcoal/60 px-2 py-1.5"
      >
        Cancel
      </button>
      {error && <p className="text-owe text-xs w-full">{error}</p>}
    </form>
  );
}
