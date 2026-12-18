import "server-only";

import { cache } from "react";
import { getCache } from "@/lib/cache";
import { AppError } from "./app-error";
import { requestDb } from "./request-db";
import { DATE_FORMATS, TIME_FORMATS, isTimezone } from "./wp-date";

const GROUP = "options";

export type SiteSettings = {
  blogname: string;
  blogdescription: string;
  postsPerPage: number;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  iconId: number;
  iconUrl: string;
  logoId: number;
  logoUrl: string;
};

const FILE_META = "_wp_attached_file";

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const blogname = (await getOption("blogname"))?.trim() || "Nextpress";
  const blogdescription = (await getOption("blogdescription")) ?? "";
  const raw = Number(await getOption("posts_per_page"));
  const postsPerPage = Number.isInteger(raw) && raw >= 1 && raw <= 100 ? raw : 10;
  const timezone = normalizeTimezone(await getOption("timezone_string"));
  const dateFormat = knownFormat(await getOption("date_format"), DATE_FORMATS, "Y-m-d");
  const timeFormat = knownFormat(await getOption("time_format"), TIME_FORMATS, "H:i");
  const icon = await readAttachment(await getOption("site_icon"));
  const logo = await readAttachment(await getOption("site_logo"));
  return {
    blogname,
    blogdescription,
    postsPerPage,
    timezone,
    dateFormat,
    timeFormat,
    iconId: icon.id,
    iconUrl: icon.url,
    logoId: logo.id,
    logoUrl: logo.url,
  };
});

export async function updateSiteSettings(input: {
  blogname: string;
  blogdescription: string;
  postsPerPage: number;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  iconId: number;
  logoId: number;
}) {
  const blogname = input.blogname.trim();
  const blogdescription = input.blogdescription.trim();
  if (!blogname || blogname.length > 200) throw new AppError("settings.name");
  if (blogdescription.length > 500) throw new AppError("settings.description");
  if (!Number.isInteger(input.postsPerPage) || input.postsPerPage < 1 || input.postsPerPage > 100) {
    throw new AppError("settings.perPage");
  }
  const timezone = input.timezone.trim() || "UTC";
  if (!isTimezone(timezone)) throw new AppError("settings.timezone");
  const dateFormat = requiredFormat(input.dateFormat, DATE_FORMATS, "settings.dateFormat");
  const timeFormat = requiredFormat(input.timeFormat, TIME_FORMATS, "settings.timeFormat");
  if (input.iconId) await attachmentUrl(input.iconId);
  if (input.logoId) await attachmentUrl(input.logoId);
  await setOption("blogname", blogname);
  await setOption("blogdescription", blogdescription);
  await setOption("posts_per_page", String(input.postsPerPage));
  await setOption("timezone_string", timezone);
  await setOption("date_format", dateFormat);
  await setOption("time_format", timeFormat);
  await setOption("site_icon", input.iconId ? String(input.iconId) : "0");
  await setOption("site_logo", input.logoId ? String(input.logoId) : "0");
}

function normalizeTimezone(value: string | null) {
  const zone = value?.trim() ?? "";
  return zone && isTimezone(zone) ? zone : "UTC";
}

function knownFormat<T extends string>(value: string | null, allowed: readonly T[], fallback: T) {
  const format = value?.trim() ?? "";
  return allowed.includes(format as T) ? (format as T) : fallback;
}

function requiredFormat<T extends string>(
  value: string,
  allowed: readonly T[],
  code: "settings.dateFormat" | "settings.timeFormat",
) {
  const format = value.trim();
  if (!allowed.includes(format as T)) throw new AppError(code);
  return format;
}

async function readAttachment(raw: string | null) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return { id: 0, url: "" };
  const url = await attachmentUrl(id).catch(() => "");
  return url ? { id, url } : { id: 0, url: "" };
}

async function attachmentUrl(id: number) {
  const db = await requestDb();
  const rows = await db.query<{ file: string | null }>(
    `SELECT m.meta_value AS file
     FROM ${db.tables.posts} p
     JOIN ${db.tables.postmeta} m ON m.post_id = p."ID" AND m.meta_key = ?
     WHERE p."ID" = ? AND p.post_type = 'attachment'`,
    [FILE_META, id],
  );
  const file = rows[0]?.file;
  if (!file) throw new AppError("settings.media");
  return `/media/${file}`;
}

export function readOption(name: string) {
  return getOption(name);
}

export function writeOption(name: string, value: string) {
  return setOption(name, value);
}

async function getOption(name: string) {
  const db = await requestDb();
  const cache = await getCache();
  const cached = await cache.get<string>(name, GROUP);
  if (cached !== null) return cached;
  const rows = await db.query<{ option_value: string }>(
    `SELECT option_value FROM ${db.tables.options} WHERE option_name = ?`,
    [name],
  );
  const value = rows[0]?.option_value ?? null;
  if (value !== null) await cache.set(name, value, { group: GROUP });
  return value;
}

async function setOption(name: string, value: string) {
  const db = await requestDb();
  await db.execute(`UPDATE ${db.tables.options} SET option_value = ? WHERE option_name = ?`, [
    value,
    name,
  ]);
  const rows = await db.query<{ option_id: number }>(
    `SELECT option_id FROM ${db.tables.options} WHERE option_name = ?`,
    [name],
  );
  if (rows.length === 0) {
    await db.execute(
      `INSERT INTO ${db.tables.options} (option_name, option_value, autoload) VALUES (?, ?, ?)`,
      [name, value, "on"],
    );
  }
  const cache = await getCache();
  await cache.del(name, GROUP);
}
