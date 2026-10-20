import { runWithActivityContext } from "@/lib/services/activity-context";
import {
  deleteOneTimePaymentOp,
  updateOneTimePaymentOp,
} from "@/lib/agent/operations";
import {
  apiErrorResponse,
  apiJson,
  authenticateRestRequest,
  readJsonBody,
} from "@/lib/agent/rest";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const body = (await readJsonBody(request)) as Record<string, unknown>;
    const result = await runWithActivityContext(
      { source: "api", tool: "updateOneTimePayment", apiKeyName: ctx.apiKeyName },
      () => updateOneTimePaymentOp(ctx, { ...body, id }),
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
      { source: "api", tool: "deleteOneTimePayment", apiKeyName: ctx.apiKeyName },
      () => deleteOneTimePaymentOp(ctx, { id }),
    );
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
