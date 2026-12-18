import type { ContentType } from "@/lib/content";

export function contentPath(type: ContentType) {
  return type === "post" ? "/admin/posts" : "/admin/pages";
}
