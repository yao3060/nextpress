import "server-only";

import { cache } from "react";
import { getEnv } from "@/lib/env";
import { insertRow } from "@/lib/db";
import { AppError } from "./app-error";
import { renderContentHtml } from "./sanitize";
import { removeObjectTerms } from "./terms";
import { requestDb } from "./request-db";
import { canonicalSlug, isReservedSlug, isValidSlug, slugVariants, slugify } from "./slug";
import { getSiteSettings } from "./options";
import { parsePageBlocks, type PageBlocks } from "./puck-config";
import { wpNow } from "./wp-date";

export type ContentType = "post" | "page";
export type ContentStatus = "draft" | "publish";

export const CONTENT_FILTERS = ["all", "mine", "publish", "draft", "trash"] as const;
export type ContentFilter = (typeof CONTENT_FILTERS)[number];
export type ContentCounts = Record<ContentFilter, number>;

export type ContentSummary = {
  id: number;
  title: string;
  slug: string;
  status: string;
  date: string;
  authorId: number;
  parentId: number;
};

export type ContentEntry = ContentSummary & {
  content: string;
  excerpt: string;
  author: string;
  type: ContentType;
};

export type ContentInput = {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  status: string;
  authorId: number;
  parentId: number;
};

type ContentEntryRow = Omit<ContentEntry, "authorId" | "parentId"> & {
  authorid: number;
  parentid: number;
};

function withParentId(row: ContentEntryRow): ContentEntry {
  return { ...row, authorId: Number(row.authorid), parentId: Number(row.parentid) };
}

const selectEntry = `p."ID" AS id, p.post_title AS title, p.post_name AS slug, p.post_status AS status,
  p.post_date AS date, p.post_content AS content, p.post_excerpt AS excerpt, p.post_type AS type,
  p.post_author AS authorid, p.post_parent AS parentid,
  COALESCE(NULLIF(u.display_name, ''), u.user_login, '') AS author`;

const TRASH_STATUS_META = "_wp_trash_meta_status";
const THUMBNAIL_META = "_thumbnail_id";
const BLOCKS_META = "blocks";

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function parseContentFilter(value: string | undefined): ContentFilter {
  return value && (CONTENT_FILTERS as readonly string[]).includes(value)
    ? (value as ContentFilter)
    : "all";
}

export async function listContent(
  type: ContentType,
  options: {
    filter?: ContentFilter;
    search?: string;
    authorId?: number;
    categoryId?: number;
  } = {},
) {
  const db = await requestDb();
  const filter = options.filter ?? "all";
  const search = options.search?.trim() ?? "";
  const conditions = ["p.post_type = ?"];
  const params: (string | number)[] = [type];

  if (filter === "mine") {
    conditions.push("p.post_status <> 'trash'", "p.post_author = ?");
    params.push(options.authorId ?? 0);
  } else if (filter === "publish" || filter === "draft" || filter === "trash") {
    conditions.push("p.post_status = ?");
    params.push(filter);
  } else {
    conditions.push("p.post_status <> 'trash'");
  }

  if (search) {
    const term = `%${escapeLike(search)}%`;
    conditions.push(
      `(LOWER(p.post_title) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(p.post_content) LIKE LOWER(?) ESCAPE '\\'
        OR LOWER(p.post_excerpt) LIKE LOWER(?) ESCAPE '\\')`,
    );
    params.push(term, term, term);
  }

  if (options.categoryId) {
    conditions.push(categoryCondition(db, "p"));
    params.push(options.categoryId);
  }

  const rows = await db.query<
    Omit<ContentSummary, "authorId" | "parentId"> & {
      authorid: number;
      parentid: number;
      author: string;
    }
  >(
    `SELECT p."ID" AS id, p.post_title AS title, p.post_name AS slug, p.post_status AS status,
            p.post_date AS date, p.post_author AS authorid, p.post_parent AS parentid,
            COALESCE(NULLIF(u.display_name, ''), u.user_login, '') AS author
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.post_modified DESC, p."ID" DESC`,
    params,
  );
  return rows.map(({ authorid, parentid, ...row }) => ({
    ...row,
    authorId: Number(authorid),
    parentId: Number(parentid),
  }));
}

