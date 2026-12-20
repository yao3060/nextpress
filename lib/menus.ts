import "server-only";

import { cache } from "react";
import { insertRow } from "@/lib/db";
import type { Database } from "@/lib/db/sql";
import { AppError } from "./app-error";
import { readOption, writeOption } from "./options";
import { requestDb } from "./request-db";
import { contentPath, slugify } from "./slug";
import { wpNow } from "./wp-date";

export const PRIMARY_LOCATION = "primary";

const NAV_MENU = "nav_menu";
const LOCATIONS_OPTION = "nextpress_menu_locations";
const ITEM_META_KEYS = [
  "_menu_item_type",
  "_menu_item_object",
  "_menu_item_object_id",
  "_menu_item_url",
  "_menu_item_menu_item_parent",
  "_menu_item_target",
] as const;

export type Menu = {
  termId: number;
  taxonomyId: number;
  name: string;
  slug: string;
  count: number;
};

export type MenuItem = {
  id: number;
  menuTermId: number;
  title: string;
  type: string;
  object: string;
  objectId: number;
  url: string;
  parentId: number;
  target: string;
  order: number;
};

export type MenuItemInput = {
  title: string;
  type: string;
  object: string;
  objectId: number;
  url: string;
  parentId: number;
  target: string;
};

export type MenuObjectOption = {
  type: "post" | "page" | "category";
  objectId: number;
  label: string;
};

export type ResolvedMenuItem = MenuItem & {
  href: string;
  label: string;
};

export type MenuTreeNode = ResolvedMenuItem & {
  children: MenuTreeNode[];
};

type MenuRow = {
  termid: number;
  taxonomyid: number;
  name: string;
  slug: string;
  count: number;
};

type MenuItemRow = {
  id: number;
  title: string;
  menuorder: number;
  meta_key: string | null;
  meta_value: string | null;
};

type NormalizedMenuItem = {
  title: string;
  type: "post_type" | "taxonomy" | "custom";
  object: "post" | "page" | "category" | "custom";
  objectId: number;
  url: string;
  parentId: number;
  target: string;
};

type PhpValue = string | number | boolean | null | PhpValue[] | { [key: string]: PhpValue };

export function safeMenuHref(value: string) {
  const url = value.trim();
  if (!url || /[\u0000-\u001f\u007f\\]/.test(url)) return null;
  return url;
}

export async function listMenus() {
  const db = await requestDb();
  const rows = await db.query<MenuRow>(
    `SELECT t.term_id AS termid, tt.term_taxonomy_id AS taxonomyid, t.name AS name,
            t.slug AS slug, tt.count AS count
     FROM ${db.tables.terms} t
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
     WHERE tt.taxonomy = ?
     ORDER BY t.name`,
    [NAV_MENU],
  );
  return rows.map(normalizeMenu);
}

export async function getMenu(termId: number): Promise<Menu | null> {
  const db = await requestDb();
  return findMenu(db, termId);
}

export async function createMenu(name: string) {
  const db = await requestDb();
  const clean = cleanMenuName(name);
  const slug = await uniqueMenuSlug(db, slugify(clean));
  if (!slug) throw new AppError("menu.slug");
  const termId = await insertRow(
    db,
    `INSERT INTO ${db.tables.terms} (name, slug, term_group) VALUES (?, ?, 0)`,
    [clean, slug],
    "term_id",
  );
  const taxonomyId = await insertRow(
    db,
    `INSERT INTO ${db.tables.termTaxonomy} (term_id, taxonomy, description, parent, count)
     VALUES (?, ?, '', 0, 0)`,
    [termId, NAV_MENU],
    "term_taxonomy_id",
  );
  return { termId, taxonomyId, name: clean, slug, count: 0 };
}

export async function renameMenu(termId: number, name: string) {
  const db = await requestDb();
  const menu = await requireMenu(db, termId);
  const clean = cleanMenuName(name);
  const slug = await uniqueMenuSlug(db, slugify(clean), termId);
  if (!slug) throw new AppError("menu.slug");
  await db.transaction(async (tx) => {
    await tx.execute(`UPDATE ${tx.tables.terms} SET name = ?, slug = ? WHERE term_id = ?`, [
      clean,
      slug,
      termId,
    ]);
    await tx.execute(`UPDATE ${tx.tables.termTaxonomy} SET count = ? WHERE term_taxonomy_id = ?`, [
      menu.count,
      menu.taxonomyId,
    ]);
  });
}

