import { useEffect } from "react";

// Sets the browser tab title, e.g. "Watchlist - CryptoChat".
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} - CryptoChat` : "CryptoChat";
  }, [title]);
}
