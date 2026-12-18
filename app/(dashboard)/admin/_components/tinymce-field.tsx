"use client";

import { Editor } from "@tinymce/tinymce-react";
import { useMemo, useRef, useState } from "react";
import type { Editor as TinyMCEEditor } from "tinymce";
import { toEditorHtml } from "@/lib/html";
import { useLocale, useMessages } from "./i18n";
import { MediaDialog, type EditorMedia } from "./media-dialog";
import { secondaryButton } from "./styles";

const BLOCK_FORMATS =
  "Paragraph=p;Heading 1=h1;Heading 2=h2;Heading 3=h3;Heading 4=h4;Heading 5=h5;Heading 6=h6;Preformatted=pre";

const TOOLBAR = [
  "blocks | bold italic | bullist numlist | blockquote | alignleft aligncenter alignright | link unlink | wp_more | fullscreen | wp_adv",
  "strikethrough hr forecolor | pastetext removeformat | charmap | outdent indent | undo redo | help",
];

const ALIGN_BLOCKS = "p,h1,h2,h3,h4,h5,h6,td,th,div,ul,ol,li";
const ALIGN_MEDIA = "img,table,figure";

export function TinyMceField({
  name,
  defaultValue = "",
  media,
}: {
  name: string;
  defaultValue?: string;
  media: EditorMedia[];
}) {
  const messages = useMessages();
  const locale = useLocale();
  const editorRef = useRef<TinyMCEEditor | null>(null);
  const bookmarkRef = useRef<ReturnType<TinyMCEEditor["selection"]["getBookmark"]> | null>(null);
  const [html, setHtml] = useState(() => toEditorHtml(defaultValue));
  const [mediaOpen, setMediaOpen] = useState(false);
  const [snapshotLocale, setSnapshotLocale] = useState(locale);
  const [initialValue, setInitialValue] = useState(html);
  if (snapshotLocale !== locale) {
    setSnapshotLocale(locale);
    setInitialValue(html);
  }
  const init = useMemo(() => {
    const chinese = locale === "zh-CN";
    return {
      base_url: "/tinymce",
      suffix: ".min",
      height: 420,
      menubar: false,
      branding: false,
      promotion: false,
      statusbar: false,
      resize: true,
      browser_spellcheck: true,
      entity_encoding: "raw" as const,
      convert_urls: false,
      relative_urls: false,
      remove_script_host: false,
      end_container_on_empty_block: true,
      toolbar_mode: "wrap" as const,
      plugins: "lists link charmap fullscreen help",
      toolbar: TOOLBAR,
      block_formats: BLOCK_FORMATS,
      language: chinese ? "zh-CN" : undefined,
      language_url: chinese ? "/tinymce/langs/zh-CN.js" : undefined,
      formats: {
        alignleft: [
          { selector: ALIGN_BLOCKS, styles: { textAlign: "left" } },
          { selector: ALIGN_MEDIA, classes: "alignleft" },
        ],
        aligncenter: [
          { selector: ALIGN_BLOCKS, styles: { textAlign: "center" } },
          { selector: ALIGN_MEDIA, classes: "aligncenter" },
        ],
        alignright: [
          { selector: ALIGN_BLOCKS, styles: { textAlign: "right" } },
          { selector: ALIGN_MEDIA, classes: "alignright" },
        ],
        strikethrough: { inline: "del" },
      },
      protect: [
        /<!--\s*more\b[\s\S]*?-->/g,
        /<!--\s*nextpage\b[\s\S]*?-->/g,
        /<!--\s*\/?wp:[\w/-]+[\s\S]*?-->/g,
      ],
      extended_valid_elements:
        "img[src|srcset|sizes|alt|title|class|style|width|height|loading],figure[class|style],figcaption,div[class|style|id],span[class|style],video[src|controls|width|height|poster|class],source[src|type],iframe[src|width|height|class|allow|allowfullscreen|frameborder]",
      content_style:
        "body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:16px;line-height:1.6;margin:12px}img{max-width:100%;height:auto}.alignleft{float:left;margin:0.5em 1em 0.5em 0}.alignright{float:right;margin:0.5em 0 0.5em 1em}.aligncenter{display:block;margin:0.5em auto}",
      setup(editor: TinyMCEEditor) {
        ensureToolbarStyle();
        editor.ui.registry.addIcon(
          "wp-more",
          '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M3 11h7v2H3zm11 0h7v2h-7z"/></svg>',
        );
        editor.ui.registry.addButton("wp_more", {
          icon: "wp-more",
          tooltip: messages.content.readMore,
          onAction: () => editor.insertContent("<!--more-->"),
        });
        editor.ui.registry.addToggleButton("wp_adv", {
          icon: "chevron-down",
          tooltip: messages.content.toolbarToggle,
          onAction: (api) => {
            const open = !api.isActive();
            api.setActive(open);
            api.setIcon(open ? "chevron-up" : "chevron-down");
            editor.getContainer()?.classList.toggle("wp-toolbar-advanced", open);
          },
        });
        editor.on("init", () => {
          editor.getContainer()?.classList.remove("wp-toolbar-advanced");
        });
      },
    };
  }, [locale, messages]);

  function openMedia() {
    const editor = editorRef.current;
    bookmarkRef.current = editor ? editor.selection.getBookmark(2, true) : null;
    setMediaOpen(true);
  }

  function insertImage(item: EditorMedia, alt: string) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    if (bookmarkRef.current) editor.selection.moveToBookmark(bookmarkRef.current);
    editor.insertContent(imageHtml(item, alt));
    setMediaOpen(false);
  }

  return (
    <div className="grid min-w-0 gap-1 text-sm">
      <span>{messages.content.body}</span>
      <div>
        <button
          type="button"
          className={`mb-2 ${secondaryButton}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={openMedia}
        >
          {messages.content.addMedia}
        </button>
        <Editor
          key={locale}
          tinymceScriptSrc="/tinymce/tinymce.min.js"
          licenseKey="gpl"
          initialValue={initialValue}
          onInit={(_event, editor) => {
            editorRef.current = editor;
          }}
          onEditorChange={(content) => setHtml(isEmptyEditorHtml(content) ? "" : content)}
          init={init}
        />
      </div>
      <input type="hidden" name={name} value={html} />
      {mediaOpen ? (
        <MediaDialog media={media} onClose={() => setMediaOpen(false)} onInsert={insertImage} />
      ) : null}
    </div>
  );
}

function ensureToolbarStyle() {
  if (document.getElementById("nextpress-tinymce-toolbar")) return;
  const style = document.createElement("style");
  style.id = "nextpress-tinymce-toolbar";
  style.textContent =
    ".tox-tinymce:not(.wp-toolbar-advanced) .tox-editor-header .tox-toolbar-overlord > .tox-toolbar:nth-child(2){display:none}";
  document.head.appendChild(style);
}

function imageHtml(item: EditorMedia, alt: string) {
  const idClass = item.id ? ` wp-image-${item.id}` : "";
  return `<img src="${escapeAttr(item.url)}" alt="${escapeAttr(alt.trim() || item.title)}" class="alignnone size-full${idClass}" />`;
}

function escapeAttr(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function isEmptyEditorHtml(html: string) {
  if (/<img\b/i.test(html) || /<!--/.test(html)) return false;
  return (
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/gi, " ")
      .trim().length === 0
  );
}
