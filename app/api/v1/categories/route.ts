import { runWithActivityContext } from "@/lib/services/activity-context";
import { createCategoryOp, listCategoriesOp } from "@/lib/agent/operations";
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
    const result = await listCategoriesOp(ctx);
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
      { source: "api", tool: "createCategory", apiKeyName: ctx.apiKeyName },
      () => createCategoryOp(ctx, body),
    );
    return apiJson(result, 201);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
