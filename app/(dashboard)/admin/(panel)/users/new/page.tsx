import { Suspense } from "react";
import { UserEditor } from "../../../_components/user-editor";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { requireAdmin } from "@/lib/session";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.newUser };
}

export default function NewUserPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <NewUser />
    </Suspense>
  );
}

async function NewUser() {
  await requireAdmin();
  return <UserEditor />;
}
