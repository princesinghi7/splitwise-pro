import { Schema, model } from "mongoose";
import type { Expense, Group, Settlement, User } from "../types";

// Collection names (users, groups, expenses, settlements) and field names are
// unchanged from v1, so existing data keeps working.

const userSchema = new Schema<User>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: String, required: true },
});

const groupSchema = new Schema<Group>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  members: { type: [String], required: true, index: true },
  createdBy: { type: String, required: true },
  createdAt: { type: String, required: true },
});

const expenseSchema = new Schema<Expense>({
  id: { type: String, required: true, unique: true },
  groupId: { type: String, required: true },
  paidBy: { type: String, required: true },
  createdBy: { type: String },
  amount: { type: Number, required: true },
  description: { type: String, required: true },
  splitType: { type: String, enum: ["equal", "custom", "percentage"], required: true },
  splitAmong: [{ _id: false, userId: { type: String, required: true }, amount: { type: Number, required: true } }],
  createdAt: { type: String, required: true },
});
expenseSchema.index({ groupId: 1, createdAt: -1 });

const settlementSchema = new Schema<Settlement>({
  id: { type: String, required: true, unique: true },
  groupId: { type: String, required: true },
  from: { type: String, required: true },
  to: { type: String, required: true },
  amount: { type: Number, required: true },
  settledAt: { type: String, required: true },
});
settlementSchema.index({ groupId: 1, settledAt: -1 });

export const UserModel = model<User>("User", userSchema);
export const GroupModel = model<Group>("Group", groupSchema);
export const ExpenseModel = model<Expense>("Expense", expenseSchema);
export const SettlementModel = model<Settlement>("Settlement", settlementSchema);
