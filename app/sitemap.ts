import { published } from "../lib/public";
import { origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return [
    { url: origin + "/" },
    { url: origin + "/about" },
    { url: origin + "/how-it-works" },
    { url: origin + "/questions" },
    ...(await published()).map((p) => ({
      url: origin + pathFor(p.id),
      lastModified: Number.isFinite(p.time) ? new Date(p.time) : undefined,
    })),
  ];
}
