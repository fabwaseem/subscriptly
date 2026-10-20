import { runWithActivityContext } from "@/lib/services/activity-context";
import {
  createOneTimePaymentOp,
  listOneTimePaymentsOp,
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
    const result = await listOneTimePaymentsOp(ctx, {
      month: url.searchParams.get("month") ?? undefined,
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
      { source: "api", tool: "createOneTimePayment", apiKeyName: ctx.apiKeyName },
      () => createOneTimePaymentOp(ctx, body),
    );
    return apiJson(result, 201);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
