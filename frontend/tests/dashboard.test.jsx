import { render, screen, waitFor } from "@testing-library/react";
import DashboardPage from "../src/pages/DashboardPage";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import { fetchUserData } from "../src/services/userAPI";
import { fetchCryptoDetailsDatabase } from "../src/services/cryptoAPI";
import "@testing-library/jest-dom";

vi.mock("../src/services/userAPI", () => ({
  fetchUserData: vi.fn(),
}));

vi.mock("../src/services/cryptoAPI", () => ({
  fetchCryptoDetailsDatabase: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: vi.fn(),
  };
});

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    fetchUserData.mockResolvedValue({
      firstName: "Tiffany",
      lastName: "Cheng",
      email: "Tiffany@gmail.com",
      savedPrompts: [
        { prompt: "first", _id: "68054493a022cb1739dd5733" },
        { prompt: "second", _id: "68054497a022cb1739dd574c" },
      ],
      wallet: [],
      watchlist: [
        {
          cryptoName: "Bitcoin",
          cryptoSymbol: "btc",
          cryptoId: "bitcoin",
          _id: "68052008354a5d89b520539f",
        },
      ],
    });

    fetchCryptoDetailsDatabase.mockResolvedValue([
      {
        current_price: 148968,
        id: "bitcoin",
        market_cap: 2957488793870,
        name: "Bitcoin",
        price_change_24h: 3005.53,
        price_change_percentage_1h_in_currency: -0.010637809403652956,
        price_change_percentage_7d_in_currency: 4.980260590929531,
        price_change_percentage_24h_in_currency: 2.059117251594425,
        userWatchlistInfo: [
          { cryptoId: "bitcoin" },
          { cryptoName: "Bitcoin" },
          { cryptoSymbol: "btc" },
          { _id: "68052008354a5d89b520539f" },
        ],
      },
    ]);

    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve([
          {
            _id: "1",
            title: "Bitcoin surges past $60K",
            summary: "Bitcoin hits new highs amid market optimism.",
            url: "https://example.com/bitcoin-news",
            source: "CryptoNews",
            tickers: ["BTC", "ETH"],
          },
          {
            _id: "2",
            title: "Ethereum upgrade launches",
            summary: "New changes could improve gas efficiency.",
            url: "https://example.com/eth-news",
            source: "BlockFeed",
            tickers: [],
          },
        ]),
    });
  });

  it("shows the question box, starter questions and the portfolio", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "What would you like to know?" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Your question")).toBeInTheDocument();
    expect(screen.getAllByTestId("starter-question")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Ask" })).toBeInTheDocument();

    // Greets the user by name once their data arrives.
    await waitFor(() => expect(screen.getByText(/Hi Tiffany/)).toBeInTheDocument());

    // Tiffany owns no coins, so the portfolio shows its empty state.
    expect(await screen.findByText("You don't own any coins yet.")).toBeInTheDocument();
  });

  it("lists owned coins with their value", async () => {
    fetchUserData.mockResolvedValue({
      firstName: "Tiffany",
      wallet: [{ cryptoId: "bitcoin", cryptoName: "Bitcoin", amount: 0.5 }],
      watchlist: [],
      savedPrompts: [],
    });
    fetchCryptoDetailsDatabase.mockResolvedValue([
      { id: "bitcoin", name: "Bitcoin", current_price: 100000, price_change_percentage_24h: 2 },
    ]);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole("link", { name: /Bitcoin/ })).toHaveAttribute(
      "href",
      "/cryptoDetails/bitcoin"
    );
    expect(screen.getByRole("link", { name: "See your wallet" })).toBeInTheDocument();
  });
});
