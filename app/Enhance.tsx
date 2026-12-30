"use client";
import { useEffect } from "react";
// Load existing interactive controllers in order after React hydration.
export default function Enhance() {
  useEffect(() => {
    if (document.querySelector("[data-community-script]")) return;
    for (const src of [
      "/icons.js",
      "/notify.js",
      "/app.js",
      "/dropdown.js",
      "/account.js",
      "/pages.js",
      "/badges.js",
      "/feed.js",
      "/discovery.js",
      "/solvedbox.js",
    ]) {
      const script = document.createElement("script");
      script.async = false;
      script.src = src + "?v=" + process.env.ASSET_V;
      script.dataset.communityScript = "";
      document.body.appendChild(script);
    }
  }, []);
  return null;
}
