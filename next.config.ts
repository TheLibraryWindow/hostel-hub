import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phones on the LAN + Cloudflare quick tunnels hit the dev server from a
  // non-localhost Origin; without these, /_next assets and HMR return 403 and
  // /demo hangs on “Preparing trip…” (client JS never boots).
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "172.20.167.44",
    "172.20.181.177",
    "*.trycloudflare.com",
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
