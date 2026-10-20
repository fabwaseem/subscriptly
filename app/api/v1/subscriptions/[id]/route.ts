import { runWithActivityContext } from "@/lib/services/activity-context";
import {
  deleteSubscriptionOp,
  getSubscriptionOp,
  updateSubscriptionOp,
} from "@/lib/agent/operations";
import {
  apiErrorResponse,
  apiJson,
  authenticateRestRequest,
  readJsonBody,
} from "@/lib/agent/rest";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const result = await getSubscriptionOp(ctx, { id });
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const body = (await readJsonBody(request)) as Record<string, unknown>;
    const result = await runWithActivityContext(
      { source: "api", tool: "updateSubscription", apiKeyName: ctx.apiKeyName },
      () => updateSubscriptionOp(ctx, { ...body, id }),
    );
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const result = await runWithActivityContext(
      { source: "api", tool: "deleteSubscription", apiKeyName: ctx.apiKeyName },
      () => deleteSubscriptionOp(ctx, { id }),
    );
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
