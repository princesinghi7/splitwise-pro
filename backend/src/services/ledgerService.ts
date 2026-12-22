import { calculateGroupBalances } from "../domain/balances";
import { settleDebts } from "../domain/settleDebts";
import type { Repositories } from "../repositories/types";
import type { Group } from "../types";

export type LedgerService = ReturnType<typeof createLedgerService>;

export function createLedgerService(repos: Repositories) {
  async function balances(group: Group) {
    const [members, expenses, settlements] = await Promise.all([
      repos.users.findByIds(group.members),
      repos.expenses.findByGroup(group.id),
      repos.settlements.findByGroup(group.id),
    ]);
    return calculateGroupBalances(
      members.map((m) => ({ id: m.id, name: m.name })),
      expenses,
      settlements
    );
  }

  return {
    balances,
    /** Suggested payments that would bring every balance to zero. */
    async suggestedSettlements(group: Group) {
      return settleDebts(await balances(group));
    },
  };
}
