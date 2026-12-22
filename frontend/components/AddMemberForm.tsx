"use client";

import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";
import { ErrorNote, inputClass, primaryButton } from "./ui";

export default function AddMemberForm({ groupId, onAdded }: { groupId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api(`/groups/${groupId}/members`, { method: "POST", body: { email } });
      setEmail("");
      setOpen(false);
      onAdded();
    } catch (err) {
      setError(errorMessage(err, "Could not add member"));
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs font-mono uppercase tracking-wide text-stamp hover:text-stamp/70 transition-colors">
        + Add member
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 flex-wrap items-start mt-2 bg-paper rounded-sm p-3">
      <input
        autoFocus
        type="email"
        aria-label="Member email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="friend@example.com (must have an account)"
        required
        className={`${inputClass} text-sm py-1.5 flex-1 min-w-[220px]`}
      />
      <button type="submit" disabled={loading} className={`text-sm px-3 py-1.5 ${primaryButton}`}>
        {loading ? "Adding…" : "Add"}
      </button>
      <button type="button" onClick={() => { setOpen(false); setError(""); }} className="text-sm text-charcoal/60 px-2 py-1.5">
        Cancel
      </button>
      <ErrorNote className="w-full !text-xs">{error}</ErrorNote>
    </form>
  );
}
