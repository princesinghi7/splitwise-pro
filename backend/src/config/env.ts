import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false"])
  .default("false")
  .transform((v) => v === "true");

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    MONGODB_URI: z.string().min(1).optional(),
    USE_IN_MEMORY_DB: booleanFlag,
    JWT_SECRET: z
      .string()
      .min(32, "must be at least 32 characters (generate one with: openssl rand -base64 48)"),
    JWT_EXPIRES_IN_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  })
  .superRefine((value, ctx) => {
    if (!value.USE_IN_MEMORY_DB && !value.MONGODB_URI) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["MONGODB_URI"],
        message: "is required unless USE_IN_MEMORY_DB=true",
      });
    }
    if (value.USE_IN_MEMORY_DB && value.NODE_ENV === "production") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["USE_IN_MEMORY_DB"],
        message: "cannot be enabled when NODE_ENV=production",
      });
    }
  });

export type Config = z.infer<typeof schema>;

/** Validates environment variables once at start-up and fails fast with a readable message. */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join("\n")}`);
  }
  return parsed.data;
}
