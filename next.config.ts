import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phones on the LAN hit the machine by IP; allow their Origin for server actions
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "172.20.167.44",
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
