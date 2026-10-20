import { runWithActivityContext } from "@/lib/services/activity-context";
import {
  createSubscriptionOp,
  listSubscriptionsOp,
} from "@/lib/agent/operations";
import {
  apiErrorResponse,
  apiJson,
  authenticateRestRequest,
  readJsonBody,
} from "@/lib/agent/rest";

export async function GET(request: Request) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const url = new URL(request.url);
    const result = await listSubscriptionsOp(ctx, {
      search: url.searchParams.get("search") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      includeArchived: url.searchParams.get("includeArchived") === "true",
    });
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const body = await readJsonBody(request);
    const result = await runWithActivityContext(
      { source: "api", tool: "createSubscription", apiKeyName: ctx.apiKeyName },
      () => createSubscriptionOp(ctx, body),
    );
    return apiJson(result, 201);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
