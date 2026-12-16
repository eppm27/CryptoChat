import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI";
import { Button, Input, Skeleton, PriceChange, BitMessage } from "../components/ui/index";
import PageHeader from "../components/PageHeader";
import { formatAUD } from "../utils/currency";

function CryptoExplorePage() {
  const [cryptoData, setCryptoData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("market_cap");
  const [sortOrder, setSortOrder] = useState("desc");
  const [itemsToShow, setItemsToShow] = useState(20);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Coins - CryptoChat";
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const data = await fetchCryptoDetailsDatabase([], "default");
        setCryptoData(data || []);
      } catch (error) {
        console.error("Error fetching crypto data:", error);
        setCryptoData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filtered and sorted crypto data
  const filteredAndSortedData = useMemo(() => {
    let filtered = cryptoData.filter((crypto) => {
      // Search filter
      const matchesSearch =
        crypto.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        crypto.symbol?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesSearch;
    });

    // Sort data
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "market_cap":
          aVal = a.market_cap || 0;
          bVal = b.market_cap || 0;
          break;
        case "price":
          aVal = a.current_price || 0;
          bVal = b.current_price || 0;
          break;
        case "change_24h":
          aVal = a.price_change_percentage_24h_in_currency || 0;
          bVal = b.price_change_percentage_24h_in_currency || 0;
          break;
        case "name":
          aVal = a.name || "";
          bVal = b.name || "";
          return sortOrder === "asc"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        default:
          aVal = a.market_cap_rank || 999999;
          bVal = b.market_cap_rank || 999999;
      }

      return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
    });

    return filtered.slice(0, itemsToShow);
  }, [
    cryptoData,
    searchTerm,
    sortBy,
    sortOrder,
    itemsToShow,
  ]);

  const handleCryptoClick = (cryptoId) => {
    navigate(`/cryptoDetails/${cryptoId}`);
  };

  const SORTS = {
    "market_cap:desc": "Biggest first",
    "change_24h:desc": "Most up today",
    "change_24h:asc": "Most down today",
    "price:desc": "Highest price",
    "price:asc": "Lowest price",
  };

  return (
    <div className="px-4 pb-16 pt-10 sm:px-6">
      <div className="mx-auto max-w-[720px]">
        <PageHeader
          title="Coins"
          purpose="Every coin we track, in Australian dollars. Pick one to see its chart and a plain summary."
          section="coins"
        />

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Input
              label="Search"
              type="search"
              name="coin-search"
              placeholder="Bitcoin, ETH, Solana…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="coin-sort" className="term-label mb-1.5 block">
              Sort
            </label>
            <select
              id="coin-sort"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split(":");
                setSortBy(by);
                setSortOrder(order);
              }}
              className="min-h-[46px] max-w-[11rem] border border-neutral-300 bg-screen px-2 text-cream focus:border-amber focus:outline-none sm:px-3"
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-3" aria-label="Loading coins">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : filteredAndSortedData.length === 0 ? (
          <BitMessage
            mood="empty"
            title="No coins found"
            className="mt-6 border-y border-rule"
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                }}
              >
                Clear search
              </Button>
            }
          >
            Try a different name, or clear the search.
          </BitMessage>
        ) : (
          <ul className="mt-6 border-t border-rule">
            {filteredAndSortedData.map((crypto) => (
              <li key={crypto.id} className="border-b border-rule">
                <button
                  type="button"
                  onClick={() => handleCryptoClick(crypto.id)}
                  className="group flex w-full items-center gap-4 py-3.5 text-left"
                >
                  <img
                    src={crypto.image}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-full"
                    loading="lazy"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-cream group-hover:text-amber">
                      {crypto.name}
                    </span>
                    <span className="block text-sm uppercase text-muted">{crypto.symbol}</span>
                  </span>
                  <span className="text-right">
                    <span className="block tabular">{formatAUD(crypto.current_price)}</span>
                    <PriceChange
                      value={crypto.price_change_percentage_24h_in_currency}
                      className="text-sm font-normal"
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!isLoading &&
          filteredAndSortedData.length > 0 &&
          filteredAndSortedData.length < cryptoData.length && (
            <div className="mt-8 text-center">
              <Button variant="outline" onClick={() => setItemsToShow((prev) => prev + 20)}>
                Show more coins
              </Button>
            </div>
          )}
      </div>
    </div>
  );
}

export default CryptoExplorePage;
