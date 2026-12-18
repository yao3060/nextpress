import Link from "next/link";
import { deleteContentAction } from "../_actions/content";
import { listContent, type ContentType } from "@/lib/content";
import { listTermsByPostIds } from "@/lib/terms";
import { getAdminMessages } from "@/lib/i18n/admin";
import { getSiteSettings } from "@/lib/options";
import { getSession } from "@/lib/session";
import { contentPath as publicContentPath } from "@/lib/slug";
import { formatStoredDate } from "@/lib/wp-date";
import { errorText, fill } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { DeleteForm } from "./delete-form";
import { contentPath } from "./labels";
import { Notice, PageHeader } from "./page-header";
import { linkClass, listCell, listHeadCell, listRow, listTable, titleAction } from "./styles";

export async function ContentList({
  type,
  searchParams,
}: {
  type: ContentType;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const [items, messages, settings, session] = await Promise.all([
    listContent(type),
    getAdminMessages(),
    getSiteSettings(),
    getSession(),
  ]);
  const terms = type === "post" ? await listTermsByPostIds(items.map((item) => item.id)) : null;
  const noun = type === "post" ? messages.content.post : messages.content.page;
  const href = contentPath(type);
  const error = queryValue(query.error);
  return (
    <div>
      <PageHeader
        title={type === "post" ? messages.nav.posts : messages.nav.pages}
        action={
          <Link href={`${href}/new`} className={titleAction}>
            {fill(messages.common.createNamed, noun)}
          </Link>
        }
      />
      {error ? <Notice tone="error">{errorText(messages, error)}</Notice> : null}
      {items.length === 0 ? (
        <p className="text-[#646970]">{fill(messages.common.emptyNamed, noun)}</p>
      ) : (
        <table className={listTable}>
          <thead>
            <tr>
              <th className={listHeadCell}>{messages.common.title}</th>
              {terms ? <th className={listHeadCell}>{messages.nav.categories}</th> : null}
              {terms ? <th className={listHeadCell}>{messages.nav.tags}</th> : null}
              <th className={listHeadCell}>{messages.common.status}</th>
              <th className={listHeadCell}>{messages.common.date}</th>
              <th className={listHeadCell} />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className={listRow}>
                <td className={listCell}>
                  <Link href={`${href}/${item.id}`} className={`font-semibold ${linkClass}`}>
                    {item.title || messages.common.untitled}
                  </Link>
                </td>
                {terms ? (
                  <td className={listCell}>
                    {terms
                      .get(item.id)
                      ?.categories.map((term) => term.name)
                      .join("、")}
                  </td>
                ) : null}
                {terms ? (
                  <td className={listCell}>
                    {terms
                      .get(item.id)
                      ?.tags.map((term) => term.name)
                      .join("、")}
                  </td>
                ) : null}
                <td className={listCell}>
                  {item.status === "publish" ? messages.content.publish : messages.content.draft}
                </td>
                <td className={listCell}>
                  {formatStoredDate(item.date, settings.dateFormat, session?.locale)}
                </td>
                <td className={`${listCell} text-right`}>
                  {item.status === "publish" ? (
                    <Link href={publicContentPath(item.slug)} className={linkClass}>
                      {messages.common.view}
                    </Link>
                  ) : null}
                  <DeleteForm action={deleteContentAction.bind(null, type, item.id)} compact />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
