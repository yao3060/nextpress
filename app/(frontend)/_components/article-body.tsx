import { renderContentHtml } from "@/lib/sanitize";

export function ArticleBody({ content }: { content: string }) {
  const html = renderContentHtml(content);
  if (!html) return null;
  return (
    <div
      className="mt-8 flow-root leading-7 [&_a]:underline [&_.aligncenter]:mx-auto [&_.aligncenter]:block [&_.alignleft]:float-left [&_.alignleft]:mr-4 [&_.alignright]:float-right [&_.alignright]:ml-4 [&_blockquote]:border-l-2 [&_blockquote]:border-zinc-300 [&_blockquote]:pl-4 [&_del]:line-through [&_h1]:mt-6 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_h4]:mt-4 [&_h4]:text-lg [&_h4]:font-semibold [&_iframe]:my-4 [&_iframe]:max-w-full [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_pre]:my-3 [&_pre]:overflow-auto [&_pre]:bg-zinc-100 [&_pre]:p-3 [&_table]:my-3 [&_table]:w-full [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6"
      // HTML is allowlisted in renderContentHtml before it reaches the page.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
