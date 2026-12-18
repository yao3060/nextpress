"use client";

import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import { $isLinkNode, LinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
} from "@lexical/list";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalExtensionComposer } from "@lexical/react/LexicalExtensionComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $createHeadingNode, $isHeadingNode, HeadingNode } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import { $findMatchingParent } from "@lexical/utils";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  $setSelection,
  defineExtension,
  FORMAT_TEXT_COMMAND,
  type LexicalEditor,
  type RangeSelection,
} from "lexical";
import { Component, useEffect, useMemo, useRef, useState, type JSX } from "react";
import { isSafeLink, toEditorHtml } from "@/lib/html";
import { $createImageNode, ImageNode } from "./image-node";
import { useMessages } from "./i18n";
import { MediaDialog, type EditorMedia } from "./media-dialog";

export type { EditorMedia };

const theme = {
  heading: {
    h2: "mt-4 text-2xl font-semibold",
    h3: "mt-3 text-xl font-semibold",
  },
  link: "text-blue-700 underline dark:text-blue-300",
  list: {
    listitem: "my-1",
    ol: "my-2 list-decimal pl-6",
    ul: "my-2 list-disc pl-6",
  },
  paragraph: "my-2",
  text: {
    bold: "font-semibold",
    italic: "italic",
  },
};

export function RichTextField({
  name,
  defaultValue = "",
  media,
}: {
  name: string;
  defaultValue?: string;
  media: EditorMedia[];
}) {
  const messages = useMessages();
  const initialHtml = toEditorHtml(defaultValue);
  const [html, setHtml] = useState(initialHtml);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Lexical needs DOMParser after hydration
    setReady(true);
  }, []);
  const extension = useMemo(
    () =>
      defineExtension({
        $initialEditorState: (editor: LexicalEditor) => {
          if (!initialHtml) return;
          const dom = new DOMParser().parseFromString(initialHtml, "text/html");
          const nodes = $generateNodesFromDOM(editor, dom);
          const root = $getRoot();
          root.clear();
          root.select();
          $insertNodes(nodes);
        },
        name: "nextpress",
        namespace: "nextpress",
        nodes: [HeadingNode, ListNode, ListItemNode, LinkNode, ImageNode],
        onError(error: Error) {
          throw error;
        },
        theme,
      }),
    [initialHtml],
  );

  if (!ready) {
    return (
      <div className="grid gap-1 text-sm">
        <span>{messages.content.body}</span>
        <div className="min-h-80 rounded-md border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950" />
        <input type="hidden" name={name} value={html} />
      </div>
    );
  }

  return (
    <div className="grid gap-1 text-sm">
      <span>{messages.content.body}</span>
      <LexicalExtensionComposer contentEditable={null} extension={extension}>
        <div className="overflow-hidden rounded-md border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950">
          <Toolbar media={media} />
          <div className="relative">
            <RichTextPlugin
              contentEditable={<ContentEditable className="min-h-64 px-3 py-2 outline-none" />}
              placeholder={
                <div className="pointer-events-none absolute top-2 left-3 text-zinc-400">
                  {messages.content.startWriting}
                </div>
              }
              ErrorBoundary={EditorErrorView}
            />
          </div>
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin validateUrl={isSafeLink} />
          <OnChangePlugin
            onChange={(editorState, editor) => {
              editorState.read(() => {
                const text = $getRoot().getTextContent().trim();
                const next = $generateHtmlFromNodes(editor);
                setHtml(text || next.includes("<img") ? next : "");
              });
            }}
          />
        </div>
      </LexicalExtensionComposer>
      <input type="hidden" name={name} value={html} />
    </div>
  );
}