export async function deleteMenu(termId: number) {
  const db = await requestDb();
  const menu = await requireMenu(db, termId);
  const itemIds = await db.query<{ id: number }>(
    `SELECT p."ID" AS id
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     WHERE r.term_taxonomy_id = ? AND p.post_type = 'nav_menu_item'`,
    [menu.taxonomyId],
  );
  await db.transaction(async (tx) => {
    for (const row of itemIds) {
      await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ?`, [row.id]);
      await tx.execute(`DELETE FROM ${tx.tables.termRelationships} WHERE object_id = ?`, [row.id]);
      await tx.execute(`DELETE FROM ${tx.tables.posts} WHERE "ID" = ?`, [row.id]);
    }
    await tx.execute(`DELETE FROM ${tx.tables.termRelationships} WHERE term_taxonomy_id = ?`, [
      menu.taxonomyId,
    ]);
    await tx.execute(`DELETE FROM ${tx.tables.termTaxonomy} WHERE term_taxonomy_id = ?`, [
      menu.taxonomyId,
    ]);
    const stillUsed = await tx.query<{ termid: number }>(
      `SELECT term_id AS termid FROM ${tx.tables.termTaxonomy} WHERE term_id = ?`,
      [termId],
    );
    if (stillUsed.length === 0) {
      await tx.execute(`DELETE FROM ${tx.tables.terms} WHERE term_id = ?`, [termId]);
    }
  });
  if ((await getPrimaryMenuTermId()) === termId) await setPrimaryMenu(null);
}

export async function listMenuItems(termId: number) {
  const db = await requestDb();
  const menu = await requireMenu(db, termId);
  const rows = await db.query<MenuItemRow>(
    `SELECT p."ID" AS id, p.post_title AS title, p.menu_order AS menuorder,
            m.meta_key AS meta_key, m.meta_value AS meta_value
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     LEFT JOIN ${db.tables.postmeta} m
       ON m.post_id = p."ID" AND m.meta_key IN (${ITEM_META_KEYS.map(() => "?").join(", ")})
     WHERE r.term_taxonomy_id = ? AND p.post_type = 'nav_menu_item' AND p.post_status = 'publish'
     ORDER BY p.menu_order, p."ID"`,
    [...ITEM_META_KEYS, menu.taxonomyId],
  );
  const items = new Map<number, MenuItem>();
  for (const row of rows) {
    const item =
      items.get(row.id) ??
      ({
        id: row.id,
        menuTermId: termId,
        title: row.title ?? "",
        type: "custom",
        object: "custom",
        objectId: 0,
        url: "",
        parentId: 0,
        target: "",
        order: Number(row.menuorder ?? 0),
      } satisfies MenuItem);
    if (row.meta_key) applyMenuItemMeta(item, row.meta_key, row.meta_value ?? "");
    items.set(row.id, item);
  }
  return [...items.values()].sort((a, b) => a.order - b.order || a.id - b.id);
}

export function flattenMenuItems<T extends MenuItem>(items: T[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const children = new Map<number, T[]>();
  for (const item of items) {
    const parent = byId.has(item.parentId) ? item.parentId : 0;
    const list = children.get(parent) ?? [];
    list.push(item);
    children.set(parent, list);
  }
  const flat: { item: T; depth: number }[] = [];
  const seen = new Set<number>();
  const walk = (parentId: number, depth: number) => {
    for (const item of children.get(parentId) ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      flat.push({ item, depth });
      walk(item.id, depth + 1);
    }
  };
  walk(0, 0);
  return flat;
}

export async function listMenuObjects(): Promise<MenuObjectOption[]> {
  const db = await requestDb();
  const posts = await db.query<{ id: number; title: string; type: "post" | "page" }>(
    `SELECT "ID" AS id, post_title AS title, post_type AS type
     FROM ${db.tables.posts}
     WHERE post_type IN ('post', 'page') AND post_status = 'publish'
     ORDER BY post_type, post_title`,
  );
  const categories = await db.query<{ id: number; title: string }>(
    `SELECT t.term_id AS id, t.name AS title
     FROM ${db.tables.terms} t
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
     WHERE tt.taxonomy = 'category'
     ORDER BY t.name`,
  );
  return [
    ...posts.map((row) => ({
      type: row.type,
      objectId: row.id,
      label: row.title || `#${row.id}`,
    })),
    ...categories.map((row) => ({
      type: "category" as const,
      objectId: row.id,
      label: row.title || `#${row.id}`,
    })),
  ];
}

