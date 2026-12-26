import { Render, type Data } from "@puckeditor/core";
import Link from "next/link";
import { getPageBlocks, type ContentEntry } from "@/lib/content";
import { getSiteSettings } from "@/lib/options";
import { puckConfig } from "@/lib/puck-config";
import { termPath } from "@/lib/slug";
import { listTermsByPostIds } from "@/lib/terms";
import { formatStoredDate } from "@/lib/wp-date";
import { ArticleBody } from "./article-body";

export async function EntryView({ entry }: { entry: ContentEntry }) {
  const settings = await getSiteSettings();
  const terms = entry.type === "post" ? (await listTermsByPostIds([entry.id])).get(entry.id) : null;
  const blocks = entry.type === "page" ? await getPageBlocks(entry.id) : null;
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
      {blocks ? (
        <Render config={puckConfig} data={blocks as unknown as Data} />
      ) : (
        <ArticleBody content={entry.content} />
      )}
    </article>
  );
}
