// One version per build for our own scripts and styles, so browsers may keep them until the next deploy.
process.env.ASSET_V ||= (
  process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)
).slice(0, 10);
const keep = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];
export default {
  env: { ASSET_V: process.env.ASSET_V },
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
  async rewrites() {
    return [{ source: "/llm.txt", destination: "/llms.txt" }];
  },
  async headers() {
    return [
      { source: "/api", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      {
        source: "/:file([\\w-]+\\.(?:js|css))",
        has: [{ type: "query", key: "v" }],
        headers: keep,
      },
      { source: "/:file(geist-[\\w-]+\\.woff2)", headers: keep },
    ];
  },
};
