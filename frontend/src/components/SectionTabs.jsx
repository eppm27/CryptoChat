import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../utils/cn";

// The smaller pages that sit inside a main section, shown as quiet tabs under the page title.
const SECTIONS = {
  coins: [
    { path: "/cryptos", label: "All coins" },
    { path: "/watchlist", label: "Watchlist" },
    { path: "/news", label: "News" },
  ],
  bit: [
    { path: "/chat", label: "Chats" },
    { path: "/saved", label: "Saved questions" },
  ],
};

export default function SectionTabs({ section, className }) {
  const { pathname } = useLocation();
  const items = SECTIONS[section] || [];
  return (
    <nav aria-label="In this section" className={cn("flex flex-wrap gap-x-6 gap-y-1", className)}>
      {items.map((item) => {
        const active = pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[40px] items-center",
              active ? "text-cream shadow-[inset_0_-2px_0_#FFB000]" : "text-muted hover:text-cream"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
