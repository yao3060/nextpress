"use server";

import { revalidatePath } from "next/cache";
import { contentPath } from "@/lib/slug";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import {
  CONTENT_FILTERS,
  createContent,
  deleteContent,
  restoreContent,
  setFeaturedImage,
  setPageBlocks,
  trashContent,
  updateContent,
  type ContentType,
} from "@/lib/content";
import { getContent } from "@/lib/content";
import { parsePageBlocks } from "@/lib/puck-config";
import { readText } from "@/lib/read-form";
import { requireCapability, requirePostCapability } from "@/lib/session";
import { setPostTerms } from "@/lib/terms";
import { listUsers } from "@/lib/users";

function publishCapability(type: ContentType) {
  return type === "post" ? "publish_posts" : "publish_pages";
}

export async function createContentAction(
  type: ContentType,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireCapability(type === "post" ? "edit_posts" : "edit_pages");
    const authorIds = await resolveAuthorIds(user.capabilities, user.id, type);
    const input = readContent(formData, user.id, type, authorIds);
    if (input.status === "publish") await requireCapability(publishCapability(type));
    const created = await createContent(type, input);
    if (type === "post") {
      await setPostTerms(created.id, readTerms(formData));
      await setFeaturedImage(created.id, readFeaturedImage(formData));
    } else {
      await setPageBlocks(created.id, readBlocks(formData));
    }
    refreshContent(created.slug);
    redirect(`${base(type)}/${created.id}`);
  });
}

export async function updateContentAction(
  type: ContentType,
  id: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const existing = await getContent(id, type);
    const user = await requirePostCapability("edit_post", type, id);
    const authorIds = await resolveAuthorIds(user.capabilities, user.id, type);
    const input = readContent(formData, user.id, type, authorIds);
    if (input.status === "publish" && existing?.status !== "publish") {
      await requireCapability(publishCapability(type));
    }
    const updated = await updateContent(id, type, input);
    if (type === "post") {
      await setPostTerms(id, readTerms(formData));
      await setFeaturedImage(id, readFeaturedImage(formData));
    } else {
      await setPageBlocks(id, readBlocks(formData));
    }
    refreshContent(updated.slug, updated.previousSlug);
    redirect(`${base(type)}/${id}?saved=1`);
  });
}

export async function trashContentAction(type: ContentType, id: number, query: string) {
  try {
    await requirePostCapability("delete_post", type, id);
    const removed = await trashContent(id, type);
    refreshContent(removed.slug);
  } catch (error) {
    if (error instanceof AppError) redirect(listTarget(type, query, { error: error.code }));
    throw error;
  }
  redirect(listTarget(type, query, { notice: "trashed" }));
}

export async function restoreContentAction(type: ContentType, id: number, query: string) {
  try {
    await requirePostCapability("edit_post", type, id);
    const restored = await restoreContent(id, type);
    refreshContent(restored.slug);
  } catch (error) {
    if (error instanceof AppError) redirect(listTarget(type, query, { error: error.code }));
    throw error;
  }
  redirect(listTarget(type, query, { notice: "restored" }));
}

export async function deleteContentAction(type: ContentType, id: number, query: string) {
  try {
    await requirePostCapability("delete_post", type, id);
    const removed = await deleteContent(id, type);
    refreshContent(removed.slug);
  } catch (error) {
    if (error instanceof AppError) redirect(listTarget(type, query, { error: error.code }));
    throw error;
  }
  redirect(listTarget(type, query, { notice: "deleted" }));
}

function listTarget(type: ContentType, query: string, patch: Record<string, string>) {
  const current = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  const next = new URLSearchParams();
  const status = current.get("status");
  if (status && (CONTENT_FILTERS as readonly string[]).includes(status)) next.set("status", status);
  const search = current.get("s");
  if (search) next.set("s", search);
  const category = current.get("category");
  if (category && /^\d+$/.test(category)) next.set("category", category);
  for (const [key, value] of Object.entries(patch)) next.set(key, value);
  return `${base(type)}?${next}`;
}

async function resolveAuthorIds(
  capabilities: readonly string[],
  userId: number,
  type: ContentType,
) {
  const canAssign = capabilities.includes(
    type === "post" ? "edit_others_posts" : "edit_others_pages",
  );
  return canAssign ? (await listUsers()).map((entry) => entry.id) : [userId];
}

function readContent(
  formData: FormData,
  authorId: number,
  type: ContentType,
  allowedAuthors: readonly number[],
) {
  const selectedAuthorId = Number(readText(formData, "author_id"));
  return {
    title: readText(formData, "title"),
    slug: readText(formData, "slug"),
    content: readText(formData, "content"),
    excerpt: readText(formData, "excerpt"),
    status: readText(formData, "status"),
    authorId: allowedAuthors.includes(selectedAuthorId) ? selectedAuthorId : authorId,
    parentId: readParent(formData, type),
  };
}

function readParent(formData: FormData, type: ContentType) {
  if (type !== "page") return 0;
  const id = Number(readText(formData, "parent_id"));
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function readBlocks(formData: FormData) {
  return parsePageBlocks(readText(formData, "blocks"));
}

function readFeaturedImage(formData: FormData) {
  const id = Number(readText(formData, "featured_image"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

function readTerms(formData: FormData) {
  const categoryIds = formData.getAll("category").flatMap((value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? [id] : [];
  });
  return {
    categoryIds,
    tags: readText(formData, "tags"),
  };
}

function refreshContent(slug: string, previousSlug?: string) {
  revalidatePath("/");
  revalidatePath(contentPath(slug));
  if (previousSlug && previousSlug !== slug) revalidatePath(contentPath(previousSlug));
  revalidatePath("/admin/posts");
  revalidatePath("/admin/pages");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/tags");
  revalidatePath("/category", "layout");
  revalidatePath("/tag", "layout");
}

function base(type: ContentType) {
  return type === "post" ? "/admin/posts" : "/admin/pages";
}
