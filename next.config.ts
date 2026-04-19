import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "item-shopping.c.yimg.jp" },
      { protocol: "https", hostname: "shopping.c.yimg.jp" },
      { protocol: "https", hostname: "thumbnail.image.rakuten.co.jp" },
      { protocol: "https", hostname: "tshop.r10s.jp" },
    ],
  },
};

export default nextConfig;
