import type { Config } from "@puckeditor/core";

export type PageBlocks = {
  root: { props?: Record<string, unknown> };
  content: Array<{ id?: string; type: string; props: Record<string, unknown> }>;
};

export const EMPTY_PAGE_BLOCKS: PageBlocks = {
  root: { props: {} },
  content: [],
};

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export const puckConfig = {
  components: {
    Heading: {
      label: "标题",
      fields: {
        text: { type: "text", label: "标题文字" },
        level: {
          type: "select",
          label: "级别",
          options: [
            { label: "H1", value: "h1" },
            { label: "H2", value: "h2" },
            { label: "H3", value: "h3" },
            { label: "H4", value: "h4" },
          ],
        },
      },
      defaultProps: {
        text: "标题",
        level: "h2",
      },
      render: (props: Record<string, unknown>) => {
        const content = text(props.text);
        const level = text(props.level);
        const Tag = level === "h1" || level === "h3" || level === "h4" ? level : "h2";
        return <Tag>{content}</Tag>;
      },
    },
    Paragraph: {
      label: "段落",
      fields: {
        text: { type: "textarea", label: "内容" },
        align: {
          type: "select",
          label: "对齐",
          options: [
            { label: "左对齐", value: "left" },
            { label: "居中", value: "center" },
            { label: "右对齐", value: "right" },
          ],
        },
      },
      defaultProps: {
        text: "在此输入段落内容。",
        align: "left",
      },
      render: (props: Record<string, unknown>) => {
        const align = text(props.align);
        return (
          <p
            style={{
              textAlign: align === "center" || align === "right" ? align : "left",
              whiteSpace: "pre-line",
            }}
          >
            {text(props.text)}
          </p>
        );
      },
    },
    Image: {
      label: "图片",
      fields: {
        url: { type: "text", label: "图片地址" },
        alt: { type: "text", label: "替代文本" },
        caption: { type: "text", label: "说明" },
      },
      defaultProps: {
        url: "",
        alt: "",
        caption: "",
      },
      render: (props: Record<string, unknown>) => {
        const src = text(props.url);
        const captionText = text(props.caption);
        return (
          <figure>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={text(props.alt)} style={{ maxWidth: "100%", height: "auto" }} />
            ) : null}
            {captionText ? <figcaption>{captionText}</figcaption> : null}
          </figure>
        );
      },
    },
    Quote: {
      label: "引用",
      fields: {
        text: { type: "textarea", label: "引用内容" },
        cite: { type: "text", label: "出处" },
      },
      defaultProps: {
        text: "在此输入引用内容。",
        cite: "",
      },
      render: (props: Record<string, unknown>) => {
        const citeText = text(props.cite);
        return (
          <blockquote>
            <p style={{ whiteSpace: "pre-line" }}>{text(props.text)}</p>
            {citeText ? <cite>{citeText}</cite> : null}
          </blockquote>
        );
      },
    },
    Divider: {
      label: "分隔线",
      render: () => <hr />,
    },
  },
} satisfies Config;

export function parsePageBlocks(raw: string): PageBlocks | null {
  if (!raw.trim()) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const candidate = parsed as Partial<PageBlocks>;
  if (!candidate.root || typeof candidate.root !== "object") return null;
  if (!Array.isArray(candidate.content)) return null;
  const content = candidate.content.filter((item): item is PageBlocks["content"][number] =>
    Boolean(
      item &&
        typeof item === "object" &&
        typeof item.type === "string" &&
        item.type in puckConfig.components &&
        item.props &&
        typeof item.props === "object",
    ),
  );
  return content.length > 0 ? { root: candidate.root, content } : null;
}