export async function addMenuItem(termId: number, input: MenuItemInput, authorId: number) {
  const db = await requestDb();
  const menu = await requireMenu(db, termId);
  const fields = await normalizeMenuItemInput(db, termId, input);
  const now = wpNow();
  await db.transaction(async (tx) => {
    const order = await nextItemOrder(tx, menu.taxonomyId, fields.parentId);
    const id = await insertRow(
      tx,
      `INSERT INTO ${tx.tables.posts} (
        post_author, post_date, post_date_gmt, post_content, post_title, post_excerpt,
        post_status, comment_status, ping_status, post_password, post_name,
        to_ping, pinged, post_modified, post_modified_gmt, post_content_filtered,
        post_parent, guid, menu_order, post_type, post_mime_type, comment_count
      ) VALUES (?, ?, ?, '', ?, '', 'publish', 'closed', 'closed', '', '', '', '', ?, ?, '', 0, ?, ?, 'nav_menu_item', '', 0)`,
      [authorId, now, now, fields.title, now, now, fields.url, order],
    );
    await tx.execute(`UPDATE ${tx.tables.posts} SET post_name = ? WHERE "ID" = ?`, [
      `menu-item-${id}`,
      id,
    ]);
    await tx.execute(
      `INSERT INTO ${tx.tables.termRelationships} (object_id, term_taxonomy_id, term_order)
       VALUES (?, ?, 0)`,
      [id, menu.taxonomyId],
    );
    await writeMenuItemMeta(tx, id, fields);
    await recountMenu(tx, termId);
  });
}

export async function updateMenuItem(itemId: number, input: MenuItemInput) {
  const db = await requestDb();
  const found = await findMenuItem(db, itemId);
  if (!found) throw new AppError("menu.itemMissing");
  const fields = await normalizeMenuItemInput(db, found.termId, input, itemId);
  const now = wpNow();
  await db.transaction(async (tx) => {
    await tx.execute(
      `UPDATE ${tx.tables.posts}
       SET post_title = ?, post_modified = ?, post_modified_gmt = ?, guid = ?
       WHERE "ID" = ?`,
      [fields.title, now, now, fields.url, itemId],
    );
    await writeMenuItemMeta(tx, itemId, fields);
  });
}

