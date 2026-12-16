import React, { useEffect, useMemo, useState } from "react";
import { message } from "antd";
import { useNavigate } from "react-router-dom";
import { fetchUserData, updateCryptoAmount } from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import { Button, Skeleton, PriceChange, Input, BitMessage } from "../components/ui";
import { cn } from "../utils/cn";
import AddModal from "../components/AddModal.jsx";
import PageHeader from "../components/PageHeader";
import { formatAUD } from "../utils/currency";

const WalletPage = () => {
  const navigate = useNavigate();
  const [walletData, setWalletData] = useState([]);
  const [_userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [totalValue, setTotalValue] = useState(0);
  const [totalChange24h, setTotalChange24h] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [error, setError] = useState(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeItem, setTradeItem] = useState(null);

  // What everything cost, so the page can show the overall gain or loss.
  const totalCost = useMemo(
    () =>
      walletData.reduce((sum, item) => {
        const price = parseFloat(item.purchasePrice || item.currentPrice) || 0;
        const qty = parseFloat(item.quantity || item.amount) || 0;
        return sum + price * qty;
      }, 0),
    [walletData]
  );

  useEffect(() => {
    document.title = "Wallet - CryptoChat";

    const loadUserData = async () => {
      // Set a timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        setIsLoading(false);
        setError("Request timed out. Please try again.");
      }, 15000); // 15 seconds timeout

      try {
        const user = await fetchUserData();
        setUserData(user);

        if (user.wallet && user.wallet.length > 0) {
          // Get current market data for all cryptos in wallet
          const cryptoIds = user.wallet.map((item) => item.cryptoId);
          const marketData = await fetchCryptoDetailsDatabase(
            cryptoIds,
            "watchlist"
          );

          // Merge wallet data with current market data
          const enrichedWalletData = user.wallet.map((walletItem) => {
            const marketInfo = marketData.find(
              (crypto) => crypto.id === walletItem.cryptoId
            );

            return {
              ...walletItem,
              // Map the correct field names
              coin: walletItem.cryptoName,
              symbol: walletItem.cryptoSymbol,
              quantity: walletItem.amount,
              imageUrl: marketInfo?.image,
              currentPrice: marketInfo?.current_price || 0,
              change24h: marketInfo?.price_change_percentage_24h || 0,
              purchasePrice:
                walletItem.purchasePrice || marketInfo?.current_price || 0,
            };
          });

          setWalletData(enrichedWalletData);

          // Calculate total portfolio value and change
          const total = enrichedWalletData.reduce((sum, item) => {
            return (
              sum +
              parseFloat(item.currentPrice || 0) *
                parseFloat(item.quantity || 0)
            );
          }, 0);

          const totalChange = enrichedWalletData.reduce((sum, item) => {
            const itemValue =
              parseFloat(item.currentPrice || 0) *
              parseFloat(item.quantity || 0);
            const change = parseFloat(item.change24h || 0);
            return sum + (itemValue * change) / 100;
          }, 0);

          setTotalValue(total);
          setTotalChange24h(totalChange);
        } else {
          setWalletData([]);
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
        if (err.message.includes("Unauthorized")) {
          // Redirect to login if not authenticated
          navigate("/");
          return;
        }
        setError(err.message || "Failed to load wallet data");
      } finally {
        clearTimeout(timeoutId);
        setIsLoading(false);
      }
    };
    loadUserData();
  }, [navigate]);

  const refreshWalletData = async () => {
    try {
      const user = await fetchUserData();
      setUserData(user);

      if (user.wallet && user.wallet.length > 0) {
        // Get current market data for all cryptos in wallet
        const cryptoIds = user.wallet.map((item) => item.cryptoId);
        const marketData = await fetchCryptoDetailsDatabase(
          cryptoIds,
          "watchlist"
        );

        // Merge wallet data with current market data
        const enrichedWalletData = user.wallet.map((walletItem) => {
          const marketInfo = marketData.find(
            (crypto) => crypto.id === walletItem.cryptoId
          );

          return {
            ...walletItem,
            // Map the correct field names
            coin: walletItem.cryptoName,
            symbol: walletItem.cryptoSymbol,
            quantity: walletItem.amount,
            imageUrl: marketInfo?.image,
            currentPrice: marketInfo?.current_price || 0,
            change24h: marketInfo?.price_change_percentage_24h || 0,
            purchasePrice:
              walletItem.purchasePrice || marketInfo?.current_price || 0,
          };
        });

        setWalletData(enrichedWalletData);

        // Calculate total portfolio value and change
        const total = enrichedWalletData.reduce((sum, item) => {
          return (
            sum +
            parseFloat(item.currentPrice || 0) * parseFloat(item.quantity || 0)
          );
        }, 0);

        const totalChange = enrichedWalletData.reduce((sum, item) => {
          const itemValue =
            parseFloat(item.currentPrice || 0) *
            parseFloat(item.quantity || 0);
          const change = parseFloat(item.change24h || 0);
          return sum + (itemValue * change) / 100;
        }, 0);

        setTotalValue(total);
        setTotalChange24h(totalChange);
      } else {
        setWalletData([]);
        setTotalValue(0);
        setTotalChange24h(0);
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
      if (err.message.includes("Unauthorized")) {
        navigate("/");
      } else {
        setError(err.message || "Failed to refresh wallet data");
      }
    }
  };

  const openTradeModal = (item) => {
    setTradeItem(item);
    setShowTradeModal(true);
  };

  const closeTradeModal = () => {
    setTradeItem(null);
    setShowTradeModal(false);
  };

  const WalletItem = ({ item }) => {
    // Safely parse numeric values with fallbacks
    const currentPrice = parseFloat(item.currentPrice) || 0;
    const purchasePrice =
      parseFloat(item.purchasePrice || item.currentPrice) || currentPrice || 0;
    const quantity = parseFloat(item.quantity || item.amount) || 0;

    const currentValue = currentPrice * quantity;
    const purchaseValue = purchasePrice * quantity;
    const totalProfitLoss = currentValue - purchaseValue;
    const profitLossPercent =
      purchaseValue > 0 ? (totalProfitLoss / purchaseValue) * 100 : 0;

    const signed = (value) =>
      `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatAUD(Math.abs(value), { cents: true })}`;
    const tone = (value) => (value > 0 ? "text-up" : value < 0 ? "text-down" : "text-muted");
    const symbol = (item.symbol || item.cryptoSymbol || "N/A").toUpperCase();

    return (
      <tr className="border-t border-rule">
        <td className="px-2 sm:px-3 py-3">
          <div className="flex items-center gap-2">
            <img
              src={item.imageUrl || "/default-crypto-icon.png"}
              alt=""
              className="h-6 w-6 object-contain"
              onError={(e) => {
                e.target.src = "/default-crypto-icon.png";
              }}
            />
            <div className="min-w-0">
              <span className="text-cream">{item.coin || item.cryptoName || symbol}</span>{" "}
              <span className="text-sm text-muted">{symbol}</span>
            </div>
          </div>
        </td>
        <td className="hidden px-2 sm:px-3 py-2.5 text-right md:table-cell">{quantity.toLocaleString("en-AU")}</td>
        <td className="hidden px-2 sm:px-3 py-2.5 text-right text-muted md:table-cell">{formatAUD(purchasePrice, { cents: true })}</td>
        <td className="hidden px-2 sm:px-3 py-2.5 text-right md:table-cell">{formatAUD(currentPrice, { cents: true })}</td>
        <td className="px-2 sm:px-3 py-2.5 text-right">
          {formatAUD(currentValue, { cents: true })}
          <div className={cn("text-sm sm:hidden", tone(totalProfitLoss))}>{signed(totalProfitLoss)}</div>
        </td>
        <td className="hidden px-2 sm:px-3 py-2.5 text-right sm:table-cell">
          <PriceChange value={item.change24h || 0} className="font-normal" />
        </td>
        <td className={cn("hidden px-2 sm:table-cell sm:px-3 py-2.5 text-right", tone(totalProfitLoss))}>
          <div>{signed(totalProfitLoss)}</div>
          <div className="text-sm">
            ({profitLossPercent > 0 ? "+" : ""}
            {profitLossPercent.toFixed(2)}%)
          </div>
        </td>
        <td className="px-2 sm:px-3 py-2.5 text-right">
          <Button
            variant="outline"
            size="sm"
            onClick={() => openTradeModal(item)}
            aria-label={`Trade ${symbol}`}
          >
            Trade
          </Button>
        </td>
      </tr>
    );
  };

  const TradeModal = ({ item, onClose, onSuccess }) => {
    const [tradeType, setTradeType] = useState("buy");
    const [amount, setAmount] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [tradeError, setTradeError] = useState(null);

    const currentQuantity =
      parseFloat(item?.quantity ?? item?.amount ?? 0) || 0;
    const currentPrice = parseFloat(item?.currentPrice) || 0;

    const parsedAmount = parseFloat(amount);
    const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

    const nextQuantity = isValidAmount
      ? tradeType === "buy"
        ? currentQuantity + parsedAmount
        : Math.max(currentQuantity - parsedAmount, 0)
      : currentQuantity;

    const quantityDifference = nextQuantity - currentQuantity;
    const nextValue = nextQuantity * currentPrice;
    const valueDelta = quantityDifference * currentPrice;

    const handleTradeTypeChange = (type) => {
      setTradeType(type);
      if (tradeError) setTradeError(null);
    };

    const handleAmountChange = (value) => {
      setAmount(value);
      if (tradeError) setTradeError(null);
    };

    const handleSubmit = async () => {
      if (!item) return;

      if (!isValidAmount) {
        setTradeError("Enter a valid quantity greater than zero.");
        return;
      }

      if (tradeType === "sell" && parsedAmount > currentQuantity) {
        setTradeError("You can't sell more than you currently hold.");
        return;
      }

      try {
        setIsSubmitting(true);
        const normalizedQuantity = Number(nextQuantity.toFixed(8));
        await updateCryptoAmount(item, normalizedQuantity);
        message.success(
          `Trade successful — holdings updated for ${
            item.symbol?.toUpperCase() || item.coin || "your asset"
          }`
        );
        await onSuccess?.();
        onClose();
      } catch (err) {
        console.error("Trade error:", err);
        const errorMessage = err?.message || "Unable to complete the trade.";
        setTradeError(errorMessage);
        message.error(errorMessage);
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 bg-screen/80 flex justify-center items-center z-50 px-4">
        <div className="relative w-full max-w-lg border border-neutral-300 bg-panel p-6">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 p-2 hover:bg-neutral-100 rounded-full transition-colors"
            aria-label="Close trade modal"
            disabled={isSubmitting}
          >
            <svg
              className="w-5 h-5 text-neutral-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-primary-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-neutral-900">
              Trade {item?.coin || item?.cryptoName}
            </h2>
            <p className="text-neutral-600 mt-1">
              Adjust your holdings for {item?.symbol?.toUpperCase()}
            </p>
          </div>

          <div className="flex items-center gap-3 mb-6">
            {["buy", "sell"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleTradeTypeChange(type)}
                className={cn(
                  "flex-1 px-4 py-2 rounded-xl border text-sm font-semibold transition-all",
                  tradeType === type
                    ? "bg-primary-600 text-white border-primary-600 shadow-md"
                    : "bg-neutral-100 text-neutral-600 border-transparent hover:bg-neutral-200"
                )}
                disabled={isSubmitting}
              >
                {type === "buy" ? "Buy" : "Sell"}
              </button>
            ))}
          </div>

          <div className="space-y-5">
            <Input
              label="Amount"
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(event) => handleAmountChange(event.target.value)}
              placeholder="Enter quantity"
            />

            {tradeError && (
              <p className="text-sm text-danger-600" role="alert">
                {tradeError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-50 rounded-2xl p-4">
              <div>
                <p className="text-xs text-neutral-500 mb-1">Current Holdings</p>
                <p className="text-base font-semibold text-neutral-900">
                  {currentQuantity.toLocaleString()} {item?.symbol?.toUpperCase()}
                </p>
                <p className="text-xs text-neutral-500">
                  ${
                    (currentQuantity * currentPrice).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  }
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 mb-1">After Trade</p>
                <p className="text-base font-semibold text-neutral-900">
                  {nextQuantity.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 8,
                  })}{" "}
                  {item?.symbol?.toUpperCase()}
                </p>
                <p
                  className={cn(
                    "text-xs",
                    valueDelta > 0
                      ? "text-success-600"
                      : valueDelta < 0
                      ? "text-danger-600"
                      : "text-neutral-500"
                  )}
                >
                  {valueDelta > 0 ? "+" : ""}$
                  {Math.abs(valueDelta).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  {" "}(Value)
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-500">Price (est.)</p>
                <p className="text-sm font-semibold text-neutral-900">
                  ${currentPrice.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: currentPrice < 1 ? 6 : 2,
                  })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-neutral-500">Post-Trade Value</p>
                <p className="text-sm font-semibold text-neutral-900">
                  ${nextValue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:justify-end gap-3">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
              className="sm:w-auto w-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              loading={isSubmitting}
              disabled={
                !isValidAmount ||
                (tradeType === "sell" && parsedAmount > currentQuantity) ||
                isSubmitting
              }
              className="sm:w-auto w-full"
            >
              Confirm Trade
            </Button>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 pb-16 pt-10 sm:px-6" aria-label="Loading your wallet">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-5 w-96 max-w-full" />
        <div className="flex gap-10 pt-4">
          <Skeleton className="h-14 w-48" />
          <Skeleton className="h-14 w-40" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  const gain = totalValue - totalCost;
  const signedAUD = (value) =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatAUD(Math.abs(value), { cents: true })}`;
  const toneOf = (value) => (value > 0 ? "text-up" : value < 0 ? "text-down" : "text-cream");

  return (
    <div className="px-4 pb-16 pt-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="My Crypto Wallet"
          purpose="The coins you own: what you paid, what they're worth now, and your gain or loss."
          actions={
            walletData.length > 0 ? (
              <Button onClick={() => setShowAddModal(true)}>Add Crypto</Button>
            ) : null
          }
        />

        {walletData.length > 0 && (
          <section aria-labelledby="wallet-overview" className="mb-10">
            <h2 id="wallet-overview" className="sr-only">
              Overview
            </h2>
            <dl className="flex flex-wrap gap-x-14 gap-y-6">
              <div>
                <dt className="text-sm text-muted">Worth now</dt>
                <dd className="mt-1 font-display text-[2.75rem] leading-none sm:text-[3.5rem] tabular">
                  {formatAUD(totalValue, { cents: true })}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Change today</dt>
                <dd className={cn("mt-1 font-display text-[2.75rem] leading-none sm:text-[3.5rem] tabular", toneOf(totalChange24h))}>
                  {signedAUD(totalChange24h)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Gain or loss since you bought</dt>
                <dd className={cn("mt-1 font-display text-[2.75rem] leading-none sm:text-[3.5rem] tabular", toneOf(gain))}>
                  {signedAUD(gain)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {error && (
          <BitMessage
            mood="error"
            title="Error Loading Wallet"
            className="mb-6 border-y border-rule"
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setError(null);
                  window.location.reload();
                }}
              >
                Retry
              </Button>
            }
          >
            {error}
          </BitMessage>
        )}

        {walletData.length === 0 ? (
          <BitMessage
            mood="empty"
            title="Your wallet is empty"
            className="border-y border-rule"
            action={
              <Button onClick={() => setShowAddModal(true)} size="lg">
                Add Your First Crypto
              </Button>
            }
          >
            Add a coin you own and CryptoChat will track what it's worth.
          </BitMessage>
        ) : (
          <section aria-labelledby="wallet-holdings">
            <h2 id="wallet-holdings" className="mb-3 text-sm font-medium text-muted">
              Your Holdings
            </h2>
            <div className="overflow-x-auto border-b border-rule">
              <table className="w-full tabular">
                <thead>
                  <tr className="text-sm text-muted">
                    <th className="px-2 sm:px-3 py-2 text-left font-normal">Coin</th>
                    <th className="hidden px-2 sm:px-3 py-2 text-right font-normal md:table-cell">Amount</th>
                    <th className="hidden px-2 sm:px-3 py-2 text-right font-normal md:table-cell">You paid (avg)</th>
                    <th className="hidden px-2 sm:px-3 py-2 text-right font-normal md:table-cell">Price now</th>
                    <th className="px-2 sm:px-3 py-2 text-right font-normal">Worth now</th>
                    <th className="hidden px-2 sm:px-3 py-2 text-right font-normal sm:table-cell">Today</th>
                    <th className="hidden px-2 sm:table-cell sm:px-3 py-2 text-right font-normal">Gain / loss</th>
                    <th className="px-2 sm:px-3 py-2">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {walletData.map((item, index) => (
                    <WalletItem key={`${item.coin}-${index}`} item={item} />
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-muted">
              Trade records a buy or sell in this wallet. No real money moves.
            </p>
          </section>
        )}
      </div>

      {showTradeModal && tradeItem && (
        <TradeModal
          item={tradeItem}
          onClose={closeTradeModal}
          onSuccess={refreshWalletData}
        />
      )}

      {/* Add Crypto Modal */}
      {showAddModal && (
        <AddModal
          closeModal={() => setShowAddModal(false)}
          onSuccess={refreshWalletData}
          modalType="wallet"
          userData={_userData}
        />
      )}
    </div>
  );
};

export default WalletPage;
