import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // 一覧は / にまとめた。?tag= はそのまま引き継がれる
      { source: "/works", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
