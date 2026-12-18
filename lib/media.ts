import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/lib/env";
import { insertRow } from "@/lib/db";
import { AppError } from "./app-error";
import { requestDb } from "./request-db";
import { wpNow } from "./wp-date";

const MAX_BYTES = 5 * 1024 * 1024;
const FILE_META = "_wp_attached_file";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

export type MediaItem = {
  id: number;
  title: string;
  mime: string;
  file: string;
  url: string;
};

export async function listMedia() {
  const db = await requestDb();
  const rows = await db.query<{ id: number; title: string; mime: string; file: string | null }>(
    `SELECT p."ID" AS id, p.post_title AS title, p.post_mime_type AS mime, m.meta_value AS file
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.postmeta} m ON m.post_id = p."ID" AND m.meta_key = ?
     WHERE p.post_type = 'attachment'
     ORDER BY p."ID" DESC`,
    [FILE_META],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    mime: row.mime,
    file: row.file ?? "",
    url: row.file ? `/media/${row.file}` : "",
  }));
}

export async function countMedia() {
  const db = await requestDb();
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM ${db.tables.posts} WHERE post_type = 'attachment'`,
  );
  return Number(rows[0]?.count ?? 0);
}

export async function saveMedia(input: { bytes: Buffer; filename: string; authorId: number }) {
  if (input.bytes.length === 0) throw new AppError("media.required");
  if (input.bytes.length > MAX_BYTES) throw new AppError("media.size");
  const mime = imageType(input.bytes);
  if (!mime) throw new AppError("media.type");
  const now = new Date();
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const filename = `${randomBytes(8).toString("hex")}.${EXTENSIONS[mime]}`;
  const relative = `${folder}/${filename}`;
  const target = resolveUpload(relative);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, input.bytes);
  const db = await requestDb();
  const stamp = wpNow(now);
  const title = fileTitle(input.filename);
  const guid = `${getEnv().siteUrl.replace(/\/$/, "")}/media/${relative}`;
  try {
    const id = await db.transaction(async (tx) => {
      const postId = await insertRow(
        tx,
        `INSERT INTO ${tx.tables.posts} (
          post_author, post_date, post_date_gmt, post_content, post_title, post_excerpt,
          post_status, comment_status, ping_status, post_password, post_name,
          to_ping, pinged, post_modified, post_modified_gmt, post_content_filtered,
          post_parent, guid, menu_order, post_type, post_mime_type, comment_count
        ) VALUES (?, ?, ?, '', ?, '', 'inherit', 'closed', 'closed', '', ?, '', '', ?, ?, '', 0, ?, 0, 'attachment', ?, 0)`,
        [input.authorId, stamp, stamp, title, filename, stamp, stamp, guid, mime],
      );
      await tx.execute(
        `INSERT INTO ${tx.tables.postmeta} (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
        [postId, FILE_META, relative],
      );
      return postId;
    });
    return id;
  } catch (error) {
    await rm(target, { force: true });
    throw error;
  }
}

export async function deleteMedia(id: number) {
  const db = await requestDb();
  const rows = await db.query<{ file: string | null }>(
    `SELECT m.meta_value AS file
     FROM ${db.tables.posts} p
     LEFT JOIN ${db.tables.postmeta} m ON m.post_id = p."ID" AND m.meta_key = ?
     WHERE p."ID" = ? AND p.post_type = 'attachment'
     LIMIT 1`,
    [FILE_META, id],
  );
  const row = rows[0];
  if (!row) throw new AppError("media.missing");
  const target = row.file ? safeUpload(row.file) : null;
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.postmeta} WHERE post_id = ?`, [id]);
    await tx.execute(`DELETE FROM ${tx.tables.posts} WHERE "ID" = ? AND post_type = 'attachment'`, [
      id,
    ]);
  });
  if (target) await rm(target, { force: true });
}

function safeUpload(relative: string) {
  try {
    return resolveUpload(relative);
  } catch {
    return null;
  }
}

export function resolveUpload(relative: string) {
  if (
    !relative ||
    relative.includes("\\") ||
    relative.includes("..") ||
    path.isAbsolute(relative)
  ) {
    throw new AppError("media.path");
  }
  const uploads = path.resolve(process.cwd(), "uploads");
  const target = path.resolve(uploads, ...relative.split("/").filter(Boolean));
  const fromRoot = path.relative(uploads, target);
  if (fromRoot.startsWith("..") || path.isAbsolute(fromRoot)) throw new AppError("media.path");
  return target;
}

function imageType(bytes: Buffer) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  const gif = bytes.subarray(0, 6).toString("ascii");
  if (gif === "GIF87a" || gif === "GIF89a") return "image/gif";
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function fileTitle(filename: string) {
  const base = filename.split(/[/\\]/).pop()?.trim() || "图片";
  return base.slice(0, 180);
}
