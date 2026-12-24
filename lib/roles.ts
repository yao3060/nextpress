import "server-only";

import { parsePhpSerialized, serializePhp, type PhpValue } from "./php-serialize";
import { requestDb } from "./request-db";
import {
  CORE_ROLE_LEVELS,
  CORE_WP_ROLES,
  DEFAULT_WP_ROLE,
  type CoreRole,
  type WpRoleMap,
} from "./wp-roles-data";

export type { CoreRole, WpRoleMap, WpRoleDefinition } from "./wp-roles-data";
export { CORE_ROLE_LEVELS, CORE_ROLE_SLUGS, DEFAULT_WP_ROLE } from "./wp-roles-data";

export type UserCapabilities = {
  roles: string[];
  /** Individual capabilities stored alongside roles in {$prefix}capabilities. */
  caps: Record<string, boolean>;
};

export type CapabilityContext = {
  userId: number;
  post?: { authorId: number; status: string; type: "post" | "page" };
  targetUserId?: number;
};

/** Reads wp_user_roles from wp_options, falling back to core defaults. */
export async function getRoles(): Promise<WpRoleMap> {
  const db = await requestDb();
  const rows = await db.query<{ option_value: string | null }>(
    `SELECT option_value FROM ${db.tables.options} WHERE option_name = ? LIMIT 1`,
    [`${db.prefix}user_roles`],
  );
  const parsed = parsePhpSerialized<Record<string, unknown>>(rows[0]?.option_value);
  if (!parsed || typeof parsed !== "object") return CORE_WP_ROLES;
  const roles: WpRoleMap = {};
  for (const [slug, raw] of Object.entries(parsed)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const entry = raw as Record<string, unknown>;
    const rawCaps = entry.capabilities;
    if (!rawCaps || typeof rawCaps !== "object" || Array.isArray(rawCaps)) continue;
    roles[slug] = {
      name: typeof entry.name === "string" ? entry.name : slug,
      capabilities: normalizeCapabilities(rawCaps as Record<string, unknown>),
    };
  }
  return Object.keys(roles).length > 0 ? roles : CORE_WP_ROLES;
}

export async function getDefaultRole(roles: WpRoleMap): Promise<string> {
  const db = await requestDb();
  const rows = await db.query<{ option_value: string | null }>(
    `SELECT option_value FROM ${db.tables.options} WHERE option_name = 'default_role' LIMIT 1`,
  );
  const value = rows[0]?.option_value?.trim();
  return value && value in roles ? value : DEFAULT_WP_ROLE;
}

/** Splits WordPress's serialized {$prefix}capabilities into roles and direct caps. */
export function parseCapabilities(
  metaValue: string | null | undefined,
  roles: WpRoleMap,
): UserCapabilities {
  const parsed = parsePhpSerialized<Record<string, unknown>>(metaValue);
  const userRoles: string[] = [];
  const caps: Record<string, boolean> = {};
  if (!parsed || typeof parsed !== "object") return { roles: userRoles, caps };
  for (const [key, value] of Object.entries(parsed)) {
    const granted = value === true || value === 1 || value === "1";
    if (key in roles) {
      if (granted) userRoles.push(key);
    } else {
      caps[key] = granted;
    }
  }
  return { roles: userRoles, caps };
}

export function serializeCapabilities(role: string, caps: Record<string, boolean> = {}): string {
  return serializePhp({ [role]: true, ...caps } as PhpValue);
}

/** WordPress WP_User::get_role_caps(): union of role capabilities plus per-user caps. */
export function effectiveCapabilities(
  roles: readonly string[],
  caps: Record<string, boolean>,
  roleMap: WpRoleMap,
): Set<string> {
  const effective = new Set<string>();
  for (const role of roles) {
    const definition = roleMap[role];
    if (!definition) continue;
    for (const [cap, granted] of Object.entries(definition.capabilities)) {
      if (granted) effective.add(cap);
      else effective.delete(cap);
    }
  }
  for (const [cap, granted] of Object.entries(caps)) {
    if (granted) effective.add(cap);
    else effective.delete(cap);
  }
  return effective;
}

export function roleLevel(role: string): number {
  return role in CORE_ROLE_LEVELS ? CORE_ROLE_LEVELS[role as CoreRole] : 0;
}

/** WordPress user_can()/map_meta_cap() subset used by the admin panel. */
export function userCan(
  capabilities: ReadonlySet<string>,
  capability: string,
  context?: CapabilityContext,
): boolean {
  for (const required of mapMetaCap(capability, context)) {
    if (required === "do_not_allow") return false;
    if (!hasPrimitiveCap(capabilities, required)) return false;
  }
  return true;
}

function hasPrimitiveCap(capabilities: ReadonlySet<string>, capability: string): boolean {
  if (capabilities.has(capability)) return true;
  const level = /^level_(\d+)$/.exec(capability);
  if (level) {
    for (let i = Number(level[1]); i <= 10; i += 1) {
      if (capabilities.has(`level_${i}`)) return true;
    }
  }
  return false;
}

function mapMetaCap(capability: string, context?: CapabilityContext): string[] {
  const postCap = /^(edit|delete|read)_post$/i.exec(capability);
  if (postCap) {
    return mapPostMetaCap(postCap[1].toLowerCase() as "edit" | "delete" | "read", context);
  }

  if (capability === "publish_post" || capability === "publish_page") {
    return [capability === "publish_page" ? "publish_pages" : "publish_posts"];
  }
  if (capability === "edit_user") {
    return context?.targetUserId && context.targetUserId === context.userId
      ? ["read"]
      : ["edit_users"];
  }
  if (capability === "delete_user") return ["delete_users"];
  if (capability === "customize") return ["edit_theme_options"];
  if (
    capability === "manage_post_tags" ||
    capability === "edit_categories" ||
    capability === "edit_post_tags"
  ) {
    return ["manage_categories"];
  }
  if (capability === "assign_categories" || capability === "assign_post_tags") {
    return ["edit_posts"];
  }
  return [capability];
}

function mapPostMetaCap(action: "edit" | "delete" | "read", context?: CapabilityContext): string[] {
  const post = context?.post;
  if (!post) return [`${action}_posts`];
  const plural = post.type === "page" ? "pages" : "posts";
  const isAuthor = post.authorId === context?.userId;
  const isPublished =
    post.status === "publish" || post.status === "future" || post.status === "trash";
  const isPrivate = post.status === "private";

  if (action === "read") {
    if (isPublished || isAuthor) return ["read"];
    if (isPrivate) return [`read_private_${plural}`];
    return mapPostMetaCap("edit", context);
  }

  if (isAuthor) {
    if (isPublished) return [`${action}_published_${plural}`];
    if (isPrivate) return [`${action}_private_${plural}`];
    return [`${action}_${plural}`];
  }

  const required = [`${action}_others_${plural}`];
  if (isPublished) required.push(`${action}_published_${plural}`);
  else if (isPrivate) required.push(`${action}_private_${plural}`);
  else required.push(`${action}_${plural}`);
  return required;
}

function normalizeCapabilities(raw: Record<string, unknown>): Record<string, boolean> {
  const caps: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    caps[key] = value === true || value === 1 || value === "1";
  }
  return caps;
}
