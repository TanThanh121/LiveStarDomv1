import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      // Them domain/IP VPS cua ban vao day sau khi deploy
      // {
      //   protocol: "http",
      //   hostname: "103.xxx.xxx.xxx",
      //   pathname: "/**",
      // },
    ],
  },
};

export default nextConfig;