export async function deleteMenuItem(itemId: number) {
  const db = await requestDb();
  const found = await findMenuItem(db, itemId);
  if (!found) throw new AppError("menu.itemMissing");
  await db.transaction(async (tx) => {
    await tx.execute(
      `UPDATE ${tx.tables.postmeta}
       SET meta_value = ?
       WHERE post_id IN (
         SELECT p."ID" FROM ${tx.tables.posts} p
         JOIN ${tx.tables.termRelationships} r ON r.object_id = p."ID"
         WHERE r.term_taxonomy_id = ? AND p.post_type = 'nav_menu_item'
       ) AND meta_key = '_menu_item_menu_item_parent' AND meta_value = ?`,
      [String(found.parentId), found.taxonomyId, String(itemId)],
    );
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ?`, [itemId]);
    await tx.execute(`DELETE FROM ${tx.tables.termRelationships} WHERE object_id = ?`, [itemId]);
    await tx.execute(`DELETE FROM ${tx.tables.posts} WHERE "ID" = ?`, [itemId]);
    await recountMenu(tx, found.termId);
  });
}

export async function moveMenuItem(itemId: number, direction: "up" | "down") {
  const db = await requestDb();
  const found = await findMenuItem(db, itemId);
  if (!found) throw new AppError("menu.itemMissing");
  const items = await listMenuItems(found.termId);
  const siblings = items
    .filter((item) => item.parentId === found.parentId)
    .sort((a, b) => a.order - b.order || a.id - b.id);
  const index = siblings.findIndex((item) => item.id === itemId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= siblings.length) return;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  await db.transaction(async (tx) => {
    for (let position = 0; position < siblings.length; position += 1) {
      await tx.execute(`UPDATE ${tx.tables.posts} SET menu_order = ? WHERE "ID" = ?`, [
        position + 1,
        siblings[position].id,
      ]);
    }
  });
}

export type MenuItemDropPosition = "before" | "after" | "inside";

export async function reorderMenuItem(
  itemId: number,
  targetId: number,
  position: MenuItemDropPosition,
) {
  const db = await requestDb();
  const found = await findMenuItem(db, itemId);
  if (!found) throw new AppError("menu.itemMissing");
  const items = await listMenuItems(found.termId);
  const byId = new Map(items.map((item) => [item.id, item]));
  const item = byId.get(itemId);
  if (!item || targetId === itemId) throw new AppError("menu.parent");
  const target = targetId > 0 ? byId.get(targetId) : undefined;
  if (targetId > 0 && !target) throw new AppError("menu.itemMissing");
  if (position === "inside" && !target) throw new AppError("menu.itemMissing");

  const newParentId = position === "inside" ? targetId : (target?.parentId ?? 0);
  if (newParentId > 0) {
    let cursor = newParentId;
    const seen = new Set<number>();
    while (cursor) {
      if (cursor === itemId || seen.has(cursor)) throw new AppError("menu.parent");
      const parent = byId.get(cursor);
      if (!parent) throw new AppError("menu.parent");
      seen.add(cursor);
      cursor = parent.parentId;
    }
  }

  const siblingsWithoutItem = (parentId: number) =>
    items
      .filter((entry) => entry.id !== itemId && entry.parentId === parentId)
      .sort((a, b) => a.order - b.order || a.id - b.id);

  const oldSiblings = siblingsWithoutItem(item.parentId);
  const newSiblings = siblingsWithoutItem(newParentId);
  if (position === "inside" || !target) {
    newSiblings.push(item);
  } else {
    const index = newSiblings.findIndex((entry) => entry.id === targetId);
    if (index < 0) throw new AppError("menu.itemMissing");
    newSiblings.splice(position === "before" ? index : index + 1, 0, item);
  }

  await db.transaction(async (tx) => {
    if (item.parentId !== newParentId) {
      for (let index = 0; index < oldSiblings.length; index += 1) {
        await tx.execute(`UPDATE ${tx.tables.posts} SET menu_order = ? WHERE "ID" = ?`, [
          index + 1,
          oldSiblings[index].id,
        ]);
      }
    }
    await tx.execute(
      `UPDATE ${tx.tables.postmeta}
       SET meta_value = ?
       WHERE post_id = ? AND meta_key = '_menu_item_menu_item_parent'`,
      [String(newParentId), itemId],
    );
    for (let index = 0; index < newSiblings.length; index += 1) {
      await tx.execute(`UPDATE ${tx.tables.posts} SET menu_order = ? WHERE "ID" = ?`, [
        index + 1,
        newSiblings[index].id,
      ]);
    }
  });
}

export async function getMenuItemMenuTermId(itemId: number) {
  const db = await requestDb();
  const found = await findMenuItem(db, itemId);
  return found?.termId ?? 0;
}

export const getPrimaryMenuTermId = cache(async () => {
  const fromTheme = await readThemeMenuLocations();
  if (fromTheme) return fromTheme;
  return readNextpressMenuLocations();
});

export async function getPrimaryMenuItems(): Promise<ResolvedMenuItem[]> {
  const termId = await getPrimaryMenuTermId();
  if (!termId || !(await getMenu(termId))) return [];
  return resolveMenuItems(termId);
}

export async function setPrimaryMenu(termId: number | null) {
  if (termId !== null) {
    const db = await requestDb();
    if (!(await findMenu(db, termId))) throw new AppError("menu.missing");
  }
  const locations: Record<string, unknown> = await readLocationsOption();
  if (termId === null) delete locations[PRIMARY_LOCATION];
  else locations[PRIMARY_LOCATION] = termId;
  await writeOption(LOCATIONS_OPTION, JSON.stringify(locations));
}

export async function resolveMenuItems(termId: number): Promise<ResolvedMenuItem[]> {
  const db = await requestDb();
  await requireMenu(db, termId);
  const items = await listMenuItems(termId);
  const postIds = items
    .filter(
      (item) => item.type === "post_type" && (item.object === "post" || item.object === "page"),
    )
    .map((item) => item.objectId);
  const categoryIds = items
    .filter((item) => item.type === "taxonomy" && item.object === "category")
    .map((item) => item.objectId);
  const postTitles = new Map<number, string>();
  const postPaths = new Map<number, string>();
  const categoryTitles = new Map<number, string>();
  const categoryPaths = new Map<number, string>();

  if (postIds.length) {
    const placeholders = [...new Set(postIds)].map(() => "?").join(", ");
    const rows = await db.query<{ id: number; title: string; slug: string; type: string }>(
      `SELECT "ID" AS id, post_title AS title, post_name AS slug, post_type AS type
       FROM ${db.tables.posts}
       WHERE post_status = 'publish' AND "ID" IN (${placeholders})`,
      [...new Set(postIds)],
    );
    const pagePaths = await publishedPagePaths(db);
    for (const row of rows) {
      postTitles.set(row.id, row.title);
      if (row.type === "page") postPaths.set(row.id, pagePaths.get(row.id) ?? "");
      else if (row.type === "post") postPaths.set(row.id, contentPath(row.slug));
    }
  }
  if (categoryIds.length) {
    const placeholders = [...new Set(categoryIds)].map(() => "?").join(", ");
    const rows = await db.query<{ id: number; title: string; slug: string }>(
      `SELECT t.term_id AS id, t.name AS title, t.slug AS slug
       FROM ${db.tables.terms} t
       JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
       WHERE tt.taxonomy = 'category' AND t.term_id IN (${placeholders})`,
      [...new Set(categoryIds)],
    );
    for (const row of rows) {
      categoryTitles.set(row.id, row.title);
      categoryPaths.set(row.id, `/category/${row.slug}`);
    }
  }

  return items.map((item) => {
    let href = "";
    let fallback = "";
    if (item.type === "custom") {
      href = safeMenuHref(item.url) ?? "";
      fallback = item.url;
    } else if (item.type === "post_type") {
      href = postPaths.get(item.objectId) ?? "";
      fallback = postTitles.get(item.objectId) ?? "";
    } else if (item.type === "taxonomy") {
      href = categoryPaths.get(item.objectId) ?? "";
      fallback = categoryTitles.get(item.objectId) ?? "";
    }
    return { ...item, href, label: item.title.trim() || fallback || href || `#${item.id}` };
  });
}

