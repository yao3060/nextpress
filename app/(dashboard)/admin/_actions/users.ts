"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import { readSecret, readText } from "@/lib/read-form";
import { getRoles } from "@/lib/roles";
import { requireCapability } from "@/lib/session";
import { createUser, deleteUser, parseRole, updateUser } from "@/lib/users";

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("create_users");
    const input = await readUser(formData, true);
    const id = await createUser({ ...input, password: input.password });
    revalidatePath("/admin/users");
    redirect(`/admin/users/${id}`);
  });
}

export async function updateUserAction(
  id: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("edit_users");
    await updateUser(id, await readUser(formData, false));
    revalidatePath("/admin/users");
    redirect(`/admin/users/${id}?saved=1`);
  });
}

export async function deleteUserAction(id: number) {
  try {
    const actor = await requireCapability("delete_users");
    await deleteUser(id, actor.id);
    revalidatePath("/admin/users");
  } catch (error) {
    if (error instanceof AppError) {
      redirect(`/admin/users?error=${encodeURIComponent(error.code)}`);
    }
    throw error;
  }
  redirect("/admin/users");
}

async function readUser(formData: FormData, requiredPassword: boolean) {
  const password = readSecret(formData, "password");
  const confirm = readSecret(formData, "confirm");
  if (requiredPassword && !password) throw new AppError("user.passwordRequired");
  if ((password || confirm) && password !== confirm) {
    throw new AppError("user.passwordMismatch");
  }
  return {
    login: readText(formData, "login"),
    email: readText(formData, "email"),
    displayName: readText(formData, "displayName"),
    role: parseRole(readText(formData, "role"), await getRoles()),
    password,
  };
}
