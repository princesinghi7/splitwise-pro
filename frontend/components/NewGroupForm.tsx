"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import type { GroupSummary } from "@/lib/types";
import { ErrorNote, inputClass, primaryButton } from "./ui";

export default function NewGroupForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { group } = await api<{ group: GroupSummary }>("/groups", { method: "POST", body: { name } });
      router.push(`/groups/${group.id}`);
    } catch (err) {
      setError(errorMessage(err, "Could not create group"));
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className={`text-sm px-4 py-2 ${primaryButton}`}>
        + New group
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-start flex-wrap">
      <input
        autoFocus
        aria-label="Group name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Goa Trip 2026"
        maxLength={80}
        required
        className={`${inputClass} flex-1 min-w-[180px]`}
      />
      <button type="submit" disabled={loading} className={`text-sm px-4 py-2 ${primaryButton}`}>
        {loading ? "Creating…" : "Create"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-sm font-medium text-charcoal/60 px-3 py-2">
        Cancel
      </button>
      <ErrorNote className="w-full">{error}</ErrorNote>
    </form>
  );
}
