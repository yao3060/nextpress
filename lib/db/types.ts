export type WpPost = {
  ID: number;
  post_author: number;
  post_date: string;
  post_date_gmt: string;
  post_content: string;
  post_title: string;
  post_excerpt: string;
  post_status: string;
  comment_status: string;
  ping_status: string;
  post_password: string;
  post_name: string;
  to_ping: string;
  pinged: string;
  post_modified: string;
  post_modified_gmt: string;
  post_content_filtered: string;
  post_parent: number;
  guid: string;
  menu_order: number;
  post_type: string;
  post_mime_type: string;
  comment_count: number;
};

export type WpPostmeta = {
  meta_id: number;
  post_id: number;
  meta_key: string | null;
  meta_value: string | null;
};

export type WpUser = {
  ID: number;
  user_login: string;
  user_pass: string;
  user_nicename: string;
  user_email: string;
  user_url: string;
  user_registered: string;
  user_activation_key: string;
  user_status: number;
  display_name: string;
};

export type WpUsermeta = {
  umeta_id: number;
  user_id: number;
  meta_key: string | null;
  meta_value: string | null;
};

export type WpOption = {
  option_id: number;
  option_name: string;
  option_value: string;
  autoload: string;
};

export type WpComment = {
  comment_ID: number;
  comment_post_ID: number;
  comment_author: string;
  comment_author_email: string;
  comment_author_url: string;
  comment_author_IP: string;
  comment_date: string;
  comment_date_gmt: string;
  comment_content: string;
  comment_karma: number;
  comment_approved: string;
  comment_agent: string;
  comment_type: string;
  comment_parent: number;
  user_id: number;
};

export type WpTerm = {
  term_id: number;
  name: string;
  slug: string;
  term_group: number;
};

export type WpTermTaxonomy = {
  term_taxonomy_id: number;
  term_id: number;
  taxonomy: string;
  description: string;
  parent: number;
  count: number;
};

export type WpTermRelationship = {
  object_id: number;
  term_taxonomy_id: number;
  term_order: number;
};

export type WpLink = {
  link_id: number;
  link_url: string;
  link_name: string;
  link_image: string;
  link_target: string;
  link_description: string;
  link_visible: string;
  link_owner: number;
  link_rating: number;
  link_updated: string;
  link_rel: string;
  link_notes: string;
  link_rss: string;
};
