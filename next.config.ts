import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Auth-gated SaaS: routes render per request from the session, so Next 16's
     cache-components prerendering is intentionally disabled. */
  cacheComponents: false,
  /* Add/Edit subscription used to be standalone pages; they are modals on
     the subscriptions page now. Land old URLs on the list with the
     matching dialog auto-opened (?new=1 / ?edit=<id>). */
  async redirects() {
    return [
      {
        source: "/app/subscriptions/new",
        destination: "/app/subscriptions?new=1",
        permanent: false,
      },
      {
        source: "/app/subscriptions/:id/edit",
        destination: "/app/subscriptions?edit=:id",
        permanent: false,
      },
    ];
  },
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
