import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 업종·테마는 처음에 /rankings 아래에 있었다(2026-12-04 하루). 그때 주소로 온 요청을 새 주소로 보낸다
  async redirects() {
    return [
      { source: "/rankings/industries", destination: "/industries", permanent: true },
      { source: "/rankings/industries/:no", destination: "/industries/:no", permanent: true },
      { source: "/rankings/themes", destination: "/themes", permanent: true },
      { source: "/rankings/themes/:no", destination: "/themes/:no", permanent: true },
    ];
  },
};

export default nextConfig;
