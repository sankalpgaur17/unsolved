"use client";
import { useEffect } from "react";
// Load existing interactive controllers in order after React hydration.
export default function Enhance() {
  useEffect(() => {
    if (document.querySelector("[data-community-script]")) return;
    for (const src of [
      "/icons.js",
      "/app.js?v=14",
      "/account.js?v=14",
      "/discovery.js?v=14",
    ]) {
      const script = document.createElement("script");
      script.async = false;
      script.src = src;
      script.dataset.communityScript = "";
      document.body.appendChild(script);
    }
  }, []);
  return null;
}
