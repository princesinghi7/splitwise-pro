"use client";

import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatMoney, MAX_AMOUNT_MINOR, parseMoneyToMinor, parsePercentToBps } from "@/lib/money";
import type { Member, SplitType } from "@/lib/types";
import { ErrorNote, inputClass, labelClass, primaryButton } from "./ui";

interface Props {
  groupId: string;
  members: Member[];
  currentUserId: string;
  onAdded: () => void;
  onClose: () => void;
}

export default function AddExpenseForm({ groupId, members, currentUserId, onAdded, onClose }: Props) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [participantIds, setParticipantIds] = useState<string[]>(members.map((m) => m.id));
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const totalMinor = parseMoneyToMinor(amount);
  const selected = members.filter((m) => participantIds.includes(m.id));

  // Live running totals so the user can see what is left to allocate.
  const customSum = selected.reduce((acc, m) => acc + (parseMoneyToMinor(customAmounts[m.id] ?? "") ?? 0), 0);
  const percentSum = selected.reduce((acc, m) => acc + (parsePercentToBps(percentages[m.id] ?? "") ?? 0), 0);

  function toggleParticipant(id: string) {
    setParticipantIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (totalMinor === null || totalMinor <= 0) return setError("Enter a valid amount, like 450 or 450.50");
    if (totalMinor > MAX_AMOUNT_MINOR) return setError("That amount is too large (maximum ₹1,00,00,000)");
    if (!description.trim()) return setError("Add a short description");
    if (participantIds.length === 0) return setError("Select at least one participant");

    const body: Record<string, unknown> = {
      amount: totalMinor,
      description: description.trim(),
      paidBy,
      splitType,
      participantIds,
    };

    if (splitType === "custom") {
      const custom: Record<string, number> = {};
      for (const m of selected) {
        const raw = (customAmounts[m.id] ?? "").trim();
        const minor = raw === "" ? 0 : parseMoneyToMinor(raw);
        if (minor === null) return setError(`Invalid amount for ${m.name}`);
        custom[m.id] = minor;
      }
      if (customSum !== totalMinor) {
        return setError(`Custom amounts add up to ${formatMoney(customSum)} but the total is ${formatMoney(totalMinor)}`);
      }
      body.customAmounts = custom;
    }

    if (splitType === "percentage") {
      const pct: Record<string, number> = {};
      for (const m of selected) {
        const raw = (percentages[m.id] ?? "").trim();
        const bps = raw === "" ? 0 : parsePercentToBps(raw);
        if (bps === null) return setError(`Invalid percentage for ${m.name} (0–100, up to 2 decimals)`);
        pct[m.id] = bps / 100;
      }
      if (percentSum !== 10_000) return setError(`Percentages add up to ${percentSum / 100}% — they must total exactly 100%`);
      body.percentages = pct;
    }

    setLoading(true);
    try {
      await api(`/groups/${groupId}/expenses`, { method: "POST", body });
      onAdded();
    } catch (err) {
      setError(errorMessage(err, "Could not add expense"));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white/50 border border-charcoal/10 rounded-sm p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-charcoal">Add expense</h3>
        <button type="button" onClick={onClose} className="text-xs text-charcoal/50 hover:text-charcoal">Cancel</button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="exp-amount" className={labelClass}>Amount (₹)</label>
          <input id="exp-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder="0.00" className={inputClass} />
        </div>
        <div>
          <label htmlFor="exp-paidby" className={labelClass}>Paid by</label>
          <select id="exp-paidby" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className={inputClass}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}{m.id === currentUserId ? " (you)" : ""}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="exp-desc" className={labelClass}>Description</label>
        <input id="exp-desc" value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={140} placeholder="Dinner at the beach shack" className={inputClass} />
      </div>

      <fieldset>
        <legend className={`${labelClass} mb-2`}>Split</legend>
        <div className="flex gap-2 mb-3" role="group" aria-label="Split type">
          {(["equal", "custom", "percentage"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={splitType === t}
              onClick={() => setSplitType(t)}
              className={`text-xs font-mono uppercase px-3 py-1.5 rounded-sm border transition-colors ${
                splitType === t ? "bg-ink text-paper border-ink" : "border-charcoal/20 text-charcoal/60 hover:bg-charcoal/5"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {members.map((m) => {
            const included = participantIds.includes(m.id);
            return (
              <div key={m.id} className="flex items-center gap-3">
                <input id={`p-${m.id}`} type="checkbox" checked={included} onChange={() => toggleParticipant(m.id)} className="accent-owed" />
                <label htmlFor={`p-${m.id}`} className="text-sm text-charcoal flex-1">{m.name}</label>
                {splitType === "custom" && included && (
                  <input
                    aria-label={`Amount for ${m.name}`}
                    inputMode="decimal"
                    placeholder="0.00"
                    value={customAmounts[m.id] ?? ""}
                    onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    className="w-24 border border-charcoal/20 rounded-sm px-2 py-1 text-sm bg-white/70"
                  />
                )}
                {splitType === "percentage" && included && (
                  <div className="flex items-center gap-1">
                    <input
                      aria-label={`Percentage for ${m.name}`}
                      inputMode="decimal"
                      placeholder="0"
                      value={percentages[m.id] ?? ""}
                      onChange={(e) => setPercentages((prev) => ({ ...prev, [m.id]: e.target.value }))}
                      className="w-16 border border-charcoal/20 rounded-sm px-2 py-1 text-sm bg-white/70"
                    />
                    <span className="text-xs text-charcoal/50">%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {splitType === "equal" && selected.length > 0 && totalMinor !== null && totalMinor > 0 && (
          <p className="text-xs text-charcoal/50 mt-2 font-mono">
            ≈ {formatMoney(Math.floor(totalMinor / selected.length))} each (any extra paisa goes to the first people)
          </p>
        )}
        {splitType === "custom" && (
          <p className={`text-xs mt-2 font-mono ${totalMinor !== null && customSum === totalMinor ? "text-owed" : "text-charcoal/50"}`}>
            Allocated {formatMoney(customSum)} of {totalMinor !== null ? formatMoney(totalMinor) : "—"}
            {totalMinor !== null && customSum !== totalMinor ? ` · ${formatMoney(totalMinor - customSum)} remaining` : " ✓"}
          </p>
        )}
        {splitType === "percentage" && (
          <p className={`text-xs mt-2 font-mono ${percentSum === 10_000 ? "text-owed" : "text-charcoal/50"}`}>
            Total {percentSum / 100}% of 100%{percentSum === 10_000 ? " ✓" : ""}
          </p>
        )}
      </fieldset>

      <ErrorNote>{error}</ErrorNote>

      <button type="submit" disabled={loading} className={`w-full px-6 py-3 ${primaryButton}`}>
        {loading ? "Saving…" : "Save expense"}
      </button>
    </form>
  );
}
