import { deleteRestItem } from "@/lib/rest";

export async function DELETE(request: Request, context: RouteContext<"/api/core/v1/pages/[id]">) {
  const { id } = await context.params;
  const force = new URL(request.url).searchParams.get("force");
  return deleteRestItem("page", id, force === "true" || force === "1");
}
