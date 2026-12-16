import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { isDemoMode } from "../demo/demoStore";
import { cn } from "../utils/cn";

// The four main places, plus Profile. Other pages live inside them (see SectionTabs).
const MAIN_ITEMS = [
  { path: "/dashboard", label: "Home" },
  { path: "/chat", label: "Ask Bit" },
  { path: "/cryptos", label: "Coins" },
  { path: "/wallet", label: "Wallet" },
];

// Keyboard shortcuts, listed only in the help window.
const SHORTCUTS = [
  { key: "1", path: "/dashboard", label: "Home" },
  { key: "2", path: "/chat", label: "Ask Bit" },
  { key: "3", path: "/cryptos", label: "Coins" },
  { key: "4", path: "/wallet", label: "Wallet" },
  { key: "5", path: "/watchlist", label: "Watchlist" },
  { key: "6", path: "/news", label: "News" },
  { key: "7", path: "/saved", label: "Saved questions" },
  { key: "9", path: "/profile", label: "Profile" },
];

const SECTION_OF = {
  "/chat": "/chat",
  "/saved": "/chat",
  "/cryptos": "/cryptos",
  "/cryptoDetails": "/cryptos",
  "/watchlist": "/cryptos",
  "/news": "/cryptos",
  "/editProfile": "/profile",
};

const sectionFor = (pathname) => {
  const root = "/" + (pathname.split("/")[1] || "");
  return SECTION_OF[root] || root;
};

const isTyping = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

// Keyboard shortcuts: number keys open pages, "/" jumps to the question box, "?" shows help.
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
        else {
          navigate("/chat/new", { state: { isNewChat: true } });
          // The chat page loads on demand: focus its box once it's there.
          setTimeout(() => document.querySelector("[data-command-input]")?.focus(), 600);
        }
        return;
      }
      const item = SHORTCUTS.find((nav) => nav.key === event.key);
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

const HelpPanel = ({ onClose }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-screen/80 p-4" onClick={onClose}>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keys-title"
      className="term-panel w-full max-w-md bg-panel"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="term-title">
        <h2 id="keys-title">Keyboard shortcuts</h2>
        <button type="button" onClick={onClose} className="text-muted hover:text-amber">
          Close
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 p-5">
        {SHORTCUTS.map((item) => (
          <React.Fragment key={item.key}>
            <dt className="text-amber">{item.key}</dt>
            <dd>{item.label}</dd>
          </React.Fragment>
        ))}
        <dt className="text-amber">/</dt>
        <dd>Jump to the question box</dd>
        <dt className="text-amber">?</dt>
        <dd>Show or hide this list</dd>
      </dl>
      <p className="border-t border-rule px-5 py-3 text-sm text-muted">
        Shortcuts work anywhere you aren&apos;t typing. Esc closes this.
      </p>
    </div>
  </div>
);

const Navigation = () => {
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);
  useShortcuts(setHelpOpen);

  const demo = isDemoMode();
  const section = sectionFor(location.pathname);
  const linkClass = (active) =>
    cn(
      "inline-flex min-h-[44px] shrink-0 items-center px-3",
      active ? "text-cream shadow-[inset_0_-2px_0_#FFB000]" : "text-muted hover:text-cream"
    );

  return (
    <>
      <header className="border-b border-rule">
        <a
          href="#main"
          className="absolute left-2 top-[-60px] z-[70] bg-amber px-3 py-2 font-bold text-screen focus:top-2"
        >
          Skip to content
        </a>
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:px-6">
          <Link to="/dashboard" className="font-display text-[28px] leading-none text-amber">
            CryptoChat
          </Link>
          <nav aria-label="Main" className="hidden flex-1 justify-center gap-1 md:flex">
            {MAIN_ITEMS.map((item) => {
              const active = section === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={linkClass(active)}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {demo && (
              // Plain text, not a box, so it doesn't look like a button.
              <span
                className="whitespace-nowrap px-2 text-sm text-muted"
                title="This is a demo account with made-up coins. Nothing here is real money."
              >
                Demo<span className="hidden sm:inline"> · sample data</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="hidden min-h-[44px] items-center px-2 text-muted hover:text-cream lg:inline-flex"
              aria-keyshortcuts="?"
              title="Keyboard shortcuts (press ?)"
            >
              Shortcuts
            </button>
            <Link
              to="/profile"
              aria-current={section === "/profile" ? "page" : undefined}
              className={linkClass(section === "/profile")}
            >
              Profile
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Main, phone"
        className="safe-area-bottom fixed bottom-0 left-0 right-0 z-50 grid grid-cols-4 border-t border-rule bg-screen md:hidden"
      >
        {MAIN_ITEMS.map((item) => {
          const active = section === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[60px] items-center justify-center text-sm",
                active ? "text-cream shadow-[inset_0_2px_0_#FFB000]" : "text-muted"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
    </>
  );
};

export default Navigation;
