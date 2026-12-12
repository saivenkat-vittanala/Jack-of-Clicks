import { useEffect } from "react";

declare global {
  interface Window { __liveScripts?: boolean }
}

/** Loads the live site's interaction bundle once, after the page markup is in place. */
export function useLiveScripts(version: string) {
  useEffect(() => {
    if (window.__liveScripts) return;
    window.__liveScripts = true;
    const script = document.createElement("script");
    script.src = `/live/site.js?v=${version}`;
    script.async = false;
    document.body.appendChild(script);
  }, [version]);
}
