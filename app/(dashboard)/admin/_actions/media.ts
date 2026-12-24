"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import { deleteMedia, saveMedia } from "@/lib/media";
import { requireCapability } from "@/lib/session";

const MAX_BYTES = 5 * 1024 * 1024;

export async function uploadMediaAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireCapability("upload_files");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new AppError("media.required");
    if (file.size > MAX_BYTES) throw new AppError("media.size");
    const bytes = Buffer.from(await file.arrayBuffer());
    await saveMedia({ bytes, filename: file.name, authorId: user.id });
    revalidatePath("/admin/media");
    redirect("/admin/media?uploaded=1");
  });
}

export async function deleteMediaAction(id: number) {
  try {
    await requireCapability("upload_files");
    await deleteMedia(id);
    revalidatePath("/admin/media");
  } catch (error) {
    if (error instanceof AppError) {
      redirect(`/admin/media?error=${encodeURIComponent(error.code)}`);
    }
    throw error;
  }
  redirect("/admin/media");
}
