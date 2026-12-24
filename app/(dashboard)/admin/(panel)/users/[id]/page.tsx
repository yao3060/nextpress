import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UserEditor } from "../../../_components/user-editor";
import { queryValue } from "@/lib/read-form";
import { requireCapability } from "@/lib/session";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { getUser } from "@/lib/users";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.editUser };
}

export default function EditUserPage(props: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Editor params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/users/[id]">) {
  const actor = await requireCapability("edit_users");
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) notFound();
  const user = await getUser(userId);
  if (!user) notFound();
  const saved = queryValue((await searchParams).saved) === "1";
  return <UserEditor user={user} saved={saved} currentId={actor.id} />;
}
