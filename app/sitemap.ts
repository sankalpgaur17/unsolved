import { published } from "../lib/public";
import { origin, pathFor } from "../lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return [
    { url: origin + "/" },
    { url: origin + "/about" },
    ...(await published()).map((p) => ({ url: origin + pathFor(p.id) })),
  ];
}
