import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TermEditor } from "../../../_components/term-editor";
import { getAdminMessages } from "@/lib/i18n/admin";
import { fill, zhCN } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { getTerm } from "@/lib/terms";

export async function generateMetadata() {
  const messages = await getAdminMessages();
  return { title: fill(messages.common.editNamed, messages.terms.category) };
}

export default function EditCategoryPage(props: PageProps<"/admin/categories/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  const taxonomyId = Number(id);
  if (!Number.isInteger(taxonomyId)) notFound();
  const term = await getTerm("category", taxonomyId);
  if (!term) notFound();
  const saved = queryValue((await searchParams).saved) === "1";
  return <TermEditor taxonomy="category" term={term} saved={saved} />;
}
