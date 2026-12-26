import { Suspense } from "react";
import { getAdminMessages } from "@/lib/i18n/admin";
import { roleLabel, zhCN } from "@/lib/i18n/messages";
import { getRoles } from "@/lib/roles";
import { requireCapability } from "@/lib/session";
import { listUsers } from "@/lib/users";
import { MetaBox, PageHeader } from "../../_components/page-header";
import {
  listCell,
  listHeadCell,
  listRow,
  listTable,
  muted,
  titleAction,
} from "../../_components/styles";

const DOCS_URL = "https://wordpress.org/documentation/article/roles-and-capabilities/";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.roles };
}

export default function RolesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Roles />
    </Suspense>
  );
}

async function Roles() {
  await requireCapability("list_users");
  const [roleMap, users, messages] = await Promise.all([
    getRoles(),
    listUsers(),
    getAdminMessages(),
  ]);
  const roles = Object.entries(roleMap).sort(
    ([slugA], [slugB]) =>
      highestLevel(roleMap[slugB].capabilities) - highestLevel(roleMap[slugA].capabilities),
  );
  const capabilities = Array.from(
    new Set(
      roles.flatMap(([, definition]) =>
        Object.entries(definition.capabilities)
          .filter(([capability, granted]) => granted && !capability.startsWith("level_"))
          .map(([capability]) => capability),
      ),
    ),
  ).sort();

  return (
    <div>
      <PageHeader
        title={messages.nav.roles}
        action={
          <a href={DOCS_URL} target="_blank" rel="noopener noreferrer" className={titleAction}>
            {messages.roles.documentation}
          </a>
        }
      />
      {roles.length === 0 ? (
        <p className={muted}>{messages.common.notFound}</p>
      ) : (
        <div className="grid gap-4">
          <MetaBox title={messages.roles.roles}>
            <table className={listTable}>
              <thead>
                <tr>
                  <th className={listHeadCell}>{messages.roles.role}</th>
                  <th className={listHeadCell}>{messages.roles.roleSlug}</th>
                  <th className={listHeadCell}>{messages.roles.level}</th>
                  <th className={listHeadCell}>{messages.roles.userCount}</th>
                  <th className={listHeadCell}>{messages.roles.capabilities}</th>
                </tr>
              </thead>
              <tbody>
                {roles.map(([slug, definition]) => {
                  const granted = Object.entries(definition.capabilities).filter(
                    ([capability, value]) => value && !capability.startsWith("level_"),
                  );
                  return (
                    <tr key={slug} className={listRow}>
                      <td className={`${listCell} font-semibold text-wp-heading`}>
                        {roleLabel(messages, slug, definition.name)}
                      </td>
                      <td className={listCell}>{slug}</td>
                      <td className={listCell}>{highestLevel(definition.capabilities)}</td>
                      <td className={listCell}>
                        {users.filter((user) => user.roles.includes(slug)).length}
                      </td>
                      <td className={listCell}>{granted.length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </MetaBox>
          <MetaBox title={messages.roles.capability}>
            <div className="overflow-x-auto">
              <table className={listTable}>
                <thead>
                  <tr>
                    <th className={listHeadCell}>{messages.roles.capability}</th>
                    {roles.map(([slug, definition]) => (
                      <th key={slug} className={`${listHeadCell} text-center`}>
                        {roleLabel(messages, slug, definition.name)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {capabilities.map((capability) => (
                    <tr key={capability} className={listRow}>
                      <td className={listCell}>{capability}</td>
                      {roles.map(([slug, definition]) => {
                        const allowed = Boolean(definition.capabilities[capability]);
                        return (
                          <td
                            key={slug}
                            className={`${listCell} text-left ${
                              allowed ? "font-semibold text-[#00a32a]" : muted
                            }`}
                            aria-label={`${capability}: ${
                              allowed ? messages.roles.granted : messages.roles.notGranted
                            }`}
                          >
                            {allowed ? "✓" : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={muted}>{messages.roles.levelNote}</p>
          </MetaBox>
        </div>
      )}
    </div>
  );
}

function highestLevel(capabilities: Record<string, boolean>) {
  const levels = Object.entries(capabilities)
    .filter(([capability, granted]) => granted && capability.startsWith("level_"))
    .map(([capability]) => Number(capability.slice("level_".length)))
    .filter((value) => Number.isInteger(value));
  return levels.length > 0 ? Math.max(...levels) : 0;
}