function categoryCondition(db: Awaited<ReturnType<typeof requestDb>>, alias: string) {
  return `EXISTS (
    SELECT 1 FROM ${db.tables.termRelationships} r
    JOIN ${db.tables.termTaxonomy} tt ON tt.term_taxonomy_id = r.term_taxonomy_id
    WHERE r.object_id = ${alias}."ID" AND r.term_taxonomy_id = ? AND tt.taxonomy = 'category'
  )`;
}

export async function countContentViews(
  type: ContentType,
  authorId: number,
  categoryId?: number,
): Promise<ContentCounts> {
  const db = await requestDb();
  const params: (string | number)[] = [authorId, type];
  let categoryFilter = "";
  if (categoryId) {
    categoryFilter = `AND ${categoryCondition(db, "p")}`;
    params.push(categoryId);
  }
  const rows = await db.query<{
    allcount: number;
    minecount: number;
    publishcount: number;
    draftcount: number;
    trashcount: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN p.post_status <> 'trash' THEN 1 ELSE 0 END), 0) AS allcount,
       COALESCE(SUM(CASE WHEN p.post_status <> 'trash' AND p.post_author = ? THEN 1 ELSE 0 END), 0) AS minecount,
       COALESCE(SUM(CASE WHEN p.post_status = 'publish' THEN 1 ELSE 0 END), 0) AS publishcount,
       COALESCE(SUM(CASE WHEN p.post_status = 'draft' THEN 1 ELSE 0 END), 0) AS draftcount,
       COALESCE(SUM(CASE WHEN p.post_status = 'trash' THEN 1 ELSE 0 END), 0) AS trashcount
     FROM ${db.tables.posts} p
     WHERE p.post_type = ? ${categoryFilter}`,
    params,
  );
  const row = rows[0];
  return {
    all: Number(row?.allcount ?? 0),
    mine: Number(row?.minecount ?? 0),
    publish: Number(row?.publishcount ?? 0),
    draft: Number(row?.draftcount ?? 0),
    trash: Number(row?.trashcount ?? 0),
  };
}

export async function countContent(type: ContentType) {
  const db = await requestDb();
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM ${db.tables.posts} WHERE post_type = ?`,
    [type],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function getContent(id: number, type: ContentType) {
  const db = await requestDb();
  const rows = await db.query<ContentEntryRow>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p."ID" = ? AND p.post_type = ?
     LIMIT 1`,
    [id, type],
  );
  return rows[0] ? withParentId(rows[0]) : null;
}

export async function listPageOptions() {
  const db = await requestDb();
  const rows = await db.query<{ id: number; title: string; parentid: number }>(
    `SELECT "ID" AS id, post_title AS title, post_parent AS parentid
     FROM ${db.tables.posts}
     WHERE post_type = 'page' AND post_status <> 'trash'
     ORDER BY post_parent, "ID"`,
  );
  return rows.map((row) => ({ id: row.id, title: row.title, parentId: row.parentid }));
}

export async function getFeaturedImageId(postId: number) {
  const db = await requestDb();
  const rows = await db.query<{ meta_value: string | null }>(
    `SELECT meta_value FROM ${db.tables.postmeta}
     WHERE post_id = ? AND meta_key = ? LIMIT 1`,
    [postId, THUMBNAIL_META],
  );
  const id = Number(rows[0]?.meta_value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

export async function setFeaturedImage(postId: number, attachmentId: number | null) {
  const db = await requestDb();
  if (attachmentId !== null) {
    const attachment = await db.query<{ id: number }>(
      `SELECT "ID" AS id FROM ${db.tables.posts}
       WHERE "ID" = ? AND post_type = 'attachment' LIMIT 1`,
      [attachmentId],
    );
    if (!attachment.length) throw new AppError("media.missing");
  }
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ? AND meta_key = ?`, [
      postId,
      THUMBNAIL_META,
    ]);
    if (attachmentId !== null) {
      await tx.execute(
        `INSERT INTO ${tx.tables.postmeta} (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
        [postId, THUMBNAIL_META, String(attachmentId)],
      );
    }
  });
}

export async function getPageBlocks(postId: number): Promise<PageBlocks | null> {
  const db = await requestDb();
  const rows = await db.query<{ meta_value: string | null }>(
    `SELECT meta_value FROM ${db.tables.postmeta}
     WHERE post_id = ? AND meta_key = ? LIMIT 1`,
    [postId, BLOCKS_META],
  );
  return parsePageBlocks(rows[0]?.meta_value ?? "");
}

export async function setPageBlocks(postId: number, blocks: PageBlocks | null) {
  const db = await requestDb();
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ? AND meta_key = ?`, [
      postId,
      BLOCKS_META,
    ]);
    if (blocks) {
      await tx.execute(
        `INSERT INTO ${tx.tables.postmeta} (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
        [postId, BLOCKS_META, JSON.stringify(blocks)],
      );
    }
  });
}

export async function countPublishedPosts() {
  const db = await requestDb();
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM ${db.tables.posts} WHERE post_type = 'post' AND post_status = 'publish'`,
  );
  return Number(rows[0]?.count ?? 0);
}

export async function listPublishedPosts(limit: number, offset = 0) {
  const db = await requestDb();
  const rows = await db.query<ContentEntryRow>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p.post_type = 'post' AND p.post_status = 'publish'
     ORDER BY p.post_date DESC, p."ID" DESC
     LIMIT ? OFFSET ?`,
    [limit, offset],
  );
  return rows.map(withParentId);
}

export async function countPublishedPostsByTerm(taxonomyId: number) {
  const db = await requestDb();
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     WHERE r.term_taxonomy_id = ?
       AND p.post_type = 'post'
       AND p.post_status = 'publish'`,
    [taxonomyId],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function listPublishedPostsByTerm(taxonomyId: number, limit: number, offset = 0) {
  const db = await requestDb();
  const rows = await db.query<ContentEntryRow>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE r.term_taxonomy_id = ?
       AND p.post_type = 'post'
       AND p.post_status = 'publish'
     ORDER BY p.post_date DESC, p."ID" DESC
     LIMIT ? OFFSET ?`,
    [taxonomyId, limit, offset],
  );
  return rows.map(withParentId);
}

export const findPublished = cache(async (rawSlug: string) => {
  const slug = canonicalSlug(rawSlug);
  const page = await findPublishedOfType(slug, "page");
  if (page) return page;
  return findPublishedOfType(slug, "post");
});

type PageRow = { id: number; slug: string; parentid: number };

async function queryPageRows(publishedOnly = false) {
  const db = await requestDb();
  return db.query<PageRow>(
    `SELECT "ID" AS id, post_name AS slug, post_parent AS parentid
     FROM ${db.tables.posts}
     WHERE post_type = 'page' AND post_status <> 'trash'${
       publishedOnly ? " AND post_status = 'publish'" : ""
     }`,
  );
}

function buildPagePaths(rows: PageRow[]) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const paths = new Map<number, string>();
  const pathFor = (id: number, seen: Set<number>): string => {
    const cached = paths.get(id);
    if (cached) return cached;
    const row = byId.get(id);
    if (!row || seen.has(id)) return "";
    seen.add(id);
    const parent = row.parentid ? pathFor(row.parentid, seen) : "";
    const path = `${parent}/${row.slug}`;
    paths.set(id, path);
    return path;
  };
  for (const row of rows) pathFor(row.id, new Set());
  return paths;
}

export async function listPagePaths() {
  return buildPagePaths(await queryPageRows());
}

export async function getPagePath(id: number) {
  const paths = await listPagePaths();
  return paths.get(id) ?? "";
}

export const findPublishedByPath = cache(async (rawSegments: string[]) => {
  const segments = rawSegments.map(canonicalSlug).filter(Boolean);
  if (segments.length < 2) return null;
  const rows = await queryPageRows(true);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const last = segments[segments.length - 1];
  for (const candidate of rows.filter((row) => canonicalSlug(row.slug) === last)) {
    const chain: string[] = [];
    const seen = new Set<number>();
    let cursor: number | undefined = candidate.id;
    while (cursor && !seen.has(cursor)) {
      seen.add(cursor);
      const row = byId.get(cursor);
      if (!row) break;
      chain.unshift(canonicalSlug(row.slug));
      cursor = row.parentid || undefined;
    }
    if (
      chain.length === segments.length &&
      chain.every((slug, index) => slug === segments[index])
    ) {
      return getContent(candidate.id, "page");
    }
  }
  return null;
});

export async function createContent(type: ContentType, input: ContentInput) {
  const fields = normalize(input);
  const db = await requestDb();
  await validateParent(db, type, 0, fields.parentId);
  const slug = await resolveSlug(db, fields.slug, fields.title, type);
  const { local, gmt } = await timestamps();
  const guid = `${siteBase()}/${slug}`;
  const id = await insertRow(
    db,
    `INSERT INTO ${db.tables.posts} (
      post_author, post_date, post_date_gmt, post_content, post_title, post_excerpt,
      post_status, comment_status, ping_status, post_password, post_name,
      to_ping, pinged, post_modified, post_modified_gmt, post_content_filtered,
      post_parent, guid, menu_order, post_type, post_mime_type, comment_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'closed', 'closed', '', ?, '', '', ?, ?, '', ?, ?, 0, ?, '', 0)`,
    [
      input.authorId,
      local,
      gmt,
      fields.content,
      fields.title,
      fields.excerpt,
      fields.status,
      slug,
      local,
      gmt,
      fields.parentId,
      guid,
      type,
    ],
  );
  return { id, slug };
}

export async function updateContent(id: number, type: ContentType, input: ContentInput) {
  const existing = await getContent(id, type);
  if (!existing) throw new AppError("content.missing");
  const fields = normalize(input);
  const db = await requestDb();
  await validateParent(db, type, id, fields.parentId);
  const slug = await resolveSlug(db, fields.slug, fields.title, type, id, existing.slug);
  const { local, gmt } = await timestamps();
  await db.execute(
    `UPDATE ${db.tables.posts}
     SET post_content = ?, post_title = ?, post_excerpt = ?, post_status = ?, post_name = ?,
         post_parent = ?, post_modified = ?, post_modified_gmt = ?
     WHERE "ID" = ? AND post_type = ?`,
    [
      fields.content,
      fields.title,
      fields.excerpt,
      fields.status,
      slug,
      fields.parentId,
      local,
      gmt,
      id,
      type,
    ],
  );
  return { slug, previousSlug: existing.slug };
}

export async function deleteContent(id: number, type: ContentType) {
  const existing = await getContent(id, type);
  if (!existing) throw new AppError("content.missing");
  const db = await requestDb();
  await db.transaction(async (tx) => {
    await removeObjectTerms(tx, id);
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ?`, [id]);
    await tx.execute(`DELETE FROM ${tx.tables.posts} WHERE "ID" = ? AND post_type = ?`, [id, type]);
  });
  return { slug: existing.slug };
}

