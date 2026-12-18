import "server-only";

import sanitizeHtml from "sanitize-html";
import { isSafeImageSrc, isSafeLink, toEditorHtml } from "./html";

const COLOR = [
  /^#[0-9a-f]{3,8}$/i,
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i,
  /^hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i,
  /^[a-z]{3,20}$/i,
];

const WP_COMMENT = /<!--\s*(?:more\b[\s\S]*?|nextpage\b[\s\S]*?|\/?wp:[\w/-]+[\s\S]*?)\s*-->/g;

const URL_TAGS = new Set(["img", "video", "audio", "source", "iframe"]);

export function renderContentHtml(content: string) {
  const html = toEditorHtml(content);
  if (!html) return "";
  const comments: string[] = [];
  const marked = html.replace(WP_COMMENT, (comment) => {
    const token = `WPCOMMENT${comments.length}END`;
    comments.push(comment);
    return token;
  });
  const clean = sanitizeHtml(marked, {
    allowedTags: [
      "a",
      "abbr",
      "audio",
      "b",
      "blockquote",
      "br",
      "caption",
      "cite",
      "code",
      "col",
      "colgroup",
      "dd",
      "del",
      "div",
      "dl",
      "dt",
      "em",
      "figcaption",
      "figure",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "hr",
      "i",
      "iframe",
      "img",
      "li",
      "mark",
      "ol",
      "p",
      "pre",
      "q",
      "s",
      "small",
      "source",
      "span",
      "strong",
      "sub",
      "sup",
      "table",
      "tbody",
      "td",
      "tfoot",
      "th",
      "thead",
      "tr",
      "u",
      "ul",
      "video",
    ],
    allowedAttributes: {
      "*": ["class", "id", "title", "style"],
      a: ["href", "name", "rel", "target"],
      audio: ["controls", "preload", "src"],
      col: ["span", "width"],
      iframe: ["allow", "allowfullscreen", "frameborder", "height", "loading", "src", "width"],
      img: ["alt", "height", "loading", "sizes", "src", "srcset", "width"],
      source: ["src", "type"],
      td: ["colspan", "height", "rowspan", "width"],
      th: ["colspan", "height", "rowspan", "scope", "width"],
      video: ["controls", "height", "poster", "preload", "src", "width"],
    },
    allowedStyles: {
      "*": {
        color: COLOR,
        "background-color": COLOR,
        "text-align": [/^(?:left|right|center|justify)$/],
        "text-decoration": [/^(?:none|underline|line-through)$/],
        "font-size": [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/],
        float: [/^(?:left|right|none)$/],
        width: [/^(?:auto|\d+(?:\.\d+)?(?:px|%))$/],
        height: [/^(?:auto|\d+(?:\.\d+)?(?:px|%))$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => {
      if (frame.tag === "a") return !isSafeLink(frame.attribs.href ?? "");
      if (frame.tag === "img") return !isSafeImageSrc(frame.attribs.src ?? "");
      if (!URL_TAGS.has(frame.tag)) return false;
      const src = frame.attribs.src;
      return Boolean(src) && !isSafeImageSrc(src);
    },
  });
  return clean.replace(
    /WPCOMMENT(\d+)END/g,
    (_match, index: string) => comments[Number(index)] ?? "",
  );
}
