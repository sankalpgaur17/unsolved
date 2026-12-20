export default {
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
  async headers() {
    return [
      { source: "/api", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};
