import "server-only";

import { cache } from "react";
import { getEnv } from "@/lib/env";
import { insertRow } from "@/lib/db";
import { AppError } from "./app-error";
import { renderContentHtml } from "./sanitize";
import { removeObjectTerms } from "./terms";
import { requestDb } from "./request-db";
import { decodePathSlug, isReservedSlug, isValidSlug, slugify } from "./slug";
import { getSiteSettings } from "./options";
import { wpNow } from "./wp-date";

export type ContentType = "post" | "page";
export type ContentStatus = "draft" | "publish";

export type ContentSummary = {
  id: number;
  title: string;
  slug: string;
  status: string;
  date: string;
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
};

const selectEntry = `p."ID" AS id, p.post_title AS title, p.post_name AS slug, p.post_status AS status,
  p.post_date AS date, p.post_content AS content, p.post_excerpt AS excerpt, p.post_type AS type,
  COALESCE(NULLIF(u.display_name, ''), u.user_login, '') AS author`;

export async function listContent(type: ContentType) {
  const db = await requestDb();
  return db.query<ContentSummary>(
    `SELECT "ID" AS id, post_title AS title, post_name AS slug, post_status AS status, post_date AS date
     FROM ${db.tables.posts}
     WHERE post_type = ?
     ORDER BY post_modified DESC, "ID" DESC`,
    [type],
  );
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
  const rows = await db.query<ContentEntry>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p."ID" = ? AND p.post_type = ?
     LIMIT 1`,
    [id, type],
  );
  return rows[0] ?? null;
}

export async function listPublishedPosts(limit: number) {
  const db = await requestDb();
  return db.query<ContentEntry>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p.post_type = 'post' AND p.post_status = 'publish'
     ORDER BY p.post_date DESC, p."ID" DESC
     LIMIT ?`,
    [limit],
  );
}

export async function listPublishedPostsByTerm(taxonomyId: number, limit: number) {
  const db = await requestDb();
  return db.query<ContentEntry>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     JOIN ${db.tables.termRelationships} r ON r.object_id = p."ID"
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE r.term_taxonomy_id = ?
       AND p.post_type = 'post'
       AND p.post_status = 'publish'
     ORDER BY p.post_date DESC, p."ID" DESC
     LIMIT ?`,
    [taxonomyId, limit],
  );
}

export const findPublished = cache(async (rawSlug: string) => {
  const slug = decodePathSlug(rawSlug);
  const page = await findPublishedOfType(slug, "page");
  if (page) return page;
  return findPublishedOfType(slug, "post");
});

export async function createContent(type: ContentType, input: ContentInput) {
  const fields = normalize(input);
  const db = await requestDb();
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
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'closed', 'closed', '', ?, '', '', ?, ?, '', 0, ?, 0, ?, '', 0)`,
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
  const slug = await resolveSlug(db, fields.slug, fields.title, type, id);
  const { local, gmt } = await timestamps();
  await db.execute(
    `UPDATE ${db.tables.posts}
     SET post_content = ?, post_title = ?, post_excerpt = ?, post_status = ?, post_name = ?,
         post_modified = ?, post_modified_gmt = ?
     WHERE "ID" = ? AND post_type = ?`,
    [fields.content, fields.title, fields.excerpt, fields.status, slug, local, gmt, id, type],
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

export function parseStatus(value: string): ContentStatus {
  if (value === "draft" || value === "publish") return value;
  throw new AppError("content.status");
}

async function findPublishedOfType(slug: string, type: ContentType) {
  const db = await requestDb();
  const rows = await db.query<ContentEntry>(
    `SELECT ${selectEntry}
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.users} u ON u."ID" = p.post_author
     WHERE p.post_name = ? AND p.post_status = 'publish' AND p.post_type = ?
     LIMIT 1`,
    [slug, type],
  );
  return rows[0] ?? null;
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
  return { title, content, excerpt, status, slug: input.slug.trim() };
}

async function resolveSlug(
  db: Awaited<ReturnType<typeof requestDb>>,
  requested: string,
  title: string,
  type: ContentType,
  excludeId?: number,
) {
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
