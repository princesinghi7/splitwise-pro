import { randomUUID } from "node:crypto";
import { calculateSplit } from "../domain/splitCalculator";
import { HttpError } from "../errors";
import type { Repositories } from "../repositories/types";
import type { AuthUser, Expense, Group } from "../types";
import type { CreateExpenseInput } from "../validation/schemas";

export type ExpenseService = ReturnType<typeof createExpenseService>;

export function createExpenseService(repos: Repositories) {
  async function present(expenses: Expense[]) {
    const ids = [...new Set(expenses.flatMap((e) => [e.paidBy, ...e.splitAmong.map((s) => s.userId)]))];
    const names = new Map((await repos.users.findByIds(ids)).map((u) => [u.id, u.name]));
    const name = (id: string) => names.get(id) ?? "Unknown member";
    return expenses.map((e) => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      paidBy: e.paidBy,
      paidByName: name(e.paidBy),
      createdBy: e.createdBy ?? e.paidBy,
      splitType: e.splitType,
      splitAmong: e.splitAmong.map((s) => ({ userId: s.userId, name: name(s.userId), amount: s.amount })),
      createdAt: e.createdAt,
    }));
  }

  return {
    async list(group: Group) {
      return present(await repos.expenses.findByGroup(group.id));
    },

    async create(group: Group, actor: AuthUser, input: CreateExpenseInput) {
      const isMember = (id: string) => group.members.includes(id);
      if (!isMember(input.paidBy)) throw new HttpError(400, "paidBy must be a member of this group");
      if (!input.participantIds.every(isMember)) {
        throw new HttpError(400, "every participant must be a member of this group");
      }

      const splitAmong = calculateSplit({
        splitType: input.splitType,
        totalAmount: input.amount,
        participantIds: input.participantIds,
        customAmounts: input.customAmounts,
        percentages: input.percentages,
      });

      const expense: Expense = {
        id: randomUUID(),
        groupId: group.id,
        paidBy: input.paidBy,
        createdBy: actor.id,
        amount: input.amount,
        description: input.description,
        splitType: input.splitType,
        splitAmong,
        createdAt: new Date().toISOString(),
      };
      await repos.expenses.create(expense);
      return (await present([expense]))[0];
    },

    async remove(group: Group, actor: AuthUser, expenseId: string) {
      const expense = await repos.expenses.findById(expenseId);
      if (!expense || expense.groupId !== group.id) throw new HttpError(404, "expense not found");
      const owner = expense.createdBy ?? expense.paidBy;
      if (actor.id !== owner && actor.id !== expense.paidBy) {
        throw new HttpError(403, "only the person who added or paid for an expense can delete it");
      }
      await repos.expenses.delete(expenseId);
    },
  };
}