export function buildMenuTree(items: ResolvedMenuItem[]): MenuTreeNode[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const children = new Map<number, ResolvedMenuItem[]>();
  for (const item of items) {
    const parent = byId.has(item.parentId) ? item.parentId : 0;
    const list = children.get(parent) ?? [];
    list.push(item);
    children.set(parent, list);
  }
  const build = (parentId: number, seen: Set<number>): MenuTreeNode[] =>
    (children.get(parentId) ?? []).flatMap((item) => {
      if (seen.has(item.id)) return [];
      const nextSeen = new Set(seen).add(item.id);
      return [{ ...item, children: build(item.id, nextSeen) }];
    });
  return build(0, new Set());
}

async function findMenu(db: Database, termId: number): Promise<Menu | null> {
  if (!Number.isInteger(termId) || termId <= 0) return null;
  const rows = await db.query<MenuRow>(
    `SELECT t.term_id AS termid, tt.term_taxonomy_id AS taxonomyid, t.name AS name,
            t.slug AS slug, tt.count AS count
     FROM ${db.tables.terms} t
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
     WHERE tt.taxonomy = ? AND t.term_id = ?
     LIMIT 1`,
    [NAV_MENU, termId],
  );
  return rows[0] ? normalizeMenu(rows[0]) : null;
}

async function requireMenu(db: Database, termId: number) {
  const menu = await findMenu(db, termId);
  if (!menu) throw new AppError("menu.missing");
  return menu;
}

