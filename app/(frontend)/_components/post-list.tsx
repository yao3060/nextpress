import Link from "next/link";
import type { ContentEntry } from "@/lib/content";
import type { PostTermNames } from "@/lib/terms";
import { contentPath, termPath } from "@/lib/slug";
import { formatStoredDate } from "@/lib/wp-date";
import { summarize } from "@/lib/text";

export function PostList({
  posts,
  terms,
  dateFormat,
  emptyText = "还没有已发布的文章。",
}: {
  posts: ContentEntry[];
  terms: Map<number, PostTermNames>;
  dateFormat: string;
  emptyText?: string;
}) {
  if (posts.length === 0) {
    return <p className="text-zinc-500">{emptyText}</p>;
  }
  return (
    <div className="grid gap-8">
      {posts.map((post) => {
        const summary = summarize(post.excerpt, post.content);
        const postTerms = terms.get(post.id);
        return (
          <article key={post.id} className="border-b border-zinc-200 pb-8 dark:border-zinc-800">
            <h2 className="text-2xl font-semibold tracking-tight">
              <Link href={contentPath(post.slug)} className="hover:underline">
                {post.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              {formatStoredDate(post.date, dateFormat)}
              {post.author ? ` · ${post.author}` : ""}
              {postTerms?.categories.length ? (
                <>
                  {" · "}
                  {postTerms.categories.map((category, index) => (
                    <span key={category.slug}>
                      {index > 0 ? "、" : null}
                      <Link href={termPath("category", category.slug)} className="hover:underline">
                        {category.name}
                      </Link>
                    </span>
                  ))}
                </>
              ) : null}
            </p>
            {summary ? (
              <p className="mt-3 leading-7 text-zinc-700 dark:text-zinc-300">{summary}</p>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
