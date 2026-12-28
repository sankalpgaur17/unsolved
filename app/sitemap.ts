import { published } from "../lib/public";
import { origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return [
    { url: origin + "/" },
    { url: origin + "/about" },
    { url: origin + "/list-your-product" },
    { url: origin + "/privacy" },
    { url: origin + "/terms" },
    { url: origin + "/how-it-works" },
    ...(await published()).map((p) => ({
      url: origin + pathFor(p.id),
      lastModified: Number.isFinite(p.time) ? new Date(p.time) : undefined,
    })),
  ];
}
