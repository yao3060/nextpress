"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { readText } from "@/lib/read-form";
import { updateSiteSettings } from "@/lib/options";
import { requireCapability } from "@/lib/session";

export async function saveSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("manage_options");
    await updateSiteSettings({
      blogname: readText(formData, "blogname"),
      blogdescription: readText(formData, "blogdescription"),
      postsPerPage: Number(readText(formData, "postsPerPage")),
      timezone: readText(formData, "timezone"),
      dateFormat: readText(formData, "dateFormat"),
      timeFormat: readText(formData, "timeFormat"),
      iconId: Number(readText(formData, "siteIcon")) || 0,
      logoId: Number(readText(formData, "siteLogo")) || 0,
    });
    revalidatePath("/");
    revalidatePath("/admin/settings");
    redirect("/admin/settings?saved=1");
  });
}
