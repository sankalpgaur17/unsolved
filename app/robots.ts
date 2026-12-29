import { origin, preview } from "../lib/seo";

// AI search and assistant crawlers, named so that it is clear they are welcome.
const assistants = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "DuckAssistBot",
  "MistralAI-User",
  "Amazonbot",
  "meta-externalagent",
  "CCBot",
];

export default function robots() {
  const open = { allow: "/", disallow: ["/api", "/_next/data/"] };
  return {
    rules: preview
      ? { userAgent: "*", disallow: "/" }
      : [
          { userAgent: "*", ...open },
          // A crawler with its own group ignores "*", so the same limits are repeated.
          { userAgent: assistants, ...open },
        ],
    sitemap: origin + "/sitemap.xml",
  };
}
