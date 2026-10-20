import { listUpcomingRenewalsOp } from "@/lib/agent/operations";
import { apiErrorResponse, apiJson, authenticateRestRequest } from "@/lib/agent/rest";

export async function GET(request: Request) {
  const ctx = await authenticateRestRequest(request);
  if (ctx instanceof Response) return ctx;
  try {
    const url = new URL(request.url);
    const daysParam = url.searchParams.get("days");
    const result = await listUpcomingRenewalsOp(ctx, {
      days: daysParam ? Number(daysParam) : undefined,
    });
    return apiJson(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
