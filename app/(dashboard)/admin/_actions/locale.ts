"use server";

import { revalidatePath } from "next/cache";
import { isLocale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/session";
import { setUserLocale } from "@/lib/users";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  const user = await requireUser();
  await setUserLocale(user.id, locale);
  revalidatePath("/admin", "layout");
}
