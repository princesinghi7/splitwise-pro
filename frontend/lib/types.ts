export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
}

export interface GroupSummary {
  id: string;
  name: string;
  memberCount: number;
  myNetBalance: number;
  createdAt: string;
}

export interface GroupDetail {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  members: Member[];
}

export type SplitType = "equal" | "custom" | "percentage";

export interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  paidByName: string;
  createdBy: string;
  splitType: SplitType;
  splitAmong: { userId: string; name: string; amount: number }[];
  createdAt: string;
}

export interface Balance {
  userId: string;
  name: string;
  amount: number;
}

export interface Transaction {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
}

export interface Settlement {
  id: string;
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
  settledAt: string;
}
