"use server";

import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import { readSecret, readText } from "@/lib/read-form";
import { startSession } from "@/lib/session";
import { countUsers, createUser } from "@/lib/users";

export async function setupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    if ((await countUsers()) > 0) throw new AppError("setup.done");
    const password = readSecret(formData, "password");
    if (password !== readSecret(formData, "confirm")) {
      throw new AppError("user.passwordMismatch");
    }
    const id = await createUser({
      login: readText(formData, "login"),
      email: readText(formData, "email"),
      displayName: readText(formData, "displayName"),
      role: "administrator",
      password,
    });
    await startSession(id);
    redirect("/admin");
  });
}
