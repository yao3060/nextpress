import { deleteRestItem } from "@/lib/rest";

export async function DELETE(_request: Request, context: RouteContext<"/api/core/v1/posts/[id]">) {
  const { id } = await context.params;
  return deleteRestItem("post", id);
}
