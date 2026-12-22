import { z } from "zod";
import { MAX_AMOUNT_MINOR, MAX_PARTICIPANTS } from "../constants";

const id = z.string().trim().min(1).max(64);
const email = z.string().trim().toLowerCase().email("must be a valid email address").max(254);
const amount = z
  .number({ invalid_type_error: "must be a number" })
  .int("must be a whole number of minor units (paise)")
  .positive("must be greater than zero")
  .max(MAX_AMOUNT_MINOR, "is too large");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "is required").max(60),
  email,
  // bcrypt only uses the first 72 bytes, so longer passwords add no security.
  password: z.string().min(8, "must be at least 8 characters").max(72, "must be at most 72 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "is required").max(254),
  password: z.string().min(1, "is required").max(200),
});

export const createGroupSchema = z.object({ name: z.string().trim().min(1, "is required").max(80) });

export const addMemberSchema = z.object({ email });

export const createExpenseSchema = z.object({
  amount,
  description: z.string().trim().min(1, "is required").max(140),
  paidBy: id,
  splitType: z.enum(["equal", "custom", "percentage"]),
  participantIds: z.array(id).min(1, "select at least one participant").max(MAX_PARTICIPANTS),
  customAmounts: z.record(id, z.number()).optional(),
  percentages: z.record(id, z.number()).optional(),
});

export const createSettlementSchema = z.object({ from: id, to: id, amount });

export const groupParams = z.object({ id });
export const expenseParams = z.object({ id, expenseId: id });
export const settlementParams = z.object({ id, settlementId: id });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