export async function trashContent(id: number, type: ContentType) {
  const existing = await getContent(id, type);
  if (!existing) throw new AppError("content.missing");
  if (existing.status === "trash") return { slug: existing.slug };
  const db = await requestDb();
  const { local, gmt } = await timestamps();
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ? AND meta_key = ?`, [
      id,
      TRASH_STATUS_META,
    ]);
    await tx.execute(
      `INSERT INTO ${tx.tables.postmeta} (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
      [id, TRASH_STATUS_META, existing.status],
    );
    await tx.execute(
      `UPDATE ${tx.tables.posts}
       SET post_status = 'trash', post_modified = ?, post_modified_gmt = ?
       WHERE "ID" = ? AND post_type = ?`,
      [local, gmt, id, type],
    );
  });
  return { slug: existing.slug };
}

export async function restoreContent(id: number, type: ContentType) {
  const existing = await getContent(id, type);
  if (!existing) throw new AppError("content.missing");
  const db = await requestDb();
  const meta = await db.query<{ meta_value: string | null }>(
    `SELECT meta_value FROM ${db.tables.postmeta}
     WHERE post_id = ? AND meta_key = ? LIMIT 1`,
    [id, TRASH_STATUS_META],
  );
  const previous = meta[0]?.meta_value;
  const status = previous === "publish" || previous === "draft" ? previous : "draft";
  const { local, gmt } = await timestamps();
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ? AND meta_key = ?`, [
      id,
      TRASH_STATUS_META,
    ]);
    await tx.execute(
      `UPDATE ${tx.tables.posts}
       SET post_status = ?, post_modified = ?, post_modified_gmt = ?
       WHERE "ID" = ? AND post_type = ?`,
      [status, local, gmt, id, type],
    );
  });
  return { slug: existing.slug, status };
}

export function parseStatus(value: string): ContentStatus {
  if (value === "draft" || value === "publish") return value;
  throw new AppError("content.status");
}

async function findPublishedOfType(slug: string, type: ContentType) {
  const variants = slugVariants(slug);
  if (variants.length === 0) return null;
  const db = await requestDb();
  const placeholders = variants.map(() => "?").join(", ");
  const rows = await db.query<ContentEntryRow>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p.post_name IN (${placeholders}) AND p.post_status = 'publish' AND p.post_type = ?
     LIMIT 1`,
    [...variants, type],
  );
  if (rows[0]) return withParentId(rows[0]);
  // WordPress slugs may contain literal characters that urlencode would encode.
  const all = await db.query<ContentEntryRow>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p.post_status = 'publish' AND p.post_type = ?`,
    [type],
  );
  const match = all.find((row) => canonicalSlug(row.slug) === slug);
  return match ? withParentId(match) : null;
}

function normalize(input: ContentInput) {
  const title = input.title.trim();
  const rawContent = input.content.trim();
  const content = rawContent ? renderContentHtml(rawContent) : "";
  const excerpt = input.excerpt.trim();
  const status = parseStatus(input.status);
  if (!title || title.length > 200) throw new AppError("content.title");
  if (content.length > 100_000) throw new AppError("content.body");
  if (excerpt.length > 500) throw new AppError("content.excerpt");
  return { title, content, excerpt, status, slug: input.slug.trim(), parentId: input.parentId };
}

async function validateParent(
  db: Awaited<ReturnType<typeof requestDb>>,
  type: ContentType,
  id: number,
  parentId: number,
) {
  if (type !== "page" || parentId === 0) return;
  if (parentId === id) throw new AppError("content.parent");
  const rows = await db.query<{ id: number; parentid: number }>(
    `SELECT "ID" AS id, post_parent AS parentid
     FROM ${db.tables.posts}
     WHERE post_type = 'page' AND post_status <> 'trash'`,
  );
  const parents = new Map(rows.map((row) => [row.id, row.parentid]));
  if (!parents.has(parentId)) throw new AppError("content.parent");
  const seen = new Set<number>();
  let cursor = parentId;
  while (cursor && !seen.has(cursor)) {
    if (cursor === id) throw new AppError("content.parent");
    seen.add(cursor);
    cursor = parents.get(cursor) ?? 0;
  }
}

async function resolveSlug(
  db: Awaited<ReturnType<typeof requestDb>>,
  requested: string,
  title: string,
  type: ContentType,
  excludeId?: number,
  keepSlug?: string,
) {
  if (keepSlug && requested === keepSlug) return keepSlug;
  const explicit = requested.length > 0;
  const base = slugify(requested || title) || (type === "page" ? "page" : "post");
  if (explicit) {
    const slug = requested.trim();
    if (!isValidSlug(slug)) throw new AppError("content.slug");
    if (!(await slugIsFree(db, slug, excludeId))) throw new AppError("content.slugTaken");
    return slug;
  }
  let candidate = isReservedSlug(base) ? `${base}-2` : base;
  for (
    let attempt = 2;
    attempt < 50 && !(await slugIsFree(db, candidate, excludeId));
    attempt += 1
  ) {
    candidate = `${base}-${attempt}`.slice(0, 180);
  }
  if (!(await slugIsFree(db, candidate, excludeId))) throw new AppError("content.slugUnique");
  return candidate;
}

async function slugIsFree(
  db: Awaited<ReturnType<typeof requestDb>>,
  slug: string,
  excludeId?: number,
) {
  const rows = await db.query<{ ID: number }>(
    `SELECT "ID" FROM ${db.tables.posts}
     WHERE post_name = ? AND post_type IN ('post', 'page') AND "ID" <> ?`,
    [slug, excludeId ?? 0],
  );
  return rows.length === 0;
}

async function timestamps() {
  const { timezone } = await getSiteSettings();
  const date = new Date();
  return { local: wpNow(date, timezone || "UTC"), gmt: wpNow(date, "UTC") };
}

function siteBase() {
  return getEnv().siteUrl.replace(/\/$/, "");
}
