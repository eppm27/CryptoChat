// End-to-end auth through the real Express app and user model, on a throwaway database.
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "test-only-secret";
const { mongoose } = require("../../backend/config/db");
const app = require("../../backend/app");
const User = require("../../backend/dbSchema/userSchema");

describe("sign up and log in", () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(() => User.deleteMany({}));

  const newUser = { firstName: "Test", lastName: "User", email: "New.User@Example.com", password: "longenough1" };

  it("registers a user, stores a hashed password and signs them in", async () => {
    const agent = request.agent(app);
    const res = await agent.post("/auth/register").send(newUser);
    expect(res.status).toBe(201);
    expect(res.headers["set-cookie"].join(";")).toMatch(/token=.+HttpOnly/i);

    const stored = await User.findOne({ email: "new.user@example.com" });
    expect(stored).not.toBeNull();
    expect(stored.password).not.toBe(newUser.password);

    const me = await agent.get("/user/user-data");
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe("new.user@example.com");
    // Secrets never reach the browser
    expect(me.body.user).not.toHaveProperty("password");
    expect(me.body.user).not.toHaveProperty("resetPasswordToken");
    expect(JSON.stringify(me.body)).not.toMatch(/\$2[aby]\$/);
  });

  it("logs in with the right password only", async () => {
    await request(app).post("/auth/register").send(newUser);
    const good = await request(app).post("/auth/login").send({ email: newUser.email, password: newUser.password });
    expect(good.status).toBe(200);
    const bad = await request(app).post("/auth/login").send({ email: newUser.email, password: "wrong-password" });
    expect(bad.status).toBe(400);
  });

  it("rejects duplicate accounts and short passwords", async () => {
    await request(app).post("/auth/register").send(newUser);
    expect((await request(app).post("/auth/register").send(newUser)).status).toBe(400);
    expect((await request(app).post("/auth/register").send({ ...newUser, email: "x@example.com", password: "short" })).status).toBe(400);
  });

  it("keeps account routes behind login", async () => {
    expect((await request(app).get("/user/user-data")).status).toBe(401);
  });

  it("answers unknown API paths with JSON, not the web app", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Not found" });
  });

  it("gives the same reset answer whether or not an email is registered", async () => {
    const res = await request(app).post("/auth/password/reset").send({ email: "nobody@example.com" });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/If that email has an account/);
  });

  it("requires a long enough password when resetting", async () => {
    const res = await request(app)
      .post("/auth/password/update")
      .send({ userId: "507f191e810c19729de860ea", token: "abc", password: "short" });
    expect(res.status).toBe(400);
  });
});

describe("maintenance routes", () => {
  const original = process.env.ADMIN_TOKEN;
  afterEach(() => {
    if (original === undefined) delete process.env.ADMIN_TOKEN;
    else process.env.ADMIN_TOKEN = original;
  });

  it("are switched off when no admin key is configured", async () => {
    delete process.env.ADMIN_TOKEN;
    expect((await request(app).post("/api/update-all-data")).status).toBe(404);
  });

  it("refuse callers without the admin key", async () => {
    process.env.ADMIN_TOKEN = "admin-key-for-tests";
    expect((await request(app).post("/api/update-all-data")).status).toBe(401);
    expect((await request(app).put("/api/update-data").set("x-admin-token", "wrong")).status).toBe(401);
  });
});
