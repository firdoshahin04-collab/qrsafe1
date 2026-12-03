import type { NextConfig } from "next";

/**
 * Gatchi (gatchi.ai) domain-ownership proof via verification file.
 * The *.space-z.ai DNS zone is platform-managed (Alibaba Cloud DNS) so a
 * TXT record cannot be added there; Gatchi's docs accept a small HTTP
 * verification file as an alternative. All likely file paths are rewritten
 * to /api/gatchi-verification which returns the plain-text token.
 */
const GATCHI_VERIFY_PATHS = [
  "/.well-known/gatchi-challenge.txt",
  "/.well-known/gatchi-verification.txt",
  "/.well-known/gatchi-challenge",
  "/.well-known/gatchi-verification",
  "/gatchi-challenge.txt",
  "/gatchi-verification.txt",
];

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  async rewrites() {
    return GATCHI_VERIFY_PATHS.map((source) => ({
      source,
      destination: "/api/gatchi-verification",
    }));
  },
};

export default nextConfig;
