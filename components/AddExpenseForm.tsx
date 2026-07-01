"use client";

import { useState } from "react";
import { toMinorUnits } from "@/lib/money";

interface Member {
  id: string;
  name: string;
  email: string;
}

export default function AddExpenseForm({
  groupId,
  members,
  currentUserId,
  onAdded,
  onClose,
}: {
  groupId: string;
  members: Member[];
  currentUserId: string;
  onAdded: () => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitType, setSplitType] = useState<"equal" | "custom" | "percentage">("equal");
  const [participantIds, setParticipantIds] = useState<string[]>(members.map((m) => m.id));
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggleParticipant(id: string) {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const totalMinor = toMinorUnits(parseFloat(amount || "0"));
    if (!totalMinor || totalMinor <= 0) {
      setError("enter a valid amount");
      return;
    }
    if (participantIds.length === 0) {
      setError("select at least one participant");
      return;
    }

    let body: any = {
      amount: totalMinor,
      description,
      paidBy,
      splitType,
      participantIds,
    };

    if (splitType === "custom") {
      const custom: Record<string, number> = {};
      for (const id of participantIds) {
        custom[id] = toMinorUnits(parseFloat(customAmounts[id] || "0"));
      }
      body.customAmounts = custom;
    }
    if (splitType === "percentage") {
      const pct: Record<string, number> = {};
      for (const id of participantIds) {
        pct[id] = parseFloat(percentages[id] || "0");
      }
      body.percentages = pct;
    }

    setLoading(true);
    const res = await fetch(`/api/groups/${groupId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "could not add expense");
      setLoading(false);
      return;
    }
    setLoading(false);
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white/50 border border-charcoal/10 rounded-sm p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-charcoal">Add expense</h3>
        <button type="button" onClick={onClose} className="text-xs text-charcoal/50">
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
            Amount
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/70 focus:outline-none focus:ring-2 focus:ring-owed"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
            Paid by
          </label>
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/70 focus:outline-none focus:ring-2 focus:ring-owed"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1">
          Description
        </label>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/70 focus:outline-none focus:ring-2 focus:ring-owed"
          placeholder="Dinner at the beach shack"
        />
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-2">
          Split
        </label>
        <div className="flex gap-2 mb-3">
          {(["equal", "custom", "percentage"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSplitType(t)}
              className={`text-xs font-mono uppercase px-3 py-1.5 rounded-sm border transition-colors ${
                splitType === t
                  ? "bg-ink text-paper border-ink"
                  : "border-charcoal/20 text-charcoal/60 hover:bg-charcoal/5"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={participantIds.includes(m.id)}
                onChange={() => toggleParticipant(m.id)}
                className="accent-owed"
              />
              <span className="text-sm text-charcoal flex-1">{m.name}</span>
              {splitType === "custom" && participantIds.includes(m.id) && (
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={customAmounts[m.id] || ""}
                  onChange={(e) =>
                    setCustomAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))
                  }
                  className="w-24 border border-charcoal/20 rounded-sm px-2 py-1 text-sm bg-white/70"
                />
              )}
              {splitType === "percentage" && participantIds.includes(m.id) && (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={percentages[m.id] || ""}
                    onChange={(e) =>
                      setPercentages((prev) => ({ ...prev, [m.id]: e.target.value }))
                    }
                    className="w-16 border border-charcoal/20 rounded-sm px-2 py-1 text-sm bg-white/70"
                  />
                  <span className="text-xs text-charcoal/50">%</span>
                </div>
              )}
            </div>
          ))}
        </div>
        {splitType === "custom" && (
          <p className="text-xs text-charcoal/50 mt-2">Custom amounts must add up to the total exactly.</p>
        )}
        {splitType === "percentage" && (
          <p className="text-xs text-charcoal/50 mt-2">Percentages must add up to 100.</p>
        )}
      </div>

      {error && <p className="text-owe text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-ink text-paper font-medium px-6 py-3 rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50"
      >
        {loading ? "Saving…" : "Save expense"}
      </button>
    </form>
  );
}
