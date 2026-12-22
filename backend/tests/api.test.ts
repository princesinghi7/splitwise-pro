import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { buildTestApp } from "./helpers";

type App = ReturnType<typeof buildTestApp>["app"];

async function signup(app: App, name: string, email: string, password = "password123") {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send({ name, email, password });
  expect(res.status).toBe(201);
  return { agent, user: res.body.user as { id: string; name: string; email: string } };
}

describe("auth", () => {
  let app: App;
  beforeEach(() => ({ app } = buildTestApp()));

  it("registers, sets an httpOnly SameSite=Lax cookie and returns the user without secrets", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Priya", email: "Priya@Example.com", password: "password123" });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Priya", email: "priya@example.com" });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password/);
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toMatch(/splitwise_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("sets the Secure flag in production", async () => {
    const { app: prod } = buildTestApp({ NODE_ENV: "production" });
    const res = await request(prod).post("/api/auth/register").send({ name: "A", email: "a@example.com", password: "password123" });
    expect(String(res.headers["set-cookie"])).toMatch(/Secure/i);
  });

  it("rejects duplicate emails regardless of case (409)", async () => {
    await signup(app, "A", "dup@example.com");
    const res = await request(app).post("/api/auth/register").send({ name: "B", email: "DUP@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it("validates input (400)", async () => {
    expect((await request(app).post("/api/auth/register").send({ name: "A", email: "nope", password: "password123" })).status).toBe(400);
    expect((await request(app).post("/api/auth/register").send({ name: "A", email: "a@b.co", password: "short" })).status).toBe(400);
    expect((await request(app).post("/api/auth/register").send({})).status).toBe(400);
  });

  it("returns 400 (not 500) for malformed JSON", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad json");
    expect(res.status).toBe(400);
  });

  it("logs in plus-addressed emails (v1 regex bug) and is case-insensitive", async () => {
    await signup(app, "Plus", "john+test@gmail.com");
    const res = await request(app).post("/api/auth/login").send({ email: "John+Test@Gmail.com", password: "password123" });
    expect(res.status).toBe(200);
  });

  it("treats regex metacharacters literally at login (v1 injection bug)", async () => {
    await signup(app, "Victim", "victim@example.com");
    const res = await request(app).post("/api/auth/login").send({ email: ".*", password: "password123" });
    expect(res.status).toBe(401);
  });

  it("rejects wrong passwords and unknown users with the same message", async () => {
    await signup(app, "A", "a@example.com");
    const wrong = await request(app).post("/api/auth/login").send({ email: "a@example.com", password: "wrongpass1" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "zzz@example.com", password: "wrongpass1" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });

  it("/me needs a valid session; logout clears it", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    const { agent } = await signup(app, "A", "a@example.com");
    expect((await agent.get("/api/auth/me")).body.user.email).toBe("a@example.com");
    await agent.post("/api/auth/logout").expect(200);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("rejects a forged token", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", "splitwise_token=abc.def.ghi");
    expect(res.status).toBe(401);
  });
});

describe("groups, expenses and settlement", () => {
  let app: App;
  let alice: Awaited<ReturnType<typeof signup>>;
  let bob: Awaited<ReturnType<typeof signup>>;
  let carol: Awaited<ReturnType<typeof signup>>;
  let groupId: string;

  beforeEach(async () => {
    ({ app } = buildTestApp());
    alice = await signup(app, "Alice", "alice@example.com");
    bob = await signup(app, "Bob", "bob@example.com");
    carol = await signup(app, "Carol", "carol@example.com");
    const g = await alice.agent.post("/api/groups").send({ name: "Goa Trip" });
    expect(g.status).toBe(201);
    groupId = g.body.group.id;
    await alice.agent.post(`/api/groups/${groupId}/members`).send({ email: "bob@example.com" }).expect(201);
    await alice.agent.post(`/api/groups/${groupId}/members`).send({ email: "carol@example.com" }).expect(201);
  });

  const addEqual = (amount = 90000) =>
    alice.agent.post(`/api/groups/${groupId}/expenses`).send({
      amount, description: "Dinner", paidBy: alice.user.id, splitType: "equal",
      participantIds: [alice.user.id, bob.user.id, carol.user.id],
    });

  it("requires authentication everywhere", async () => {
    expect((await request(app).get("/api/groups")).status).toBe(401);
    expect((await request(app).get(`/api/groups/${groupId}`)).status).toBe(401);
  });

  it("hides groups from non-members (404) and lists only own groups", async () => {
    const dave = await signup(app, "Dave", "dave@example.com");
    expect((await dave.agent.get(`/api/groups/${groupId}`)).status).toBe(404);
    expect((await dave.agent.get(`/api/groups/${groupId}/expenses`)).status).toBe(404);
    expect((await dave.agent.get("/api/groups")).body.groups).toEqual([]);
    const mine = (await alice.agent.get("/api/groups")).body.groups;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ name: "Goa Trip", memberCount: 3, myNetBalance: 0 });
  });

  it("adds members by exact email only; unknown / duplicate handled; regex is literal", async () => {
    expect((await alice.agent.post(`/api/groups/${groupId}/members`).send({ email: "nobody@example.com" })).status).toBe(404);
    expect((await alice.agent.post(`/api/groups/${groupId}/members`).send({ email: "bob@example.com" })).status).toBe(409);
    expect((await alice.agent.post(`/api/groups/${groupId}/members`).send({ email: ".*@example.com" })).status).toBe(400);
    const detail = await alice.agent.get(`/api/groups/${groupId}`);
    expect(detail.body.group.members).toHaveLength(3);
    expect(JSON.stringify(detail.body)).not.toMatch(/passwordHash/);
  });

  it("creates an equal expense; balances and dashboard reflect it", async () => {
    const res = await addEqual();
    expect(res.status).toBe(201);
    expect(res.body.expense.splitAmong.map((s: { amount: number }) => s.amount)).toEqual([30000, 30000, 30000]);

    const bal = (await alice.agent.get(`/api/groups/${groupId}/balances`)).body.balances;
    const byName = Object.fromEntries(bal.map((b: { name: string; amount: number }) => [b.name, b.amount]));
    expect(byName).toEqual({ Alice: 60000, Bob: -30000, Carol: -30000 });
    expect((await bob.agent.get("/api/groups")).body.groups[0].myNetBalance).toBe(-30000);
    expect((await alice.agent.get("/api/groups")).body.groups[0].myNetBalance).toBe(60000);
  });

  it("suggests payments and recording them clears balances", async () => {
    await addEqual();
    const txs = (await alice.agent.get(`/api/groups/${groupId}/settle`)).body.transactions;
    expect(txs).toHaveLength(2);
    for (const t of txs) {
      const payer = t.from === bob.user.id ? bob : carol;
      await payer.agent.post(`/api/groups/${groupId}/settlements`).send({ from: t.from, to: t.to, amount: t.amount }).expect(201);
    }
    expect((await alice.agent.get(`/api/groups/${groupId}/settle`)).body.transactions).toEqual([]);
    expect((await alice.agent.get(`/api/groups/${groupId}/settlements`)).body.settlements).toHaveLength(2);
  });

  it("validates expenses: floats, negatives, bad percentages, outsiders, duplicates", async () => {
    const post = (body: object) => alice.agent.post(`/api/groups/${groupId}/expenses`).send({ description: "x", paidBy: alice.user.id, splitType: "equal", participantIds: [alice.user.id], amount: 1000, ...body });
    expect((await post({ amount: 10.5 })).status).toBe(400);
    expect((await post({ amount: -5 })).status).toBe(400);
    expect((await post({ amount: "100" })).status).toBe(400);
    expect((await post({ description: "  " })).status).toBe(400);
    expect((await post({ paidBy: "stranger" })).status).toBe(400);
    expect((await post({ participantIds: [alice.user.id, alice.user.id] })).status).toBe(400);
    expect((await post({ participantIds: ["stranger"] })).status).toBe(400);
    expect((await post({ splitType: "custom", participantIds: [alice.user.id, bob.user.id], customAmounts: { [alice.user.id]: 1500, [bob.user.id]: -500 } })).status).toBe(400);
    expect((await post({ splitType: "percentage", participantIds: [alice.user.id, bob.user.id], percentages: { [alice.user.id]: 50.005, [bob.user.id]: 50 } })).status).toBe(400);
    // balances endpoint must stay healthy after all those rejections
    expect((await alice.agent.get(`/api/groups/${groupId}/settle`)).status).toBe(200);
  });

  it("only the creator/payer can delete an expense", async () => {
    const { body } = await addEqual();
    const id = body.expense.id;
    expect((await bob.agent.delete(`/api/groups/${groupId}/expenses/${id}`)).status).toBe(403);
    expect((await alice.agent.delete(`/api/groups/${groupId}/expenses/${id}`)).status).toBe(204);
    expect((await alice.agent.delete(`/api/groups/${groupId}/expenses/${id}`)).status).toBe(404);
    expect((await alice.agent.get(`/api/groups/${groupId}/expenses`)).body.expenses).toEqual([]);
  });

  it("settlement validation and authorization", async () => {
    const post = (agent: typeof alice.agent, body: object) => agent.post(`/api/groups/${groupId}/settlements`).send(body);
    const ok = { from: bob.user.id, to: alice.user.id, amount: 1000 };
    expect((await post(bob.agent, { ...ok, amount: "abc" })).status).toBe(400);
    expect((await post(bob.agent, { ...ok, amount: 12.5 })).status).toBe(400);
    expect((await post(bob.agent, { ...ok, amount: 0 })).status).toBe(400);
    expect((await post(bob.agent, { ...ok, to: bob.user.id })).status).toBe(400);
    expect((await post(bob.agent, { ...ok, to: "stranger" })).status).toBe(400);
    // carol cannot record a payment between bob and alice
    expect((await post(carol.agent, ok)).status).toBe(403);
    const made = await post(alice.agent, ok); // receiver may record it
    expect(made.status).toBe(201);
    // undo: only the two parties
    const id = made.body.settlement.id;
    expect((await carol.agent.delete(`/api/groups/${groupId}/settlements/${id}`)).status).toBe(403);
    expect((await bob.agent.delete(`/api/groups/${groupId}/settlements/${id}`)).status).toBe(204);
  });

  it("returns JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });

  it("health check is public", async () => {
    expect((await request(app).get("/api/health")).body.status).toBe("ok");
  });
});
