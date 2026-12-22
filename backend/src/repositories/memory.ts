import { ConflictError } from "../errors";
import type { Expense, Group, Settlement, User } from "../types";
import type { Repositories } from "./types";

const clone = <T>(value: T): T => structuredClone(value);
const newestFirst = <T extends { createdAt?: string; settledAt?: string }>(a: T, b: T) =>
  (b.createdAt ?? b.settledAt ?? "").localeCompare(a.createdAt ?? a.settledAt ?? "");

/** Volatile in-process storage. Used by the test-suite and the USE_IN_MEMORY_DB dev mode. */
export function createMemoryRepositories(): Repositories {
  const users = new Map<string, User>();
  const groups = new Map<string, Group>();
  const expenses = new Map<string, Expense>();
  const settlements = new Map<string, Settlement>();

  return {
    users: {
      async create(user) {
        for (const existing of users.values()) {
          if (existing.email === user.email) throw new ConflictError("an account with that email already exists");
        }
        users.set(user.id, clone(user));
      },
      async findByEmail(email) {
        for (const u of users.values()) if (u.email === email) return clone(u);
        return null;
      },
      async findById(id) {
        const u = users.get(id);
        return u ? clone(u) : null;
      },
      async findByIds(ids) {
        return ids.flatMap((id) => (users.has(id) ? [clone(users.get(id) as User)] : []));
      },
    },

    groups: {
      async create(group) {
        groups.set(group.id, clone(group));
      },
      async findById(id) {
        const g = groups.get(id);
        return g ? clone(g) : null;
      },
      async findForUser(userId) {
        return [...groups.values()]
          .filter((g) => g.members.includes(userId))
          .sort(newestFirst)
          .map(clone);
      },
      async addMember(groupId, userId) {
        const g = groups.get(groupId);
        if (!g) return null;
        if (!g.members.includes(userId)) g.members.push(userId);
        return clone(g);
      },
    },

    expenses: {
      async create(expense) {
        expenses.set(expense.id, clone(expense));
      },
      async findById(id) {
        const e = expenses.get(id);
        return e ? clone(e) : null;
      },
      async findByGroup(groupId) {
        return [...expenses.values()].filter((e) => e.groupId === groupId).sort(newestFirst).map(clone);
      },
      async findByGroupIds(groupIds) {
        const wanted = new Set(groupIds);
        return [...expenses.values()].filter((e) => wanted.has(e.groupId)).map(clone);
      },
      async delete(id) {
        return expenses.delete(id);
      },
    },

    settlements: {
      async create(settlement) {
        settlements.set(settlement.id, clone(settlement));
      },
      async findById(id) {
        const s = settlements.get(id);
        return s ? clone(s) : null;
      },
      async findByGroup(groupId) {
        return [...settlements.values()].filter((s) => s.groupId === groupId).sort(newestFirst).map(clone);
      },
      async findByGroupIds(groupIds) {
        const wanted = new Set(groupIds);
        return [...settlements.values()].filter((s) => wanted.has(s.groupId)).map(clone);
      },
      async delete(id) {
        return settlements.delete(id);
      },
    },
  };
}
