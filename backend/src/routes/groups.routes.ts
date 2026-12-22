import { Router } from "express";
import { currentUser, createRequireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/errors";
import type { Services } from "../services";
import {
  addMemberSchema,
  createExpenseSchema,
  createGroupSchema,
  createSettlementSchema,
  expenseParams,
  groupParams,
  settlementParams,
} from "../validation/schemas";

export function createGroupsRouter(services: Services) {
  const router = Router();
  router.use(createRequireAuth(services.auth));

  // ---- groups ----
  router.get(
    "/",
    asyncHandler(async (req, res) => {
      res.json({ groups: await services.groups.listForUser(currentUser(req)) });
    })
  );

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const { name } = createGroupSchema.parse(req.body);
      const group = await services.groups.createGroup(currentUser(req), name);
      res.status(201).json({ group });
    })
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      res.json({ group: await services.groups.getGroup(currentUser(req), id) });
    })
  );

  router.post(
    "/:id/members",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const { email } = addMemberSchema.parse(req.body);
      res.status(201).json(await services.groups.addMemberByEmail(currentUser(req), id, email));
    })
  );

  // ---- expenses ----
  router.get(
    "/:id/expenses",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const group = await services.groups.requireMemberGroup(id, currentUser(req).id);
      res.json({ expenses: await services.expenses.list(group) });
    })
  );

  router.post(
    "/:id/expenses",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const actor = currentUser(req);
      const group = await services.groups.requireMemberGroup(id, actor.id);
      const input = createExpenseSchema.parse(req.body);
      res.status(201).json({ expense: await services.expenses.create(group, actor, input) });
    })
  );

  router.delete(
    "/:id/expenses/:expenseId",
    asyncHandler(async (req, res) => {
      const { id, expenseId } = expenseParams.parse(req.params);
      const actor = currentUser(req);
      const group = await services.groups.requireMemberGroup(id, actor.id);
      await services.expenses.remove(group, actor, expenseId);
      res.status(204).end();
    })
  );

  // ---- balances & settlement ----
  router.get(
    "/:id/balances",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const group = await services.groups.requireMemberGroup(id, currentUser(req).id);
      res.json({ balances: await services.ledger.balances(group) });
    })
  );

  router.get(
    "/:id/settle",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const group = await services.groups.requireMemberGroup(id, currentUser(req).id);
      res.json({ transactions: await services.ledger.suggestedSettlements(group) });
    })
  );

  // ---- recorded payments ----
  router.get(
    "/:id/settlements",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const group = await services.groups.requireMemberGroup(id, currentUser(req).id);
      res.json({ settlements: await services.settlements.list(group) });
    })
  );

  router.post(
    "/:id/settlements",
    asyncHandler(async (req, res) => {
      const { id } = groupParams.parse(req.params);
      const actor = currentUser(req);
      const group = await services.groups.requireMemberGroup(id, actor.id);
      const input = createSettlementSchema.parse(req.body);
      res.status(201).json({ settlement: await services.settlements.record(group, actor, input) });
    })
  );

  router.delete(
    "/:id/settlements/:settlementId",
    asyncHandler(async (req, res) => {
      const { id, settlementId } = settlementParams.parse(req.params);
      const actor = currentUser(req);
      const group = await services.groups.requireMemberGroup(id, actor.id);
      await services.settlements.remove(group, actor, settlementId);
      res.status(204).end();
    })
  );

  return router;
}
