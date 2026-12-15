import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { demoReply } from "../src/demo/demoChat";
import { PriceChange } from "../src/components/ui/index";

describe("demo chat sample answers", () => {
  it("summarises the sample portfolio with a pie chart", () => {
    const reply = demoReply("Summarise my portfolio");
    expect(reply.content).toMatch(/sample portfolio is worth/);
    expect(reply.visualization.type).toBe("pie");
    expect(reply.visualization.dataPoints.labels).toEqual(["BTC", "ETH", "SOL"]);
  });

  it("answers about one coin with a 30-day price line", () => {
    const reply = demoReply("How is Solana performing?");
    expect(reply.content).toMatch(/Solana \(SOL\)/);
    expect(reply.visualization.type).toBe("line");
    expect(reply.visualization.dataPoints).toHaveLength(30);
    expect(reply.visualization.dataPoints.every((p) => Number.isFinite(p.price))).toBe(true);
  });

  it("compares two coins", () => {
    const reply = demoReply("What is the difference between Bitcoin and Ethereum?");
    expect(reply.visualization.type).toBe("bar");
    expect(reply.visualization.dataPoints.labels).toEqual(["BTC", "ETH"]);
  });

  it("labels every answer as a sample and not financial advice", () => {
    for (const q of ["Market overview?", "Latest crypto news", "Should I buy crypto?", "How does DeFi work?"]) {
      expect(demoReply(q).content).toMatch(/Sample answer from the demo.*not financial advice/s);
    }
  });
});

describe("PriceChange", () => {
  it("shows a dash instead of crashing when the value is missing", () => {
    render(<PriceChange value={undefined} />);
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("formats numbers with a sign", () => {
    render(<PriceChange value={2.345} />);
    expect(screen.getByText(/\+.*2\.35.*%/)).toBeTruthy();
  });
});
