import { Suspense } from "react";
import Link from "next/link";
import { DeleteForm } from "../../_components/delete-form";
import { Notice, PageHeader } from "../../_components/page-header";
import {
  linkClass,
  listCell,
  listHeadCell,
  listRow,
  listTable,
  titleAction,
} from "../../_components/styles";
import { deleteUserAction } from "../../_actions/users";
import { getAdminMessages } from "@/lib/i18n/admin";
import { errorText, roleLabel, zhCN } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { getRoles } from "@/lib/roles";
import { requireCapability } from "@/lib/session";
import { listUsers } from "@/lib/users";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.users };
}

export default function UsersPage(props: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Users searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Users({
  searchParams,
}: {
  searchParams: PageProps<"/admin/users">["searchParams"];
}) {
  const actor = await requireCapability("list_users");
  const [users, messages, roles] = await Promise.all([listUsers(), getAdminMessages(), getRoles()]);
  const error = queryValue((await searchParams).error);
  return (
    <div>
      <PageHeader
        title={messages.nav.users}
        action={
          <Link href="/admin/users/new" className={titleAction}>
            {messages.meta.pages.newUser}
          </Link>
        }
      />
      {error ? <Notice tone="error">{errorText(messages, error)}</Notice> : null}
      <table className={listTable}>
        <thead>
          <tr>
            <th className={`${listHeadCell} w-16`}>{messages.common.id}</th>
            <th className={listHeadCell}>{messages.users.login}</th>
            <th className={listHeadCell}>{messages.users.displayName}</th>
            <th className={listHeadCell}>{messages.users.email}</th>
            <th className={listHeadCell}>{messages.users.role}</th>
            <th className={listHeadCell} />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className={listRow}>
              <td className={`${listCell} text-[#646970]`}>{user.id}</td>
              <td className={listCell}>
                <Link href={`/admin/users/${user.id}`} className={`font-semibold ${linkClass}`}>
                  {user.login}
                </Link>
              </td>
              <td className={listCell}>{user.displayName}</td>
              <td className={listCell}>{user.email}</td>
              <td className={listCell}>
                {user.roles.length
                  ? user.roles
                      .map((slug) => roleLabel(messages, slug, roles[slug]?.name))
                      .join("、")
                  : messages.users.unset}
              </td>
              <td className={`${listCell} text-right`}>
                {user.id === actor.id ? null : (
                  <DeleteForm action={deleteUserAction.bind(null, user.id)} compact />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
