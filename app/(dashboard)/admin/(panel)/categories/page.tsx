import { Suspense } from "react";
import { TermManager } from "../../_components/term-manager";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.categories };
}

export default function CategoriesPage(props: PageProps<"/admin/categories">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <TermManager taxonomy="category" searchParams={props.searchParams} />
    </Suspense>
  );
}
