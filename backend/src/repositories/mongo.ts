import { ConflictError } from "../errors";
import { ExpenseModel, GroupModel, SettlementModel, UserModel } from "../db/models";
import type { Expense, Group, Settlement, User } from "../types";
import type { Repositories } from "./types";

/** Removes Mongo-internal fields so callers only see our own shape. */
function strip<T>(doc: unknown): T {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, __v, ...rest } = doc as Record<string, unknown>;
  return rest as T;
}
const one = <T>(doc: unknown): T | null => (doc ? strip<T>(doc) : null);
const many = <T>(docs: unknown[]): T[] => docs.map((d) => strip<T>(d));

const isDuplicateKey = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;

export function createMongoRepositories(): Repositories {
  return {
    users: {
      async create(user) {
        try {
          await UserModel.create(user);
        } catch (err) {
          if (isDuplicateKey(err)) throw new ConflictError("an account with that email already exists");
          throw err;
        }
      },
      async findByEmail(email) {
        return one<User>(await UserModel.findOne({ email }).lean());
      },
      async findById(id) {
        return one<User>(await UserModel.findOne({ id }).lean());
      },
      async findByIds(ids) {
        const docs = many<User>(await UserModel.find({ id: { $in: ids } }).lean());
        const byId = new Map(docs.map((u) => [u.id, u]));
        return ids.flatMap((id) => (byId.has(id) ? [byId.get(id) as User] : []));
      },
    },

    groups: {
      async create(group) {
        await GroupModel.create(group);
      },
      async findById(id) {
        return one<Group>(await GroupModel.findOne({ id }).lean());
      },
      async findForUser(userId) {
        return many<Group>(await GroupModel.find({ members: userId }).sort({ createdAt: -1 }).lean());
      },
      async addMember(groupId, userId) {
        return one<Group>(
          await GroupModel.findOneAndUpdate({ id: groupId }, { $addToSet: { members: userId } }, { new: true }).lean()
        );
      },
    },

    expenses: {
      async create(expense) {
        await ExpenseModel.create(expense);
      },
      async findById(id) {
        return one<Expense>(await ExpenseModel.findOne({ id }).lean());
      },
      async findByGroup(groupId) {
        return many<Expense>(await ExpenseModel.find({ groupId }).sort({ createdAt: -1 }).lean());
      },
      async findByGroupIds(groupIds) {
        return many<Expense>(await ExpenseModel.find({ groupId: { $in: groupIds } }).lean());
      },
      async delete(id) {
        const res = await ExpenseModel.deleteOne({ id });
        return res.deletedCount > 0;
      },
    },

    settlements: {
      async create(settlement) {
        await SettlementModel.create(settlement);
      },
      async findById(id) {
        return one<Settlement>(await SettlementModel.findOne({ id }).lean());
      },
      async findByGroup(groupId) {
        return many<Settlement>(await SettlementModel.find({ groupId }).sort({ settledAt: -1 }).lean());
      },
      async findByGroupIds(groupIds) {
        return many<Settlement>(await SettlementModel.find({ groupId: { $in: groupIds } }).lean());
      },
      async delete(id) {
        const res = await SettlementModel.deleteOne({ id });
        return res.deletedCount > 0;
      },
    },
  };
}
