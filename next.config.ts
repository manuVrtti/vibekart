import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't write an AGENTS.md file into the project when the dev server starts.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Let other websites (like our partner's web app) call the API from the browser.
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, PATCH, DELETE, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "content-type, authorization, apikey, x-api-key" },
        ],
      },
    ];
  },
};

export default nextConfig;
