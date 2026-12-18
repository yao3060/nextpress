export type WpColumnType = "pk" | "bigint" | "int" | "varchar" | "text" | "datetime";

export type WpColumn = {
  name: string;
  type: WpColumnType;
  length?: number;
  nullable?: boolean;
  default?: string | number;
};

export type WpIndex = {
  name: string;
  columns: string[];
  unique?: boolean;
};

export type WpTable = {
  name: string;
  columns: WpColumn[];
  primaryKey?: string[];
  indexes?: WpIndex[];
};

const pk = (name: string): WpColumn => ({ name, type: "pk" });
const bi = (name: string, fallback = 0): WpColumn => ({ name, type: "bigint", default: fallback });
const num = (name: string, fallback = 0): WpColumn => ({ name, type: "int", default: fallback });
const vc = (name: string, length: number, fallback = ""): WpColumn => ({
  name,
  type: "varchar",
  length,
  default: fallback,
});
const vcNull = (name: string, length: number): WpColumn => ({
  name,
  type: "varchar",
  length,
  nullable: true,
});
const text = (name: string, fallback = ""): WpColumn => ({ name, type: "text", default: fallback });
const textNull = (name: string): WpColumn => ({ name, type: "text", nullable: true });
const datetime = (name: string): WpColumn => ({
  name,
  type: "datetime",
  default: "0000-00-00 00:00:00",
});

/**
 * Single-site WordPress core tables from wp_get_db_schema().
 * Datetime columns are text so SQLite and Postgres can both store WordPress zero dates.
 * MySQL prefix-length indexes are full-column indexes here. Index names include the table
 * name because SQLite and Postgres require them to be unique across the database.
 * Multisite tables are intentionally omitted.
 */
export const wordpressSchema: WpTable[] = [
  {
    name: "terms",
    columns: [pk("term_id"), vc("name", 200), vc("slug", 200), bi("term_group")],
    indexes: [
      { name: "slug", columns: ["slug"] },
      { name: "name", columns: ["name"] },
    ],
  },
  {
    name: "termmeta",
    columns: [pk("meta_id"), bi("term_id"), vcNull("meta_key", 255), textNull("meta_value")],
    indexes: [
      { name: "term_id", columns: ["term_id"] },
      { name: "meta_key", columns: ["meta_key"] },
    ],
  },
  {
    name: "term_taxonomy",
    columns: [
      pk("term_taxonomy_id"),
      bi("term_id"),
      vc("taxonomy", 32),
      text("description"),
      bi("parent"),
      bi("count"),
    ],
    indexes: [
      { name: "term_id_taxonomy", columns: ["term_id", "taxonomy"], unique: true },
      { name: "taxonomy", columns: ["taxonomy"] },
    ],
  },
  {
    name: "term_relationships",
    columns: [bi("object_id"), bi("term_taxonomy_id"), num("term_order")],
    primaryKey: ["object_id", "term_taxonomy_id"],
    indexes: [{ name: "term_taxonomy_id", columns: ["term_taxonomy_id"] }],
  },
  {
    name: "comments",
    columns: [
      pk("comment_ID"),
      bi("comment_post_ID"),
      text("comment_author"),
      vc("comment_author_email", 100),
      vc("comment_author_url", 200),
      vc("comment_author_IP", 100),
      datetime("comment_date"),
      datetime("comment_date_gmt"),
      text("comment_content"),
      num("comment_karma"),
      vc("comment_approved", 20, "1"),
      vc("comment_agent", 255),
      vc("comment_type", 20, "comment"),
      bi("comment_parent"),
      bi("user_id"),
    ],
    indexes: [
      { name: "comment_post_ID", columns: ["comment_post_ID"] },
      { name: "comment_approved_date_gmt", columns: ["comment_approved", "comment_date_gmt"] },
      { name: "comment_date_gmt", columns: ["comment_date_gmt"] },
      { name: "comment_parent", columns: ["comment_parent"] },
      { name: "comment_author_email", columns: ["comment_author_email"] },
    ],
  },
  {
    name: "commentmeta",
    columns: [pk("meta_id"), bi("comment_id"), vcNull("meta_key", 255), textNull("meta_value")],
    indexes: [
      { name: "comment_id", columns: ["comment_id"] },
      { name: "meta_key", columns: ["meta_key"] },
    ],
  },
  {
    name: "links",
    columns: [
      pk("link_id"),
      vc("link_url", 255),
      vc("link_name", 255),
      vc("link_image", 255),
      vc("link_target", 25),
      vc("link_description", 255),
      vc("link_visible", 20, "Y"),
      bi("link_owner", 1),
      num("link_rating"),
      datetime("link_updated"),
      vc("link_rel", 255),
      text("link_notes"),
      vc("link_rss", 255),
    ],
    indexes: [{ name: "link_visible", columns: ["link_visible"] }],
  },
  {
    name: "options",
    columns: [
      pk("option_id"),
      vc("option_name", 191),
      text("option_value"),
      vc("autoload", 20, "yes"),
    ],
    indexes: [
      { name: "option_name", columns: ["option_name"], unique: true },
      { name: "autoload", columns: ["autoload"] },
    ],
  },
  {
    name: "posts",
    columns: [
      pk("ID"),
      bi("post_author"),
      datetime("post_date"),
      datetime("post_date_gmt"),
      text("post_content"),
      text("post_title"),
      text("post_excerpt"),
      vc("post_status", 20, "publish"),
      vc("comment_status", 20, "open"),
      vc("ping_status", 20, "open"),
      vc("post_password", 255),
      vc("post_name", 200),
      text("to_ping"),
      text("pinged"),
      datetime("post_modified"),
      datetime("post_modified_gmt"),
      text("post_content_filtered"),
      bi("post_parent"),
      vc("guid", 255),
      num("menu_order"),
      vc("post_type", 20, "post"),
      vc("post_mime_type", 100),
      bi("comment_count"),
    ],
    indexes: [
      { name: "post_name", columns: ["post_name"] },
      { name: "type_status_date", columns: ["post_type", "post_status", "post_date", "ID"] },
      { name: "post_parent", columns: ["post_parent"] },
      { name: "post_author", columns: ["post_author"] },
    ],
  },
  {
    name: "postmeta",
    columns: [pk("meta_id"), bi("post_id"), vcNull("meta_key", 255), textNull("meta_value")],
    indexes: [
      { name: "post_id", columns: ["post_id"] },
      { name: "meta_key", columns: ["meta_key"] },
    ],
  },
  {
    name: "users",
    columns: [
      pk("ID"),
      vc("user_login", 60),
      vc("user_pass", 255),
      vc("user_nicename", 50),
      vc("user_email", 100),
      vc("user_url", 100),
      datetime("user_registered"),
      vc("user_activation_key", 255),
      num("user_status"),
      vc("display_name", 250),
    ],
    indexes: [
      { name: "user_login_key", columns: ["user_login"] },
      { name: "user_nicename", columns: ["user_nicename"] },
      { name: "user_email", columns: ["user_email"] },
    ],
  },
  {
    name: "usermeta",
    columns: [pk("umeta_id"), bi("user_id"), vcNull("meta_key", 255), textNull("meta_value")],
    indexes: [
      { name: "user_id", columns: ["user_id"] },
      { name: "meta_key", columns: ["meta_key"] },
    ],
  },
];
