import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContentEditor } from "../../../_components/content-editor";
import { getContent } from "@/lib/content";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.editPost };
}

export default function EditPostPage(props: PageProps<"/admin/posts/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();
  const item = await getContent(postId, "post");
  if (!item) notFound();
  const saved = queryValue((await searchParams).saved) === "1";
  return <ContentEditor type="post" item={item} saved={saved} />;
}
