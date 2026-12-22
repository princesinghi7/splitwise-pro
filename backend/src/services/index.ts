import type { Config } from "../config/env";
import type { Repositories } from "../repositories/types";
import { createAuthService } from "./authService";
import { createExpenseService } from "./expenseService";
import { createGroupService } from "./groupService";
import { createLedgerService } from "./ledgerService";
import { createSettlementService } from "./settlementService";

export function createServices(repos: Repositories, config: Config) {
  return {
    auth: createAuthService(repos, config),
    groups: createGroupService(repos),
    ledger: createLedgerService(repos),
    expenses: createExpenseService(repos),
    settlements: createSettlementService(repos),
  };
}

export type Services = ReturnType<typeof createServices>;
