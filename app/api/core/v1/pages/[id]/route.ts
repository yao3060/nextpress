import { deleteRestItem } from "@/lib/rest";

export async function DELETE(_request: Request, context: RouteContext<"/api/core/v1/pages/[id]">) {
  const { id } = await context.params;
  return deleteRestItem("page", id);
}