async function findMenuItem(db: Database, itemId: number) {
  if (!Number.isInteger(itemId) || itemId <= 0) return null;
  const rows = await db.query<{
    id: number;
    termid: number;
    taxonomyid: number;
    parentid: string | null;
  }>(
    `SELECT p."ID" AS id, tt.term_id AS termid, tt.term_taxonomy_id AS taxonomyid,
            COALESCE((
              SELECT m.meta_value FROM ${db.tables.postmeta} m
              WHERE m.post_id = p."ID" AND m.meta_key = '_menu_item_menu_item_parent'
              LIMIT 1
            ), '0') AS parentid
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_taxonomy_id = r.term_taxonomy_id
     WHERE p."ID" = ? AND p.post_type = 'nav_menu_item' AND tt.taxonomy = ?
     LIMIT 1`,
    [itemId, NAV_MENU],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    termId: row.termid,
    taxonomyId: row.taxonomyid,
    parentId: Number(row.parentid) || 0,
  };
}

async function normalizeMenuItemInput(
  db: Database,
  termId: number,
  input: MenuItemInput,
  excludeItemId = 0,
): Promise<NormalizedMenuItem> {
  const requestedTitle = input.title.trim();
  if (requestedTitle.length > 200) throw new AppError("menu.item");
  const parentId = input.parentId;
  if (!Number.isInteger(parentId) || parentId < 0) throw new AppError("menu.parent");
  if (parentId === excludeItemId && excludeItemId > 0) throw new AppError("menu.parent");
  if (parentId > 0) {
    const items = await listMenuItems(termId);
    const byId = new Map(items.map((item) => [item.id, item]));
    let cursor = parentId;
    const seen = new Set<number>();
    while (cursor) {
      if (cursor === excludeItemId || seen.has(cursor)) throw new AppError("menu.parent");
      const parent = byId.get(cursor);
      if (!parent) throw new AppError("menu.parent");
      seen.add(cursor);
      cursor = parent.parentId;
    }
  }

  if (input.type === "custom") {
    const url = safeMenuHref(input.url);
    if (!url) throw new AppError("menu.url");
    return {
      title: requestedTitle || url,
      type: "custom",
      object: "custom",
      objectId: 0,
      url,
      parentId,
      target: normalizeTarget(input.target),
    };
  }

  if (input.type === "post_type") {
    if (input.object !== "post" && input.object !== "page") throw new AppError("menu.type");
    if (!Number.isInteger(input.objectId) || input.objectId <= 0)
      throw new AppError("menu.objectMissing");
    const rows = await db.query<{ title: string; slug: string; type: string }>(
      `SELECT post_title AS title, post_name AS slug, post_type AS type
       FROM ${db.tables.posts}
       WHERE "ID" = ? AND post_type = ? AND post_status = 'publish'
       LIMIT 1`,
      [input.objectId, input.object],
    );
    const row = rows[0];
    if (!row) throw new AppError("menu.objectMissing");
    return {
      title: requestedTitle || row.title || `#${input.objectId}`,
      type: "post_type",
      object: input.object,
      objectId: input.objectId,
      url: row.type === "page" ? "" : contentPath(row.slug),
      parentId,
      target: normalizeTarget(input.target),
    };
  }

  if (input.type === "taxonomy") {
    if (input.object !== "category") throw new AppError("menu.type");
    if (!Number.isInteger(input.objectId) || input.objectId <= 0)
      throw new AppError("menu.objectMissing");
    const rows = await db.query<{ title: string; slug: string }>(
      `SELECT t.name AS title, t.slug AS slug
       FROM ${db.tables.terms} t
       JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
       WHERE t.term_id = ? AND tt.taxonomy = 'category'
       LIMIT 1`,
      [input.objectId],
    );
    const row = rows[0];
    if (!row) throw new AppError("menu.objectMissing");
    return {
      title: requestedTitle || row.title || `#${input.objectId}`,
      type: "taxonomy",
      object: "category",
      objectId: input.objectId,
      url: "",
      parentId,
      target: normalizeTarget(input.target),
    };
  }

  throw new AppError("menu.type");
}

