import { Suspense } from "react";
import { countPublishedPosts, listPublishedPosts } from "@/lib/content";
import { listTermsByPostIds } from "@/lib/terms";
import { getSiteSettings } from "@/lib/options";
import { PostList } from "./_components/post-list";
import { PostPagination, resolvePage } from "./_components/post-pagination";

export default function HomePage(props: PageProps<"/">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">正在加载…</p>}>
      <HomeContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const settings = await getSiteSettings();
  const query = await searchParams;
  const perPage = Math.max(1, settings.postsPerPage);
  const total = await countPublishedPosts();
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = resolvePage(query.page, totalPages);
  const posts = await listPublishedPosts(perPage, (page - 1) * perPage);
  const terms = await listTermsByPostIds(posts.map((post) => post.id));
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{settings.blogname}</h1>
      {settings.blogdescription ? (
        <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-400">{settings.blogdescription}</p>
      ) : null}
      <div className="mt-10">
        <PostList posts={posts} terms={terms} dateFormat={settings.dateFormat} />
      </div>
      <PostPagination
        page={page}
        totalPages={totalPages}
        hrefFor={(target) => (target === 1 ? "/" : `/?page=${target}`)}
      />
    </div>
  );
}
