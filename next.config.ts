import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
    serverActions: {
      // Server actions accept 1 MB by default. Receipt photos are shrunk in
      // the browser to at most 3 MB (lib/scan-limits.ts); this leaves room
      // for the form's own overhead. Keep it under 4.5 MB: that's the most
      // a Vercel function accepts, whatever this says.
      bodySizeLimit: "4mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
