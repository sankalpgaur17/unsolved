"use client";
import { useEffect } from "react";
// Load existing interactive controllers in order after React hydration.
export default function Enhance() {
  useEffect(() => {
    if (document.querySelector("[data-community-script]")) return;
    for (const src of [
      "/icons.js",
      "/app.js?v=17",
      "/account.js?v=17",
      "/pages.js?v=17",
      "/badges.js?v=17",
      "/discovery.js?v=17",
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
