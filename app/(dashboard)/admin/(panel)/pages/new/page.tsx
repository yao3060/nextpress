import { Suspense } from "react";
import { ContentEditor } from "../../../_components/content-editor";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.newPage };
}

export default function NewPagePage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <ContentEditor type="page" />
    </Suspense>
  );
}
