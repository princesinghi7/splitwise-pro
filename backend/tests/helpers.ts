import { createApp } from "../src/app";
import type { Config } from "../src/config/env";
import { createMemoryRepositories } from "../src/repositories/memory";

export const testConfig: Config = {
  NODE_ENV: "test",
  PORT: 0,
  FRONTEND_URL: "http://localhost:3000",
  MONGODB_URI: undefined,
  USE_IN_MEMORY_DB: true,
  JWT_SECRET: "test-secret-test-secret-test-secret-123456",
  JWT_EXPIRES_IN_DAYS: 7,
  BCRYPT_ROUNDS: 4,
};

export function buildTestApp(overrides: Partial<Config> = {}) {
  const repos = createMemoryRepositories();
  return { app: createApp({ repos, config: { ...testConfig, ...overrides } }), repos };
}
