export interface User {
  id: string;
  name: string;
  email: string; // always stored lower-case
  passwordHash: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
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
  createdBy?: string; // absent on legacy documents; falls back to paidBy
  amount: number; // integer minor units
  description: string;
  splitType: SplitType;
  splitAmong: ExpenseSplit[];
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  from: string; // payer
  to: string; // receiver
  amount: number; // integer minor units
  settledAt: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
