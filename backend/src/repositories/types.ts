import type { Expense, Group, Settlement, User } from "../types";

export interface UserRepository {
  /** Throws ConflictError if the email is already registered. */
  create(user: User): Promise<void>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  findByIds(ids: string[]): Promise<User[]>;
}

export interface GroupRepository {
  create(group: Group): Promise<void>;
  findById(id: string): Promise<Group | null>;
  findForUser(userId: string): Promise<Group[]>;
  /** Idempotent. Returns the updated group, or null if it does not exist. */
  addMember(groupId: string, userId: string): Promise<Group | null>;
}

export interface ExpenseRepository {
  create(expense: Expense): Promise<void>;
  findById(id: string): Promise<Expense | null>;
  /** Newest first. */
  findByGroup(groupId: string): Promise<Expense[]>;
  findByGroupIds(groupIds: string[]): Promise<Expense[]>;
  delete(id: string): Promise<boolean>;
}

export interface SettlementRepository {
  create(settlement: Settlement): Promise<void>;
  findById(id: string): Promise<Settlement | null>;
  /** Newest first. */
  findByGroup(groupId: string): Promise<Settlement[]>;
  findByGroupIds(groupIds: string[]): Promise<Settlement[]>;
  delete(id: string): Promise<boolean>;
}

export interface Repositories {
  users: UserRepository;
  groups: GroupRepository;
  expenses: ExpenseRepository;
  settlements: SettlementRepository;
}
