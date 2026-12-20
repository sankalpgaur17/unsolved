import { origin, preview } from "../lib/seo";
export default function robots() {
  return {
    rules: preview
      ? { userAgent: "*", disallow: "/" }
      : { userAgent: "*", allow: "/", disallow: ["/api", "/_next/data/"] },
    sitemap: origin + "/sitemap.xml",
  };
}
