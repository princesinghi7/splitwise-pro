import { randomUUID } from "node:crypto";
import { calculateGroupBalances } from "../domain/balances";
import { HttpError } from "../errors";
import type { Repositories } from "../repositories/types";
import type { AuthUser, Group, User } from "../types";

export type GroupService = ReturnType<typeof createGroupService>;

export interface MemberView {
  id: string;
  name: string;
  email: string;
}

const toMember = (u: User): MemberView => ({ id: u.id, name: u.name, email: u.email });

export function createGroupService(repos: Repositories) {
  /** 404 for both "missing" and "not a member" so group ids cannot be probed. */
  async function requireMemberGroup(groupId: string, userId: string): Promise<Group> {
    const group = await repos.groups.findById(groupId);
    if (!group || !group.members.includes(userId)) throw new HttpError(404, "group not found");
    return group;
  }

  async function loadMembers(group: Group): Promise<MemberView[]> {
    return (await repos.users.findByIds(group.members)).map(toMember);
  }

  return {
    requireMemberGroup,
    loadMembers,

    async createGroup(actor: AuthUser, name: string) {
      const group: Group = {
        id: randomUUID(),
        name,
        members: [actor.id],
        createdBy: actor.id,
        createdAt: new Date().toISOString(),
      };
      await repos.groups.create(group);
      return { id: group.id, name: group.name, memberCount: 1, myNetBalance: 0, createdAt: group.createdAt };
    },

    /** Groups for the dashboard, each with the caller's net balance. Uses batched queries (no N+1). */
    async listForUser(actor: AuthUser) {
      const groups = await repos.groups.findForUser(actor.id);
      if (groups.length === 0) return [];
      const groupIds = groups.map((g) => g.id);
      const memberIds = [...new Set(groups.flatMap((g) => g.members))];

      const [users, expenses, settlements] = await Promise.all([
        repos.users.findByIds(memberIds),
        repos.expenses.findByGroupIds(groupIds),
        repos.settlements.findByGroupIds(groupIds),
      ]);
      const userById = new Map(users.map((u) => [u.id, u]));

      return groups.map((g) => {
        const members = g.members.flatMap((id) => {
          const u = userById.get(id);
          return u ? [{ id: u.id, name: u.name }] : [];
        });
        const balances = calculateGroupBalances(
          members,
          expenses.filter((e) => e.groupId === g.id),
          settlements.filter((s) => s.groupId === g.id)
        );
        const mine = balances.find((b) => b.userId === actor.id)?.amount ?? 0;
        return { id: g.id, name: g.name, memberCount: g.members.length, myNetBalance: mine, createdAt: g.createdAt };
      });
    },

    async getGroup(actor: AuthUser, groupId: string) {
      const group = await requireMemberGroup(groupId, actor.id);
      return {
        id: group.id,
        name: group.name,
        createdBy: group.createdBy,
        createdAt: group.createdAt,
        members: await loadMembers(group),
      };
    },

    async addMemberByEmail(actor: AuthUser, groupId: string, email: string) {
      const group = await requireMemberGroup(groupId, actor.id);
      const user = await repos.users.findByEmail(email);
      if (!user) throw new HttpError(404, "no account found with that email");
      if (group.members.includes(user.id)) throw new HttpError(409, "that person is already in this group");
      const updated = await repos.groups.addMember(groupId, user.id);
      if (!updated) throw new HttpError(404, "group not found");
      return { member: toMember(user) };
    },
  };
}
