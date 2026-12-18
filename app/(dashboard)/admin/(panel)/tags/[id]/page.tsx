import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TermEditor } from "../../../_components/term-editor";
import { getAdminMessages } from "@/lib/i18n/admin";
import { fill, zhCN } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { getTerm } from "@/lib/terms";

export async function generateMetadata() {
  const messages = await getAdminMessages();
  return { title: fill(messages.common.editNamed, messages.terms.tag) };
}

export default function EditTagPage(props: PageProps<"/admin/tags/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/tags/[id]">) {
  const { id } = await params;
  const taxonomyId = Number(id);
  if (!Number.isInteger(taxonomyId)) notFound();
  const term = await getTerm("post_tag", taxonomyId);
  if (!term) notFound();
  const saved = queryValue((await searchParams).saved) === "1";
  return <TermEditor taxonomy="post_tag" term={term} saved={saved} />;
}
