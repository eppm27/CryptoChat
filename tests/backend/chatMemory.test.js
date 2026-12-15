// The AI gets the earlier messages of a chat, so follow-up questions make sense.
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("../../backend/services/llmService", () => ({
  processQuery: jest.fn(async (query) => ({ text: `Answer to: ${query}`, visualizations: [] })),
  generateChatTitle: jest.fn(async () => "Test chat"),
  formatHistory: jest.requireActual("../../backend/services/llmService").formatHistory,
}));
jest.mock("../../backend/services/graphService", () => ({
  processGraphsInResponse: jest.fn(async (response) => response),
}));

process.env.JWT_SECRET = "test-only-secret";
const { mongoose } = require("../../backend/config/db");
const app = require("../../backend/app");
const llmService = require("../../backend/services/llmService");

describe("chat memory", () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("passes earlier messages with each new question", async () => {
    const agent = request.agent(app);
    await agent
      .post("/auth/register")
      .send({ firstName: "Chat", lastName: "Tester", email: "chat@example.com", password: "longenough1" });
    const chat = await agent.post("/api/chat").send({ title: "Memory" });
    expect(chat.status).toBeLessThan(300);
    const chatId = chat.body.chat?._id || chat.body._id;

    await agent.post(`/api/chat/${chatId}/messages`).send({ content: "How is Bitcoin doing?" });
    await agent.post(`/api/chat/${chatId}/messages`).send({ content: "What about Ethereum?" });

    const calls = llmService.processQuery.mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][3]).toEqual([]);
    const history = calls[1][3].map((m) => [m.role, m.content]);
    expect(history).toEqual([
      ["user", "How is Bitcoin doing?"],
      ["chatBot", "Answer to: How is Bitcoin doing?"],
    ]);
  });

  it("formats history for the prompt without chart data", () => {
    const text = llmService.formatHistory([
      { role: "user", content: "Show BTC" },
      { role: "chatBot", content: "Here it is.\n```graph-data\n{\"type\":\"line\"}\n```" },
    ]);
    expect(text).toBe("User: Show BTC\nAssistant: Here it is.");
  });
});
