import { describe, expect, it } from "vitest";
import { formatAUD } from "../src/utils/currency";
import { serverError } from "../src/services/userAPI";

describe("formatAUD", () => {
  it("formats big prices without cents and small ones with them", () => {
    expect(formatAUD(67240)).toBe("$67,240");
    expect(formatAUD(3.5)).toBe("$3.50");
    expect(formatAUD(0.12345)).toBe("$0.1235");
  });

  it("can keep cents or shorten large values", () => {
    expect(formatAUD(67240.5, { cents: true })).toBe("$67,240.50");
    expect(formatAUD(1.32e12, { compact: true })).toBe("$1.32T");
    expect(formatAUD(62525.05, { compact: true })).toBe("$62.53K");
  });

  it("shows a dash for missing values", () => {
    expect(formatAUD(undefined)).toBe("—");
    expect(formatAUD("abc")).toBe("—");
  });
});

describe("serverError", () => {
  const reply = (status, body) => new Response(JSON.stringify(body), { status });

  it("passes on the hourly limit message", async () => {
    const error = await serverError(reply(429, { message: "You've reached the limit" }), "Failed");
    expect(error.showToUser).toBe(true);
    expect(error.message).toBe("You've reached the limit");
  });

  it("hides other server errors behind the fallback", async () => {
    const error = await serverError(reply(500, { message: "stack trace" }), "Failed");
    expect(error.showToUser).toBe(false);
    expect(error.message).toBe("Failed");
  });
});
