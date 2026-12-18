import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findPublished } from "@/lib/content";
import { getSiteSettings } from "@/lib/options";
import { formatStoredDate } from "@/lib/wp-date";
import { listTermsByPostIds } from "@/lib/terms";
import { termPath } from "@/lib/slug";
import { summarize } from "@/lib/text";
import { ArticleBody } from "../_components/article-body";

export async function generateMetadata(props: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const entry = await findPublished(slug);
  if (!entry) return { title: "未找到" };
  return {
    title: entry.title,
    description: summarize(entry.excerpt, entry.content) || entry.title,
  };
}

export default function EntryPage(props: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">正在加载…</p>}>
      <Entry params={props.params} />
    </Suspense>
  );
}

async function Entry({ params }: { params: PageProps<"/[slug]">["params"] }) {
  const { slug } = await params;
  const [entry, settings] = await Promise.all([findPublished(slug), getSiteSettings()]);
  if (!entry) notFound();
  const terms = entry.type === "post" ? (await listTermsByPostIds([entry.id])).get(entry.id) : null;
  return (
    <article>
      <h1 className="text-3xl font-semibold tracking-tight">{entry.title}</h1>
      {entry.type === "post" ? (
        <p className="mt-2 text-sm text-zinc-500">
          {formatStoredDate(entry.date, settings.dateFormat)}
          {entry.author ? ` · ${entry.author}` : ""}
          {terms?.categories.length ? (
            <>
              {" · "}
              {terms.categories.map((category, index) => (
                <span key={category.slug}>
                  {index > 0 ? "、" : null}
                  <Link href={termPath("category", category.slug)} className="hover:underline">
                    {category.name}
                  </Link>
                </span>
              ))}
            </>
          ) : null}
          {terms?.tags.length ? (
            <>
              {" · "}
              {terms.tags.map((tag, index) => (
                <span key={tag.slug}>
                  {index > 0 ? "、" : null}
                  <Link href={termPath("post_tag", tag.slug)} className="hover:underline">
                    {tag.name}
                  </Link>
                </span>
              ))}
            </>
          ) : null}
        </p>
      ) : null}
      <ArticleBody content={entry.content} />
    </article>
  );
}
