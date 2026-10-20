import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Auth-gated SaaS: routes render per request from the session, so Next 16's
     cache-components prerendering is intentionally disabled. */
  cacheComponents: false,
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
