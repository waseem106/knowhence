import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/library", destination: "/history", permanent: true }];
  },
};

export default nextConfig;
