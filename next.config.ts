import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next's own button covers the account picture while developing.
  devIndicators: false,
  async redirects() {
    return [{ source: "/library", destination: "/history", permanent: true }];
  },
};

export default nextConfig;
