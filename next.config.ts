import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't write an AGENTS.md file into the project when the dev server starts.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