async function nextItemOrder(db: Database, taxonomyId: number, parentId: number) {
  const rows = await db.query<{ nextorder: number }>(
    `SELECT COALESCE(MAX(p.menu_order), 0) + 1 AS nextorder
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     JOIN ${db.tables.postmeta} m
       ON m.post_id = p."ID" AND m.meta_key = '_menu_item_menu_item_parent'
     WHERE r.term_taxonomy_id = ? AND p.post_type = 'nav_menu_item'
       AND CAST(m.meta_value AS INTEGER) = ?`,
    [taxonomyId, parentId],
  );
  return Number(rows[0]?.nextorder ?? 1);
}

async function writeMenuItemMeta(db: Database, itemId: number, fields: NormalizedMenuItem) {
  await db.execute(
    `DELETE FROM ${db.tables.postmeta} WHERE post_id = ? AND meta_key IN (${ITEM_META_KEYS.map(() => "?").join(", ")})`,
    [itemId, ...ITEM_META_KEYS],
  );
  const values: Record<(typeof ITEM_META_KEYS)[number], string> = {
    _menu_item_type: fields.type,
    _menu_item_object: fields.object,
    _menu_item_object_id: String(fields.objectId),
    _menu_item_url: fields.url,
    _menu_item_menu_item_parent: String(fields.parentId),
    _menu_item_target: fields.target,
  };
  for (const key of ITEM_META_KEYS) {
    await db.execute(
      `INSERT INTO ${db.tables.postmeta} (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
      [itemId, key, values[key]],
    );
  }
}

async function recountMenu(db: Database, termId: number) {
  await db.execute(
    `UPDATE ${db.tables.termTaxonomy}
     SET count = (
       SELECT COUNT(*) FROM ${db.tables.termRelationships} r
       JOIN ${db.tables.posts} p ON p."ID" = r.object_id
       WHERE r.term_taxonomy_id = ${db.tables.termTaxonomy}.term_taxonomy_id
         AND p.post_type = 'nav_menu_item'
     )
     WHERE term_id = ? AND taxonomy = ?`,
    [termId, NAV_MENU],
  );
}

async function publishedPagePaths(db: Database) {
  const rows = await db.query<{ id: number; slug: string; parentid: number }>(
    `SELECT "ID" AS id, post_name AS slug, post_parent AS parentid
     FROM ${db.tables.posts}
     WHERE post_type = 'page' AND post_status = 'publish'`,
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  const paths = new Map<number, string>();
  const pathFor = (id: number, seen: Set<number>): string => {
    const cached = paths.get(id);
    if (cached) return cached;
    const row = byId.get(id);
    if (!row || seen.has(id)) return "";
    const nextSeen = new Set(seen).add(id);
    const parent = row.parentid ? pathFor(row.parentid, nextSeen) : "";
    if (row.parentid && !parent) return "";
    const path = `${parent}/${row.slug}`.replace(/\/+/g, "/");
    paths.set(id, path);
    return path;
  };
  for (const row of rows) pathFor(row.id, new Set());
  return paths;
}

async function readThemeMenuLocations() {
  const db = await requestDb();
  const rows = await db.query<{ option_name: string; option_value: string }>(
    `SELECT option_name, option_value FROM ${db.tables.options} WHERE option_name LIKE 'theme_mods_%'`,
  );
  for (const row of rows) {
    const parsed = parsePhpSerialized(row.option_value ?? "");
    if (!isPhpObject(parsed)) continue;
    const locations = parsed.nav_menu_locations;
    if (!isPhpObject(locations)) continue;
    const termId = toTermId(locations[PRIMARY_LOCATION]);
    if (termId) return termId;
  }
  return 0;
}

async function readNextpressMenuLocations() {
  const raw = await readOption(LOCATIONS_OPTION);
  if (!raw) return 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPhpObject(parsed)) return 0;
    return toTermId(parsed[PRIMARY_LOCATION]);
  } catch {
    return 0;
  }
}

async function readLocationsOption(): Promise<Record<string, unknown>> {
  const raw = await readOption(LOCATIONS_OPTION);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPhpObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function parsePhpSerialized(input: string): PhpValue | undefined {
  const state = { pos: 0 };
  const source = input.trimEnd();
  const result = parseValue(source, state);
  if (result === undefined || state.pos !== source.length) return undefined;
  return result;
}

function parseValue(input: string, state: { pos: number }): PhpValue | undefined {
  const rest = input.slice(state.pos);
  if (rest.startsWith("N;")) {
    state.pos += 2;
    return null;
  }
  const bool = /^b:([01]);/.exec(rest);
  if (bool) {
    state.pos += bool[0].length;
    return bool[1] === "1";
  }
  const int = /^i:(-?\d+);/.exec(rest);
  if (int) {
    state.pos += int[0].length;
    return Number(int[1]);
  }
  const float = /^d:(-?\d+(?:\.\d+)?);/.exec(rest);
  if (float) {
    state.pos += float[0].length;
    return Number(float[1]);
  }
  const string = readPhpString(input, state.pos);
  if (string) {
    state.pos = string.pos;
    return string.value;
  }
  const array = /^a:(\d+):\{/.exec(rest);
  if (array) {
    state.pos += array[0].length;
    const result: { [key: string]: PhpValue } = {};
    for (let index = 0; index < Number(array[1]); index += 1) {
      const key = parseValue(input, state);
      if (typeof key !== "string") return undefined;
      const value = parseValue(input, state);
      if (value === undefined) return undefined;
      result[key] = value;
    }
    if (input[state.pos] !== "}") return undefined;
    state.pos += 1;
    return result;
  }
  return undefined;
}

function readPhpString(input: string, pos: number) {
  const match = /^s:(\d+):"/.exec(input.slice(pos));
  if (!match) return null;
  const length = Number(match[1]);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const bytes = new Uint8Array(length);
  let cursor = pos + match[0].length;
  let byteIndex = 0;
  while (byteIndex < length && cursor < input.length) {
    const codePoint = input.codePointAt(cursor) ?? 0;
    const encoded = encoder.encode(String.fromCodePoint(codePoint));
    if (byteIndex + encoded.length > length) return null;
    bytes.set(encoded, byteIndex);
    byteIndex += encoded.length;
    cursor += codePoint > 0xffff ? 2 : 1;
  }
  if (byteIndex !== length || input[cursor] !== '"' || input[cursor + 1] !== ";") return null;
  return { value: decoder.decode(bytes), pos: cursor + 2 };
}

function cleanMenuName(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name || name.length > 200) throw new AppError("menu.name");
  return name;
}

async function uniqueMenuSlug(db: Database, base: string, exceptTermId = 0) {
  if (!base) return "";
  let candidate = base.slice(0, 200);
  for (let attempt = 2; attempt < 50; attempt += 1) {
    const rows = await db.query<{ termid: number }>(
      `SELECT t.term_id AS termid
       FROM ${db.tables.terms} t
       JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
       WHERE tt.taxonomy = ? AND t.slug = ? AND t.term_id <> ?
       LIMIT 1`,
      [NAV_MENU, candidate, exceptTermId],
    );
    if (rows.length === 0) return candidate;
    candidate = `${base}-${attempt}`.slice(0, 200);
  }
  return "";
}

function applyMenuItemMeta(item: MenuItem, key: string, value: string) {
  switch (key) {
    case "_menu_item_type":
      item.type = value;
      break;
    case "_menu_item_object":
      item.object = value;
      break;
    case "_menu_item_object_id":
      item.objectId = Number(value) || 0;
      break;
    case "_menu_item_url":
      item.url = value;
      break;
    case "_menu_item_menu_item_parent":
      item.parentId = Number(value) || 0;
      break;
    case "_menu_item_target":
      item.target = value === "_blank" ? "_blank" : "";
      break;
  }
}

function normalizeTarget(value: string) {
  return value === "_blank" ? "_blank" : "";
}

function toTermId(value: PhpValue | unknown) {
  const id = typeof value === "number" || typeof value === "string" ? Number(value) : 0;
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function isPhpObject(value: unknown): value is { [key: string]: PhpValue } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeMenu(row: MenuRow): Menu {
  return {
    termId: Number(row.termid),
    taxonomyId: Number(row.taxonomyid),
    name: row.name,
    slug: row.slug,
    count: Number(row.count ?? 0),
  };
}
