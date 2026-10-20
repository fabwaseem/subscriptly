import { dashboardSummaryOp } from "@/lib/agent/operations";
import { apiErrorResponse, apiJson, authenticateRestRequest } from "@/lib/agent/rest";

export async function GET(request: Request) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const result = await dashboardSummaryOp(ctx);
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
