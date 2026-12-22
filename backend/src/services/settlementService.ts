import { randomUUID } from "node:crypto";
import { HttpError } from "../errors";
import type { Repositories } from "../repositories/types";
import type { AuthUser, Group, Settlement } from "../types";
import type { CreateSettlementInput } from "../validation/schemas";

export type SettlementService = ReturnType<typeof createSettlementService>;

export function createSettlementService(repos: Repositories) {
  async function present(settlements: Settlement[]) {
    const ids = [...new Set(settlements.flatMap((s) => [s.from, s.to]))];
    const names = new Map((await repos.users.findByIds(ids)).map((u) => [u.id, u.name]));
    return settlements.map((s) => ({
      id: s.id,
      from: s.from,
      fromName: names.get(s.from) ?? "Unknown member",
      to: s.to,
      toName: names.get(s.to) ?? "Unknown member",
      amount: s.amount,
      settledAt: s.settledAt,
    }));
  }

  return {
    async list(group: Group) {
      return present(await repos.settlements.findByGroup(group.id));
    },

    /** Records a real-world payment. Only the payer or the receiver may record it. */
    async record(group: Group, actor: AuthUser, input: CreateSettlementInput) {
      if (input.from === input.to) throw new HttpError(400, "payer and receiver must be different people");
      if (!group.members.includes(input.from) || !group.members.includes(input.to)) {
        throw new HttpError(400, "both people must be members of this group");
      }
      if (actor.id !== input.from && actor.id !== input.to) {
        throw new HttpError(403, "only the person paying or the person receiving can record this payment");
      }
      const settlement: Settlement = {
        id: randomUUID(),
        groupId: group.id,
        from: input.from,
        to: input.to,
        amount: input.amount,
        settledAt: new Date().toISOString(),
      };
      await repos.settlements.create(settlement);
      return (await present([settlement]))[0];
    },

    async remove(group: Group, actor: AuthUser, settlementId: string) {
      const settlement = await repos.settlements.findById(settlementId);
      if (!settlement || settlement.groupId !== group.id) throw new HttpError(404, "payment not found");
      if (actor.id !== settlement.from && actor.id !== settlement.to) {
        throw new HttpError(403, "only the person who paid or received can undo this payment");
      }
      await repos.settlements.delete(settlementId);
    },
  };
}
