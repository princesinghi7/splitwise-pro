import fs from "fs";
import path from "path";

/**
 * Local, file-backed JSON "database".
 *
 * This stands in for MongoDB Atlas so the project runs anywhere without
 * external infra. The document shapes below are deliberately identical
 * to the MongoDB collections in the spec (Users / Groups / Expenses /
 * Settlements), so swapping this module for a real `mongoose` layer
 * later is a matter of re-implementing these same functions against
 * real collections — the API routes and frontend never need to change.
 *
 * NOTE: this is fine for local dev / a portfolio demo. It is NOT safe
 * for a real multi-user production deployment (no real concurrency
 * control, and serverless platforms like Vercel have ephemeral/read-only
 * filesystems). For an actual deployment, point this at MongoDB Atlas.
 */

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  members: string[]; // user ids
  createdBy: string;
  createdAt: string;
}

export type SplitType = "equal" | "custom" | "percentage";

export interface ExpenseSplit {
  userId: string;
  amount: number; // integer minor units owed by this user for this expense
}

export interface Expense {
  id: string;
  groupId: string;
  paidBy: string;
  amount: number; // integer minor units
  description: string;
  splitType: SplitType;
  splitAmong: ExpenseSplit[];
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  from: string;
  to: string;
  amount: number;
  settledAt: string;
}

interface DbShape {
  users: User[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
}

const DB_PATH = path.join(process.cwd(), "data", "db.json");

function ensureDb(): void {
  if (!fs.existsSync(DB_PATH)) {
    const empty: DbShape = { users: [], groups: [], expenses: [], settlements: [] };
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
  }
}

function readDb(): DbShape {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeDb(db: DbShape): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// ---------- Users ----------

export function createUser(user: User): void {
  const db = readDb();
  db.users.push(user);
  writeDb(db);
}

export function findUserByEmail(email: string): User | undefined {
  const db = readDb();
  return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function findUserById(id: string): User | undefined {
  const db = readDb();
  return db.users.find((u) => u.id === id);
}

// ---------- Groups ----------

export function createGroup(group: Group): void {
  const db = readDb();
  db.groups.push(group);
  writeDb(db);
}

export function findGroupById(id: string): Group | undefined {
  const db = readDb();
  return db.groups.find((g) => g.id === id);
}

export function findGroupsForUser(userId: string): Group[] {
  const db = readDb();
  return db.groups.filter((g) => g.members.includes(userId));
}

export function addMemberToGroup(groupId: string, userId: string): Group | undefined {
  const db = readDb();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return undefined;
  if (!group.members.includes(userId)) {
    group.members.push(userId);
  }
  writeDb(db);
  return group;
}

// ---------- Expenses ----------

export function createExpense(expense: Expense): void {
  const db = readDb();
  db.expenses.push(expense);
  writeDb(db);
}

export function findExpensesForGroup(groupId: string): Expense[] {
  const db = readDb();
  return db.expenses
    .filter((e) => e.groupId === groupId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ---------- Settlements ----------

export function createSettlement(settlement: Settlement): void {
  const db = readDb();
  db.settlements.push(settlement);
  writeDb(db);
}

export function findSettlementsForGroup(groupId: string): Settlement[] {
  const db = readDb();
  return db.settlements
    .filter((s) => s.groupId === groupId)
    .sort((a, b) => new Date(b.settledAt).getTime() - new Date(a.settledAt).getTime());
}
