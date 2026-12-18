const HTML_TAG = /<\/?[a-z][^>]*>/i;

export function looksLikeHtml(value: string) {
  return HTML_TAG.test(value);
}

export function toEditorHtml(content: string) {
  const trimmed = content.trim();
  if (!trimmed) return "";
  if (looksLikeHtml(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br>")}</p>`)
    .join("");
}

const UNSAFE_SCHEME = /^(?:javascript|data|vbscript):/i;

export function isSafeLink(url: string) {
  const value = url.trim();
  if (!value || value.length > 2000 || value.startsWith("//")) return false;
  return !UNSAFE_SCHEME.test(value);
}

export function isSafeImageSrc(src: string) {
  const value = src.trim();
  if (!value || value.length > 2000 || value.startsWith("//")) return false;
  if (UNSAFE_SCHEME.test(value)) return false;
  return value.startsWith("/") || value.startsWith("https://") || value.startsWith("http://");
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
