// Wallet input checks, renewing logins and the hourly AI limit, through the real app.
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.setTimeout(30000);

jest.mock("../../backend/services/llmService", () => ({
  processQuery: jest.fn(async () => ({ text: "Sample answer", visualizations: [] })),
  generateChatTitle: jest.fn(async () => "Test chat"),
  formatHistory: () => "",
}));
jest.mock("../../backend/services/graphService", () => ({
  processGraphsInResponse: jest.fn(async (response) => response),
}));

process.env.JWT_SECRET = "test-only-secret";
process.env.CHAT_LIMIT_PER_HOUR = "3";
const { mongoose } = require("../../backend/config/db");
const app = require("../../backend/app");
const User = require("../../backend/dbSchema/userSchema");

let mongoServer;
let counter = 0;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const signUp = async () => {
  const agent = request.agent(app);
  counter += 1;
  const res = await agent.post("/auth/register").send({
    firstName: "Rules",
    lastName: "Tester",
    email: `rules${counter}@example.com`,
    password: "longenough1",
  });
  expect(res.status).toBe(201);
  return agent;
};

const bitcoin = { cryptoName: "Bitcoin", cryptoSymbol: "btc", cryptoId: "bitcoin" };

describe("wallet input checks", () => {
  it("adds a valid holding", async () => {
    const agent = await signUp();
    const res = await agent.post("/user/add-crypto").send({ ...bitcoin, amount: 0.5, purchasePrice: 98000 });
    expect(res.status).toBe(200);
    expect(res.body.wallet).toHaveLength(1);
    expect(res.body.wallet[0]).toMatchObject({ amount: 0.5, purchasePrice: 98000 });
  });

  it.each([
    ["a negative amount", { amount: -1 }],
    ["a zero amount", { amount: 0 }],
    ["a text amount", { amount: "lots" }],
    ["a negative purchase price", { amount: 1, purchasePrice: -5 }],
    ["a future purchase date", { amount: 1, purchaseDate: "2999-01-01" }],
    ["no coin", { amount: 1, cryptoId: "" }],
  ])("rejects %s", async (_label, change) => {
    const agent = await signUp();
    const res = await agent.post("/user/add-crypto").send({ ...bitcoin, ...change });
    expect(res.status).toBe(400);
    const user = await User.findOne({ email: `rules${counter}@example.com` });
    expect(user.wallet).toHaveLength(0);
  });

  it("rejects a negative amount when editing a holding", async () => {
    const agent = await signUp();
    const added = await agent.post("/user/add-crypto").send({ ...bitcoin, amount: 1 });
    const holding = added.body.wallet[0];
    const res = await agent.put("/user/update-crypto-amount").send({ rowData: holding, newAmount: -3 });
    expect(res.status).toBe(400);
    const ok = await agent.put("/user/update-crypto-amount").send({ rowData: holding, newAmount: 2 });
    expect(ok.status).toBe(200);
    expect(ok.body.wallet[0].amount).toBe(2);
  });

  it("rejects an invalid holding id instead of erroring", async () => {
    const agent = await signUp();
    const res = await agent.delete("/user/remove-from-wallet").send({ rowData: { _id: "not-an-id" } });
    expect(res.status).toBe(400);
  });

  it("rejects an empty name on the profile", async () => {
    const agent = await signUp();
    const res = await agent.put("/user/update-user-info").send({ firstName: " ", lastName: "X" });
    expect(res.status).toBe(400);
  });
});

describe("login sessions", () => {
  const cookieFor = (iatSecondsAgo) => {
    const iat = Math.floor(Date.now() / 1000) - iatSecondsAgo;
    const token = jwt.sign({ userId: new mongoose.Types.ObjectId().toString(), iat }, process.env.JWT_SECRET, {
      expiresIn: "12h",
    });
    return `token=${token}`;
  };

  it("renews the login cookie for an active session", async () => {
    const res = await request(app).get("/user/user-data").set("Cookie", cookieFor(30 * 60));
    expect(res.headers["set-cookie"]?.join(";")).toMatch(/token=.+HttpOnly/i);
  });

  it("does not renew a fresh login on every request", async () => {
    const res = await request(app).get("/user/user-data").set("Cookie", cookieFor(60));
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("asks an expired session to log in again", async () => {
    const old = jwt.sign({ userId: "x", exp: Math.floor(Date.now() / 1000) - 10 }, process.env.JWT_SECRET);
    const res = await request(app).get("/user/user-data").set("Cookie", `token=${old}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/log in again/);
  });
});

describe("hourly AI limit", () => {
  it("stops an account after its hourly allowance, with a clear message", async () => {
    const agent = await signUp();
    const chat = await agent.post("/api/chat").send({ content: "First" }); // 1
    const chatId = chat.body.chat?._id || chat.body._id;
    expect((await agent.post(`/api/chat/${chatId}/messages`).send({ content: "Two" })).status).toBe(200); // 2
    expect((await agent.post(`/api/chat/${chatId}/messages`).send({ content: "Three" })).status).toBe(200); // 3

    const blocked = await agent.post(`/api/chat/${chatId}/messages`).send({ content: "Four" });
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/limit of 3 AI messages an hour/);

    // The limit is per account, not shared with other people
    const other = await signUp();
    expect((await other.post("/api/chat").send({ content: "Hello" })).status).toBeLessThan(300);
  });
});

describe("remember me", () => {
  const login = async (remember) => {
    await signUp();
    const res = await request(app)
      .post("/auth/login")
      .send({ email: `rules${counter}@example.com`, password: "longenough1", remember });
    expect(res.status).toBe(200);
    return res.headers["set-cookie"].join(";");
  };

  it("keeps a remembered login for weeks", async () => {
    const cookie = await login(true);
    const expires = new Date(/Expires=([^;]+)/i.exec(cookie)[1]);
    expect(expires.getTime() - Date.now()).toBeGreaterThan(25 * 24 * 60 * 60 * 1000);
  });

  it("otherwise ends the login when the browser closes", async () => {
    const cookie = await login(false);
    expect(cookie).not.toMatch(/Expires=|Max-Age=/i);
  });
});

describe("reporting an answer", () => {
  it("saves a report for the chat's owner only", async () => {
    const agent = await signUp();
    const chat = await agent.post("/api/chat").send({ content: "Question" });
    const chatId = chat.body.chat?._id || chat.body._id;

    const ok = await agent.post(`/api/chat/${chatId}/report`).send({ content: "A wrong answer" });
    expect(ok.status).toBe(201);
    const { Report } = require("../../backend/dbSchema/chatSchema");
    expect(await Report.countDocuments({ chat: chatId })).toBe(1);

    const stranger = await signUp();
    const denied = await stranger.post(`/api/chat/${chatId}/report`).send({ content: "x" });
    expect(denied.status).toBe(404);
    expect((await agent.post("/api/chat/not-an-id/report").send({ content: "x" })).status).toBe(400);
  });
});
