import { runWithActivityContext } from "@/lib/services/activity-context";
import { cancelSubscriptionOp } from "@/lib/agent/operations";
import { apiErrorResponse, apiJson, authenticateRestRequest } from "@/lib/agent/rest";

type RouteContext = { params: Promise<{ id: string }> };

/** POST — mark the subscription cancelled (record and history are kept). */
export async function POST(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const result = await runWithActivityContext(
      { source: "api", tool: "cancelSubscription", apiKeyName: ctx.apiKeyName },
      () => cancelSubscriptionOp(ctx, { id }),
    );
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
