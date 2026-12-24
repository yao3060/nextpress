import { serializePhp } from "./php-serialize";

/** WordPress core default roles (single site), from wp-admin/includes/schema.php. */
export const CORE_ROLE_SLUGS = [
  "administrator",
  "editor",
  "author",
  "contributor",
  "subscriber",
] as const;

export type CoreRole = (typeof CORE_ROLE_SLUGS)[number];

export const DEFAULT_WP_ROLE: CoreRole = "subscriber";

export const CORE_ROLE_LEVELS: Record<CoreRole, number> = {
  administrator: 10,
  editor: 7,
  author: 2,
  contributor: 1,
  subscriber: 0,
};

function capMap(caps: readonly string[], level: number): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const cap of caps) map[cap] = true;
  for (let i = 0; i <= level; i += 1) map[`level_${i}`] = true;
  return map;
}

const ADMINISTRATOR_CAPS = [
  "switch_themes",
  "edit_themes",
  "activate_plugins",
  "edit_plugins",
  "edit_users",
  "edit_files",
  "manage_options",
  "moderate_comments",
  "manage_categories",
  "manage_links",
  "upload_files",
  "import",
  "unfiltered_html",
  "edit_posts",
  "edit_others_posts",
  "edit_published_posts",
  "publish_posts",
  "edit_pages",
  "read",
  "edit_others_pages",
  "edit_published_pages",
  "publish_pages",
  "delete_pages",
  "delete_others_pages",
  "delete_published_pages",
  "delete_posts",
  "delete_others_posts",
  "delete_published_posts",
  "delete_private_posts",
  "edit_private_posts",
  "read_private_posts",
  "delete_private_pages",
  "edit_private_pages",
  "read_private_pages",
  "delete_users",
  "create_users",
  "add_users",
  "list_users",
  "remove_users",
  "promote_users",
  "edit_theme_options",
  "customize",
  "delete_site",
  "edit_dashboard",
  "export",
  "update_plugins",
  "delete_plugins",
  "install_plugins",
  "update_themes",
  "install_themes",
  "delete_themes",
  "update_core",
] as const;

const EDITOR_CAPS = [
  "moderate_comments",
  "manage_categories",
  "manage_links",
  "upload_files",
  "unfiltered_html",
  "edit_posts",
  "edit_others_posts",
  "edit_published_posts",
  "publish_posts",
  "edit_pages",
  "read",
  "edit_others_pages",
  "edit_published_pages",
  "publish_pages",
  "delete_pages",
  "delete_others_pages",
  "delete_published_pages",
  "delete_posts",
  "delete_others_posts",
  "delete_published_posts",
  "delete_private_posts",
  "edit_private_posts",
  "read_private_posts",
  "delete_private_pages",
  "edit_private_pages",
  "read_private_pages",
] as const;

const AUTHOR_CAPS = [
  "upload_files",
  "edit_posts",
  "edit_published_posts",
  "publish_posts",
  "delete_posts",
  "delete_published_posts",
  "read",
] as const;

const CONTRIBUTOR_CAPS = ["edit_posts", "delete_posts", "read"] as const;
const SUBSCRIBER_CAPS = ["read"] as const;

export type WpRoleDefinition = { name: string; capabilities: Record<string, boolean> };
export type WpRoleMap = Record<string, WpRoleDefinition>;

/** WordPress core default role definitions, used when wp_user_roles option is absent. */
export const CORE_WP_ROLES: WpRoleMap = {
  administrator: {
    name: "Administrator",
    capabilities: capMap(ADMINISTRATOR_CAPS, CORE_ROLE_LEVELS.administrator),
  },
  editor: {
    name: "Editor",
    capabilities: capMap(EDITOR_CAPS, CORE_ROLE_LEVELS.editor),
  },
  author: {
    name: "Author",
    capabilities: capMap(AUTHOR_CAPS, CORE_ROLE_LEVELS.author),
  },
  contributor: {
    name: "Contributor",
    capabilities: capMap(CONTRIBUTOR_CAPS, CORE_ROLE_LEVELS.contributor),
  },
  subscriber: {
    name: "Subscriber",
    capabilities: capMap(SUBSCRIBER_CAPS, CORE_ROLE_LEVELS.subscriber),
  },
};

export function serializeWpRoles(roles: WpRoleMap = CORE_WP_ROLES): string {
  return serializePhp(roles as unknown as Parameters<typeof serializePhp>[0]);
}
