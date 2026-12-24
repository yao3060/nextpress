import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { countPublishedPostsByTerm, listPublishedPostsByTerm } from "@/lib/content";
import { getSiteSettings } from "@/lib/options";
import { findTermBySlug, listTermsByPostIds, type Taxonomy } from "@/lib/terms";
import { PostList } from "./post-list";
import { PostPagination, resolvePage } from "./post-pagination";

export async function termArchiveMetadata(
  taxonomy: Taxonomy,
  rawSlug: string,
  kindLabel: string,
): Promise<Metadata> {
  const term = await findTermBySlug(taxonomy, rawSlug);
  if (!term) return { title: "未找到" };
  return {
    title: term.name,
    description: term.description || `${kindLabel}：${term.name}`,
  };
}

export function TermArchivePage({
  taxonomy,
  params,
  searchParams,
  kindLabel,
}: {
  taxonomy: Taxonomy;
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  kindLabel: string;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">正在加载…</p>}>
      <TermArchive
        taxonomy={taxonomy}
        params={params}
        searchParams={searchParams}
        kindLabel={kindLabel}
      />
    </Suspense>
  );
}

async function TermArchive({
  taxonomy,
  params,
  searchParams,
  kindLabel,
}: {
  taxonomy: Taxonomy;
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  kindLabel: string;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const term = await findTermBySlug(taxonomy, slug);
  if (!term) notFound();
  const settings = await getSiteSettings();
  const perPage = Math.max(1, settings.postsPerPage);
  const total = await countPublishedPostsByTerm(term.taxonomyId);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = resolvePage(query.page, totalPages);
  const posts = await listPublishedPostsByTerm(term.taxonomyId, perPage, (page - 1) * perPage);
  const terms = await listTermsByPostIds(posts.map((post) => post.id));
  const base = taxonomy === "category" ? "/category" : "/tag";
  return (
    <div>
      <p className="text-sm text-zinc-500">{kindLabel}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{term.name}</h1>
      {term.description ? (
        <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-400">{term.description}</p>
      ) : null}
      <div className="mt-10">
        <PostList
          posts={posts}
          terms={terms}
          dateFormat={settings.dateFormat}
          emptyText={`「${term.name}」下还没有已发布的文章。`}
        />
      </div>
      <PostPagination
        page={page}
        totalPages={totalPages}
        hrefFor={(target) =>
          target === 1 ? `${base}/${term.slug}` : `${base}/${term.slug}?page=${target}`
        }
      />
    </div>
  );
}