function Toolbar({ media }: { media: EditorMedia[] }) {
  const messages = useMessages();
  const [editor] = useLexicalComposerContext();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkError, setLinkError] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const savedSelection = useRef<RangeSelection | null>(null);

  function rememberSelection() {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      savedSelection.current = $isRangeSelection(selection) ? selection.clone() : null;
    });
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!isSafeLink(url)) {
      setLinkError(messages.content.linkInvalid);
      return;
    }
    const selection = savedSelection.current;
    editor.update(() => {
      if (selection) $setSelection(selection.clone());
    });
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, url);
    setLinkOpen(false);
    setLinkError("");
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 p-2 dark:border-zinc-800">
      <ToolButton
        label={messages.content.bold}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
      />
      <ToolButton
        label={messages.content.italic}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
      />
      <ToolButton label={messages.content.heading} onClick={() => formatHeading(editor, "h2")} />
      <ToolButton label={messages.content.subheading} onClick={() => formatHeading(editor, "h3")} />
      <ToolButton
        label={messages.content.list}
        onClick={() => editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)}
      />
      <ToolButton
        label={messages.content.numbered}
        onClick={() => editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)}
      />
      <ToolButton
        label={messages.content.link}
        onClick={() => {
          rememberSelection();
          setLinkUrl(selectedLink(editor) || "https://");
          setLinkError("");
          setLinkOpen((open) => !open);
          setMediaOpen(false);
        }}
      />
      <ToolButton
        label={messages.content.image}
        onClick={() => {
          setLinkOpen(false);
          if (mediaOpen) {
            setMediaOpen(false);
            return;
          }
          rememberSelection();
          setMediaOpen(true);
        }}
      />
      {linkOpen ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="h-8 rounded border border-zinc-300 px-2 text-sm dark:border-zinc-700"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              applyLink();
            }}
            aria-label={messages.content.linkUrl}
          />
          <button
            type="button"
            className="text-sm underline"
            onMouseDown={(event) => event.preventDefault()}
            onClick={applyLink}
          >
            {messages.content.insert}
          </button>
          <button
            type="button"
            className="text-sm text-zinc-500"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              const selection = savedSelection.current;
              editor.update(() => {
                if (selection) $setSelection(selection.clone());
              });
              editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
              setLinkOpen(false);
            }}
          >
            {messages.content.remove}
          </button>
          {linkError ? <span className="text-xs text-red-600">{linkError}</span> : null}
        </div>
      ) : null}
      {mediaOpen ? (
        <MediaDialog
          media={media}
          onClose={() => setMediaOpen(false)}
          onInsert={(item, alt) => {
            const selection = savedSelection.current;
            editor.update(() => {
              if (selection) $setSelection(selection.clone());
              $insertNodes([$createImageNode(item.url, alt.trim() || item.title)]);
            });
            setMediaOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function ToolButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="rounded px-2 py-1 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function formatHeading(editor: LexicalEditor, tag: "h2" | "h3") {
  editor.update(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    const element = selection.anchor.getNode().getTopLevelElementOrThrow();
    if ($isHeadingNode(element) && element.getTag() === tag) {
      $setBlocksType(selection, () => $createParagraphNode());
      return;
    }
    $setBlocksType(selection, () => $createHeadingNode(tag));
  });
}

function selectedLink(editor: LexicalEditor) {
  let url = "";
  editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    const node = selection.anchor.getNode();
    const link = $findMatchingParent(node, $isLinkNode) ?? ($isLinkNode(node) ? node : null);
    url = link?.getURL() ?? "";
  });
  return url;
}

function EditorErrorView({
  children,
  onError,
}: {
  children: JSX.Element;
  onError: (error: Error) => void;
}) {
  const messages = useMessages();
  return (
    <EditorErrorBoundary message={messages.content.editorError} onError={onError}>
      {children}
    </EditorErrorBoundary>
  );
}

class EditorErrorBoundary extends Component<
  { children: JSX.Element; message: string; onError: (error: Error) => void },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    if (this.state.error) {
      return <p className="p-3 text-sm text-red-600">{this.props.message}</p>;
    }
    return this.props.children;
  }
}
