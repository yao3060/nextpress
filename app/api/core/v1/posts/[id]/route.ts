import { deleteRestItem } from "@/lib/rest";

export async function DELETE(request: Request, context: RouteContext<"/api/core/v1/posts/[id]">) {
  const { id } = await context.params;
  const force = new URL(request.url).searchParams.get("force");
  return deleteRestItem("post", id, force === "true" || force === "1");
}
