const RESERVED = new Set(["admin", "api", "category", "media", "tag", "uploads"]);

export function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function isReservedSlug(slug: string) {
  return RESERVED.has(slug);
}

export function isValidSlug(slug: string) {
  const value = slug.trim();
  if (!value || value.length > 180 || isReservedSlug(value)) return false;
  return /^[\p{L}\p{N}_-]+$/u.test(value);
}

export function decodePathSlug(raw: string) {
  let value = raw;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded === value) break;
      value = decoded;
    } catch {
      break;
    }
  }
  return value;
}

/** Canonical decoded slug shared by router params and WordPress percent-encoded slugs. */
export function canonicalSlug(raw: string) {
  return decodePathSlug(raw).trim();
}

/** WordPress urlencode() equivalent for UTF-8 bytes (lowercase hex). */
export function wpUrlEncodeSlug(value: string) {
  let out = "";
  for (const byte of Buffer.from(value, "utf8")) {
    const char = String.fromCharCode(byte);
    out += /[A-Za-z0-9_.-]/.test(char) ? char : `%${byte.toString(16).padStart(2, "0")}`;
  }
  return out;
}

/** Stored slug candidates for a canonical (decoded) slug. */
export function slugVariants(raw: string) {
  const canonical = canonicalSlug(raw);
  if (!canonical) return [];
  const wp = wpUrlEncodeSlug(canonical);
  const js = encodeURIComponent(canonical);
  return [...new Set([canonical, wp, wp.toUpperCase(), js, js.toLowerCase()])];
}

export function contentPath(slug: string) {
  const value = slug.trim();
  return value ? `/${value}` : "/";
}

export function publicContentUrl(slug: string, siteUrl: string) {
  const base = siteUrl.replace(/\/$/, "");
  return `${base}${contentPath(slug)}`;
}

export function termPath(taxonomy: "category" | "post_tag", slug: string) {
  const value = slug.trim();
  if (!value) return "/";
  return taxonomy === "category" ? `/category/${value}` : `/tag/${value}`;
}
