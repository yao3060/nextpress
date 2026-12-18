import { Suspense } from "react";
import { listPublishedPosts } from "@/lib/content";
import { listTermsByPostIds } from "@/lib/terms";
import { getSiteSettings } from "@/lib/options";
import { PostList } from "./_components/post-list";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">正在加载…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const settings = await getSiteSettings();
  const posts = await listPublishedPosts(settings.postsPerPage);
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
    </div>
  );
}
