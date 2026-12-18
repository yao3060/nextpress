"use server";

import { revalidatePath } from "next/cache";
import { contentPath } from "@/lib/slug";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import { createContent, deleteContent, updateContent, type ContentType } from "@/lib/content";
import { readText } from "@/lib/read-form";
import { requireUser } from "@/lib/session";
import { setPostTerms } from "@/lib/terms";

export async function createContentAction(
  type: ContentType,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireUser();
    const created = await createContent(type, readContent(formData, user.id));
    if (type === "post") await setPostTerms(created.id, readTerms(formData));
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
    const user = await requireUser();
    const updated = await updateContent(id, type, readContent(formData, user.id));
    if (type === "post") await setPostTerms(id, readTerms(formData));
    refreshContent(updated.slug, updated.previousSlug);
    redirect(`${base(type)}/${id}?saved=1`);
  });
}

export async function deleteContentAction(type: ContentType, id: number) {
  const list = base(type);
  try {
    await requireUser();
    const removed = await deleteContent(id, type);
    refreshContent(removed.slug);
  } catch (error) {
    if (error instanceof AppError) redirect(`${list}?error=${encodeURIComponent(error.code)}`);
    throw error;
  }
  redirect(list);
}

function readContent(formData: FormData, authorId: number) {
  return {
    title: readText(formData, "title"),
    slug: readText(formData, "slug"),
    content: readText(formData, "content"),
    excerpt: readText(formData, "excerpt"),
    status: readText(formData, "status"),
    authorId,
  };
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
