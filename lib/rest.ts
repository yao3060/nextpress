import "server-only";

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  deleteContent,
  getContent,
  trashContent,
  type ContentEntry,
  type ContentType,
} from "@/lib/content";
import { getEnv } from "@/lib/env";
import { contentPath, publicContentUrl } from "@/lib/slug";
import { getMessages } from "@/lib/i18n/messages";
import { DEFAULT_LOCALE } from "@/lib/i18n/locale";
import { can, getSession, type SessionUser } from "@/lib/session";

export function restError(code: string, message: string, status: number) {
  return NextResponse.json({ code, message, data: { status } }, { status });
}

export function restSession(user: SessionUser) {
  return {
    id: user.id,
    username: user.login,
    name: user.displayName,
    email: user.email,
    roles: user.roles,
    capabilities: user.capabilities,
    locale: user.locale,
  };
}

export async function deleteRestItem(type: ContentType, rawId: string, force = false) {
  const session = await getSession();
  const messages = getMessages(session?.locale ?? DEFAULT_LOCALE);
  if (!session) return restError("rest_not_logged_in", messages.rest.unauthorized, 401);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return restError("rest_post_invalid_id", messages.rest.invalidId, 404);
  }
  const existing = await getContent(id, type);
  if (!existing) return restError("rest_post_invalid_id", messages.rest.invalidId, 404);
  if (
    !can(session, "delete_post", {
      post: { authorId: existing.authorId, status: existing.status, type: existing.type },
    })
  ) {
    return restError("rest_cannot_delete", messages.rest.forbidden, 403);
  }
  if (force) await deleteContent(id, type);
  else await trashContent(id, type);
  revalidatePath("/");
  revalidatePath(contentPath(existing.slug));
  revalidatePath(type === "post" ? "/admin/posts" : "/admin/pages");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/tags");
  return NextResponse.json({
    deleted: true,
    previous: restPost(existing),
    status: force ? "deleted" : "trash",
  });
}

function restPost(entry: ContentEntry) {
  return {
    id: entry.id,
    slug: entry.slug,
    status: entry.status,
    type: entry.type,
    link: publicContentUrl(entry.slug, getEnv().siteUrl),
    title: { rendered: entry.title },
  };
}
