"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import { readText } from "@/lib/read-form";
import { requireCapability } from "@/lib/session";
import { createTerm, deleteTerm, updateTerm, type Taxonomy } from "@/lib/terms";

export async function createTermAction(
  taxonomy: Taxonomy,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("manage_categories");
    await createTerm(readTerm(taxonomy, formData));
    revalidateTermPaths();
    redirect(termPath(taxonomy));
  });
}

export async function updateTermAction(
  taxonomy: Taxonomy,
  taxonomyId: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const path = `${termPath(taxonomy)}/${taxonomyId}`;
  return runAction(async () => {
    await requireCapability("manage_categories");
    await updateTerm(taxonomyId, readTerm(taxonomy, formData));
    revalidateTermPaths();
    redirect(`${path}?saved=1`);
  });
}

export async function deleteTermAction(taxonomy: Taxonomy, taxonomyId: number) {
  const path = termPath(taxonomy);
  try {
    await requireCapability("manage_categories");
    await deleteTerm(taxonomyId);
    revalidateTermPaths();
    revalidatePath("/", "layout");
  } catch (error) {
    if (error instanceof AppError) redirect(`${path}?error=${encodeURIComponent(error.code)}`);
    throw error;
  }
  redirect(path);
}

function readTerm(taxonomy: Taxonomy, formData: FormData) {
  return {
    taxonomy,
    name: readText(formData, "name"),
    slug: readText(formData, "slug"),
    description: readText(formData, "description"),
    parentId: taxonomy === "category" ? Number(readText(formData, "parent")) || 0 : 0,
  };
}

function termPath(taxonomy: Taxonomy) {
  return taxonomy === "category" ? "/admin/categories" : "/admin/tags";
}

function revalidateTermPaths() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/tags");
  revalidatePath("/admin/posts");
  revalidatePath("/category", "layout");
  revalidatePath("/tag", "layout");
}
