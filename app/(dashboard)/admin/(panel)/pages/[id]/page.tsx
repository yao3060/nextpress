import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContentEditor } from "../../../_components/content-editor";
import { getContent } from "@/lib/content";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.editPage };
}

export default function EditPagePage(props: PageProps<"/admin/pages/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/pages/[id]">) {
  const { id } = await params;
  const pageId = Number(id);
  if (!Number.isInteger(pageId)) notFound();
  const item = await getContent(pageId, "page");
  if (!item) notFound();
  const saved = queryValue((await searchParams).saved) === "1";
  return <ContentEditor type="page" item={item} saved={saved} />;
}
