"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, type ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/app-error";
import {
  addMenuItem,
  createMenu,
  deleteMenu,
  deleteMenuItem,
  getMenuItemMenuTermId,
  moveMenuItem,
  renameMenu,
  reorderMenuItem,
  setPrimaryMenu,
  updateMenuItem,
  type MenuItemDropPosition,
  type MenuItemInput,
} from "@/lib/menus";
import { readText } from "@/lib/read-form";
import { requireCapability } from "@/lib/session";

const BASE = "/admin/appearance/menus";

export async function createMenuAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("edit_theme_options");
    const menu = await createMenu(readText(formData, "name"));
    refreshMenus();
    redirect(menuPath(menu.termId, { created: "1" }));
  });
}

export async function renameMenuAction(
  termId: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("edit_theme_options");
    await renameMenu(termId, readText(formData, "name"));
    refreshMenus();
    redirect(menuPath(termId, { saved: "1" }));
  });
}

export async function deleteMenuAction(termId: number) {
  try {
    await requireCapability("edit_theme_options");
    await deleteMenu(termId);
    refreshMenus();
  } catch (error) {
    redirectWithError(BASE, error);
  }
  redirect(BASE);
}

export async function setPrimaryMenuAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    await requireCapability("edit_theme_options");
    const termId = positiveInt(readText(formData, "menu"));
    await setPrimaryMenu(termId || null);
    refreshMenus();
    redirect(locationsPath({ saved: "1" }));
  });
}

export async function addMenuItemAction(
  termId: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireCapability("edit_theme_options");
    await addMenuItem(termId, readMenuItemInput(formData), user.id);
    refreshMenus();
    redirect(menuPath(termId, { saved: "1" }));
  });
}

export async function addMenuItemsAction(
  termId: number,
  type: string,
  object: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const user = await requireCapability("edit_theme_options");
    const ids = formData
      .getAll("object_id")
      .flatMap((value) => (typeof value === "string" ? positiveInt(value) : 0))
      .filter((id) => id > 0);
    if (ids.length === 0) throw new AppError("menu.objectMissing");
    const parentId = positiveInt(readText(formData, "parent"));
    const target = readText(formData, "target");
    for (const objectId of ids) {
      await addMenuItem(
        termId,
        {
          title: "",
          type,
          object,
          objectId,
          url: "",
          parentId,
          target,
        },
        user.id,
      );
    }
    refreshMenus();
    redirect(menuPath(termId, { saved: "1" }));
  });
}

export async function updateMenuItemAction(
  itemId: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireCapability("edit_theme_options");
  const termId = await getMenuItemMenuTermId(itemId);
  return runAction(async () => {
    await updateMenuItem(itemId, readMenuItemInput(formData));
    refreshMenus();
    redirect(menuPath(termId || 0, { saved: "1" }));
  });
}

export async function deleteMenuItemAction(itemId: number) {
  await requireCapability("edit_theme_options");
  const termId = await getMenuItemMenuTermId(itemId);
  try {
    await deleteMenuItem(itemId);
    refreshMenus();
  } catch (error) {
    redirectWithError(menuPath(termId || 0), error);
  }
  redirect(menuPath(termId || 0));
}

export async function moveMenuItemAction(itemId: number, direction: "up" | "down") {
  await requireCapability("edit_theme_options");
  const termId = await getMenuItemMenuTermId(itemId);
  try {
    await moveMenuItem(itemId, direction);
    refreshMenus();
  } catch (error) {
    redirectWithError(menuPath(termId || 0), error);
  }
  redirect(menuPath(termId || 0));
}

export async function reorderMenuItemAction(
  itemId: number,
  targetId: number,
  position: MenuItemDropPosition,
) {
  await requireCapability("edit_theme_options");
  const termId = await getMenuItemMenuTermId(itemId);
  try {
    await reorderMenuItem(itemId, targetId, position);
    refreshMenus();
  } catch (error) {
    redirectWithError(menuPath(termId || 0), error);
  }
  redirect(menuPath(termId || 0, { saved: "1" }));
}

function readMenuItemInput(formData: FormData): MenuItemInput {
  return {
    title: readText(formData, "title"),
    type: readText(formData, "type"),
    object: readText(formData, "object"),
    objectId: positiveInt(readText(formData, "object_id")),
    url: readText(formData, "url"),
    parentId: positiveInt(readText(formData, "parent")),
    target: readText(formData, "target"),
  };
}

function positiveInt(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function menuPath(termId: number, patch: Record<string, string> = {}) {
  if (!termId) return BASE;
  const query = new URLSearchParams({ menu: String(termId), ...patch });
  return `${BASE}?${query}`;
}

function locationsPath(patch: Record<string, string> = {}) {
  const query = new URLSearchParams({ tab: "locations", ...patch });
  return `${BASE}?${query}`;
}

function redirectWithError(path: string, error: unknown): never {
  if (error instanceof AppError) {
    const url = new URL(path, "http://localhost");
    url.searchParams.set("error", error.code);
    redirect(`${url.pathname}${url.search}`);
  }
  throw error;
}

function refreshMenus() {
  revalidatePath(BASE);
  revalidatePath("/", "layout");
}
