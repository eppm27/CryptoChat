import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { fetchUserData } from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import { isDemoMode } from "../demo/demoStore";
import { cn } from "../utils/cn";

// Pages, each with the number key that opens it.
const NAV_ITEMS = [
  { key: "1", path: "/dashboard", label: "Dash" },
  { key: "2", path: "/chat", label: "Chat" },
  { key: "3", path: "/watchlist", label: "Watch" },
  { key: "4", path: "/wallet", label: "Wallet" },
  { key: "5", path: "/news", label: "News" },
  { key: "6", path: "/cryptos", label: "Explore" },
  { key: "7", path: "/saved", label: "Saved" },
  { key: "9", path: "/profile", label: "Profile" },
];

const PHONE_ITEMS = ["/dashboard", "/chat", "/watchlist", "/wallet", "/profile"];

const isActivePath = (pathname, path) =>
  pathname === path ||
  (path === "/chat" && pathname.startsWith("/chat")) ||
  (path === "/cryptos" && pathname.startsWith("/cryptoDetails")) ||
  (path === "/profile" && pathname === "/editProfile");

const isTyping = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const useClock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  return useMemo(() => {
    const parts = new Intl.DateTimeFormat("en-AU", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZoneName: "short",
    }).formatToParts(now);
    const get = (type) => parts.find((p) => p.type === type)?.value || "";
    return `${get("weekday")} ${get("day")} ${get("month")} ${get("hour")}:${get("minute")} ${get("timeZoneName")}`.toUpperCase();
  }, [now]);
};

// Keyboard shortcuts: number keys open pages, "/" jumps to the command line, "?" shows help.
const useShortcuts = (setHelpOpen) => {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (event.key === "Escape") {
        setHelpOpen(false);
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setHelpOpen((open) => !open);
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        const input = document.querySelector("[data-command-input]");
        if (input) input.focus();
        else navigate("/chat");
        return;
      }
      const item = NAV_ITEMS.find((nav) => nav.key === event.key);
      if (item) {
        event.preventDefault();
        setHelpOpen(false);
        navigate(item.path);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, setHelpOpen]);
};

const Ticker = () => {
  const [coins, setCoins] = useState([]);
  useEffect(() => {
    let mounted = true;
    fetchCryptoDetailsDatabase([], "default")
      .then((data) => {
        if (!mounted || !Array.isArray(data)) return;
        const top = [...data]
          .filter((coin) => Number.isFinite(Number(coin.current_price)))
          .sort((a, b) => (Number(b.market_cap) || 0) - (Number(a.market_cap) || 0))
          .slice(0, 10);
        setCoins(top);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (coins.length === 0) return null;

  const item = (coin, copy) => {
    const change = Number(coin.price_change_percentage_24h);
    const up = change >= 0;
    return (
      <Link
        key={`${copy}-${coin.id}`}
        to={`/cryptoDetails/${coin.id}`}
        tabIndex={copy ? -1 : undefined}
        aria-hidden={copy ? "true" : undefined}
        className="shrink-0 hover:underline"
      >
        <span className="text-amber">{String(coin.symbol).toUpperCase()}</span>{" "}
        <span className="tabular">
          {Number(coin.current_price).toLocaleString("en-AU", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>{" "}
        {Number.isFinite(change) && (
          <span className={up ? "text-up" : "text-down"}>
            {up ? "▲ +" : "▼ "}
            {change.toFixed(2)}%
          </span>
        )}
      </Link>
    );
  };

  return (
    <div
      className="group relative overflow-hidden border-b border-rule text-xs"
      aria-label="Price ticker, Australian dollars"
      role="region"
    >
      <div className="flex w-max gap-8 whitespace-nowrap px-4 py-1.5 motion-safe:animate-[ticker_60s_linear_infinite] group-hover:[animation-play-state:paused]">
        {coins.map((coin) => item(coin, false))}
        {coins.map((coin) => item(coin, true))}
      </div>
      <style>{`@keyframes ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
};

const HelpPanel = ({ onClose }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-screen/80 p-4" onClick={onClose}>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keys-title"
      className="term-panel-focus w-full max-w-md"
      onClick={(e) => e.stopPropagation()}
    >
      <h2 id="keys-title" className="term-title-focus">
        Keys <span>[ESC] close</span>
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 p-5 text-sm">
        {NAV_ITEMS.map((item) => (
          <React.Fragment key={item.key}>
            <dt className="text-amber">{item.key}</dt>
            <dd>{item.label}</dd>
          </React.Fragment>
        ))}
        <dt className="text-amber">/</dt>
        <dd>Command line (or chat)</dd>
        <dt className="text-amber">?</dt>
        <dd>This help</dd>
      </dl>
      <p className="border-t border-rule px-5 py-3 text-xs text-muted">
        Keys work anywhere you aren&apos;t typing. Everything can also be clicked or tapped.
      </p>
    </div>
  </div>
);

const Navigation = () => {
  const location = useLocation();
  const clock = useClock();
  const [user, setUser] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  useShortcuts(setHelpOpen);

  useEffect(() => {
    let mounted = true;
    fetchUserData()
      .then((data) => mounted && setUser(data))
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const demo = isDemoMode();
  const name = (user?.firstName || "you").toUpperCase();

  return (
    <>
      <header className="border-b border-rule">
        <a
          href="#main"
          className="absolute left-2 top-[-60px] z-[70] bg-amber px-3 py-2 font-bold text-screen focus:top-2"
        >
          Skip to content
        </a>
        <div className="flex flex-wrap items-center justify-between gap-x-6 bg-amber px-4 py-1 text-xs font-bold text-screen">
          <Link to="/dashboard" className="hover:underline">
            ■ CRYPTOCHAT//TERM
          </Link>
          <span className="hidden sm:inline">
            AUD · {clock} · {demo ? "DEMO DATA" : "FEED ● LIVE"} · USER {name}
          </span>
          <span className="sm:hidden">AUD · {demo ? "DEMO" : "● LIVE"}</span>
        </div>

        <nav aria-label="Main" className="no-scrollbar flex gap-0.5 overflow-x-auto px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(location.pathname, item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? "page" : undefined}
                aria-keyshortcuts={item.key}
                className={cn(
                  "inline-flex min-h-[36px] shrink-0 items-center gap-2 px-3 text-sm uppercase",
                  item.path === "/profile" && "ml-auto",
                  active ? "bg-amber font-bold text-screen" : "text-cream hover:text-amber"
                )}
              >
                <span
                  className={cn(
                    "border px-1 text-xs leading-5",
                    active ? "border-screen" : "border-muted text-amber"
                  )}
                >
                  {item.key}
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="hidden min-h-[36px] shrink-0 items-center gap-2 px-3 text-sm uppercase text-cream hover:text-amber md:inline-flex"
            aria-keyshortcuts="?"
          >
            <span className="border border-muted px-1 text-xs leading-5 text-amber">?</span>
            Keys
          </button>
        </nav>
        <Ticker />
      </header>

      <nav
        aria-label="Main, phone"
        className="safe-area-bottom fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 border-t border-amber bg-screen md:hidden"
      >
        {NAV_ITEMS.filter((item) => PHONE_ITEMS.includes(item.path)).map((item) => {
          const active = isActivePath(location.pathname, item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center text-xs uppercase",
                active ? "bg-amber font-bold text-screen" : "text-cream"
              )}
            >
              <span className={active ? "" : "text-amber"}>{item.key}</span>
              {item.path === "/profile" ? "Me" : item.label}
            </Link>
          );
        })}
      </nav>

      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
    </>
  );
};

export default Navigation;
