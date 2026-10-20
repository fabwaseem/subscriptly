import { runWithActivityContext } from "@/lib/services/activity-context";
import { archiveSubscriptionOp } from "@/lib/agent/operations";
import { apiErrorResponse, apiJson, authenticateRestRequest } from "@/lib/agent/rest";

type RouteContext = { params: Promise<{ id: string }> };

/** POST { archived?: boolean } — defaults to archiving; false restores. */
export async function POST(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await runWithActivityContext(
      { source: "api", tool: "archiveSubscription", apiKeyName: ctx.apiKeyName },
      () => archiveSubscriptionOp(ctx, { id, archived: body.archived }),
    );
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
