import React, { useEffect, useMemo, useState } from "react";
import { message } from "antd";
import { useNavigate } from "react-router-dom";
import { fetchUserData, updateCryptoAmount } from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import { Card, Button, Skeleton, PriceChange, Input, BitMessage } from "../components/ui";
import { cn } from "../utils/cn";
import AddModal from "../components/AddModal.jsx";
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

  const averageChange24h = useMemo(() => {
    if (walletData.length === 0) return 0;

    const totalChange = walletData.reduce((sum, item) => {
      const change = parseFloat(item.change24h);
      return sum + (Number.isFinite(change) ? change : 0);
    }, 0);

    return totalChange / walletData.length;
  }, [walletData]);

  useEffect(() => {
    document.title = "My Wallet - CryptoChat";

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
      <tr className="border-t border-rule hover:bg-selected">
        <td className="px-3 py-2.5">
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
              <strong>{symbol}</strong>{" "}
              <span className="hidden text-muted lg:inline">{item.coin || item.cryptoName || "Unknown Crypto"}</span>
            </div>
          </div>
        </td>
        <td className="hidden px-3 py-2.5 text-right md:table-cell">{quantity.toLocaleString("en-AU")}</td>
        <td className="hidden px-3 py-2.5 text-right text-muted md:table-cell">{formatAUD(purchasePrice, { cents: true })}</td>
        <td className="hidden px-3 py-2.5 text-right md:table-cell">{formatAUD(currentPrice, { cents: true })}</td>
        <td className="px-3 py-2.5 text-right font-bold">{formatAUD(currentValue, { cents: true })}</td>
        <td className="px-3 py-2.5 text-right">
          <PriceChange value={item.change24h || 0} />
        </td>
        <td className={cn("px-3 py-2.5 text-right", tone(totalProfitLoss))}>
          <div className="font-bold">{signed(totalProfitLoss)}</div>
          <div className="text-xs">
            ({profitLossPercent > 0 ? "+" : ""}
            {profitLossPercent.toFixed(2)}%)
          </div>
        </td>
        <td className="px-3 py-2.5 text-right">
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
        <div className="relative w-full max-w-lg border border-amber bg-panel p-6">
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
      <div className="min-h-screen p-4">
        <div className="mx-auto max-w-6xl">
          {/* Header Skeleton */}
          <div className="mb-6">
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64 mb-6" />

            {/* Portfolio Overview Skeleton */}
            <Card className="p-6 mb-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-32" />
                </div>
                <div>
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-6 w-20" />
                </div>
                <div>
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-6 w-24" />
                </div>
              </div>
            </Card>
          </div>

          {/* Holdings Skeleton */}
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex items-center gap-3 mb-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-24 mb-1" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <div className="text-right">
                    <Skeleton className="h-4 w-16 mb-1" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Skeleton className="h-4 w-20 mb-1" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-20 mb-1" />
                    <Skeleton className="h-6 w-24" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1>My Crypto Wallet</h1>
            <p className="mt-1 text-muted">{"// track and manage your holdings, priced in AUD."}</p>
          </div>
          {walletData.length > 0 && (
            <Button onClick={() => setShowAddModal(true)} className="hidden md:flex">
              Add Crypto
            </Button>
          )}
        </div>

        {walletData.length > 0 && (
          <section className="term-panel-focus mb-4" aria-labelledby="wallet-overview">
            <h2 id="wallet-overview" className="term-title-focus">
              Portfolio Overview
            </h2>
            <dl className="grid grid-cols-1 divide-rule md:grid-cols-3 md:divide-x">
              <div className="px-4 py-3">
                <dt className="term-label">Total Value (AUD)</dt>
                <dd className="mt-1 font-display text-5xl leading-none text-amber tabular">
                  {formatAUD(totalValue, { cents: true })}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="term-label">24h Change</dt>
                <dd
                  className={cn(
                    "mt-1 font-display text-5xl leading-none tabular",
                    totalChange24h > 0 ? "text-up" : totalChange24h < 0 ? "text-down" : "text-cream"
                  )}
                >
                  {totalChange24h > 0 ? "+" : totalChange24h < 0 ? "−" : ""}
                  {formatAUD(Math.abs(totalChange24h), { cents: true })}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="term-label">Holdings</dt>
                <dd className="mt-1 font-display text-5xl leading-none text-cream">
                  {walletData.length} Crypto{walletData.length > 1 ? "s" : ""}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Error Display */}
        {error && (
          <Card title="Error Loading Wallet" className="mb-4">
            <BitMessage
              mood="error"
              title="Error Loading Wallet"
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
          </Card>
        )}

        {/* Holdings */}
        {walletData.length === 0 ? (
          <Card title="Holdings">
            <BitMessage
              mood="empty"
              title="Your wallet is empty"
              action={
                <Button onClick={() => setShowAddModal(true)} size="lg">
                  Add Your First Crypto
                </Button>
              }
            >
              Start building your crypto portfolio by adding your first cryptocurrency
            </BitMessage>
          </Card>
        ) : (
          <section className="term-panel" aria-labelledby="wallet-holdings">
            <h2 id="wallet-holdings" className="term-title">
              Your Holdings
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular">
                <thead>
                  <tr className="text-xs uppercase text-muted">
                    <th className="px-3 py-2 text-left font-medium">Asset</th>
                    <th className="hidden px-3 py-2 text-right font-medium md:table-cell">Qty</th>
                    <th className="hidden px-3 py-2 text-right font-medium md:table-cell">Avg cost</th>
                    <th className="hidden px-3 py-2 text-right font-medium md:table-cell">Last</th>
                    <th className="px-3 py-2 text-right font-medium">Value</th>
                    <th className="px-3 py-2 text-right font-medium">24h</th>
                    <th className="px-3 py-2 text-right font-medium">P&amp;L</th>
                    <th className="px-3 py-2">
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
            <div className="border-t border-rule p-3 md:hidden">
              <Button onClick={() => setShowAddModal(true)} className="w-full" size="lg">
                Add Crypto
              </Button>
            </div>
          </section>
        )}

        {/* Quick Stats */}
        {walletData.length > 0 && (
          <Card title="Quick Stats" className="mt-4">
            <div className="grid grid-cols-2 gap-4 p-3 md:grid-cols-4">
              <div>
                <p className="text-sm text-neutral-500 mb-1">Best Performer</p>
                <p className="font-semibold text-success-600">
                  {walletData.length > 0
                    ? walletData
                        .reduce((best, current) =>
                          parseFloat(current.change24h || 0) >
                          parseFloat(best.change24h || 0)
                            ? current
                            : best
                        )
                        .symbol?.toUpperCase() || "N/A"
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-neutral-500 mb-1">Worst Performer</p>
                <p className="font-semibold text-danger-600">
                  {walletData.length > 0
                    ? walletData
                        .reduce((worst, current) =>
                          parseFloat(current.change24h || 0) <
                          parseFloat(worst.change24h || 0)
                            ? current
                            : worst
                        )
                        .symbol?.toUpperCase() || "N/A"
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-neutral-500 mb-1">Largest Holding</p>
                <p className="font-semibold text-neutral-900">
                  {walletData.length > 0
                    ? walletData
                        .reduce((largest, current) => {
                          const currentValue =
                            parseFloat(current.currentPrice || 0) *
                            parseFloat(current.quantity || 0);
                          const largestValue =
                            parseFloat(largest.currentPrice || 0) *
                            parseFloat(largest.quantity || 0);
                          return currentValue > largestValue
                            ? current
                            : largest;
                        })
                        .symbol?.toUpperCase() || "N/A"
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-neutral-500 mb-1">Avg. Change</p>
                <PriceChange value={averageChange24h} size="sm" />
              </div>
            </div>
          </Card>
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
