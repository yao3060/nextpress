import { renderContentHtml } from "@/lib/sanitize";

export function ArticleBody({ content }: { content: string }) {
  const html = renderContentHtml(content);
  if (!html) return null;
  return (
    <div
      className="prose prose-zinc mt-8 max-w-none flow-root dark:prose-invert [&_.aligncenter]:mx-auto [&_.aligncenter]:block [&_.alignleft]:float-left [&_.alignleft]:mr-4 [&_.alignright]:float-right [&_.alignright]:ml-4 [&_del]:line-through [&_iframe]:my-4 [&_iframe]:max-w-full [&_img]:my-4 [&_table]:w-full"
      // HTML is allowlisted in renderContentHtml before it reaches the page.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
