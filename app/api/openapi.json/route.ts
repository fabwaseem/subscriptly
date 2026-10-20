import { env } from "@/lib/env";
import { buildOpenApiDocument } from "@/lib/agent/openapi";

/** The OpenAPI 3.1 document ChatGPT Actions / connectors import. */
export function GET() {
  return Response.json(buildOpenApiDocument(env.NEXT_PUBLIC_APP_URL), {
    headers: { "cache-control": "public, max-age=3600" },
  });
}
