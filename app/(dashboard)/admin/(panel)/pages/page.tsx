import { Suspense } from "react";
import { ContentList } from "../../_components/content-list";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.pages };
}

export default function PagesPage(props: PageProps<"/admin/pages">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <ContentList type="page" searchParams={props.searchParams} />
    </Suspense>
  );
}
