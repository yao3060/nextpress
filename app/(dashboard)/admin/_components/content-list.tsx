import Link from "next/link";
import Form from "next/form";
import { deleteContentAction, restoreContentAction, trashContentAction } from "../_actions/content";
import {
  CONTENT_FILTERS,
  countContentViews,
  listContent,
  listPagePaths,
  parseContentFilter,
  type ContentFilter,
  type ContentType,
} from "@/lib/content";
import { listTerms, listTermsByPostIds } from "@/lib/terms";
import { getAdminMessages } from "@/lib/i18n/admin";
import { getSiteSettings } from "@/lib/options";
import { getSession } from "@/lib/session";
import { contentPath as publicContentPath } from "@/lib/slug";
import { formatStoredDate } from "@/lib/wp-date";
import { errorText, fill, type Messages } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { DeleteForm } from "./delete-form";
import { contentPath } from "./labels";
import { Notice, PageHeader } from "./page-header";
import {
  filterBar,
  filterSelect,
  filterTab,
  filterTabActive,
  filterTabs,
  linkClass,
  listCell,
  listHeadCell,
  listRow,
  listTable,
  muted,
  searchForm,
  searchInput,
  secondaryButton,
  titleAction,
} from "./styles";

export async function ContentList({
  type,
  searchParams,
}: {
  type: ContentType;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const filter = parseContentFilter(queryValue(query.status));
  const search = queryValue(query.s)?.trim() ?? "";
  const [session, messages, settings, categoryData] = await Promise.all([
    getSession(),
    getAdminMessages(),
    getSiteSettings(),
    type === "post" ? listTerms("category") : Promise.resolve(null),
  ]);
  const categories = categoryData?.terms ?? [];
  const requestedCategory = Number(queryValue(query.category));
  const category = categories.find((term) => term.taxonomyId === requestedCategory) ?? null;
  const categoryId = category?.taxonomyId;
  const authorId = session?.id ?? 0;
  const [items, counts, pagePaths] = await Promise.all([
    listContent(type, { filter, search, authorId, categoryId }),
    countContentViews(type, authorId, categoryId),
    type === "page" ? listPagePaths() : Promise.resolve(new Map<number, string>()),
  ]);
  const terms = type === "post" ? await listTermsByPostIds(items.map((item) => item.id)) : null;
  const noun = type === "post" ? messages.content.post : messages.content.page;
  const href = contentPath(type);
  const error = queryValue(query.error);
  const notice = noticeText(queryValue(query.notice), messages);
  const currentQuery = new URLSearchParams();
  currentQuery.set("status", filter);
  if (search) currentQuery.set("s", search);
  if (categoryId) currentQuery.set("category", String(categoryId));
  const listQuery = currentQuery.toString();
  const tabHref = (view: ContentFilter) => {
    const params = new URLSearchParams();
    params.set("status", view);
    if (search) params.set("s", search);
    if (categoryId) params.set("category", String(categoryId));
    return `${href}?${params}`;
  };
  const rowActionClass = `${linkClass} text-[13px]`;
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
      {notice ? <Notice>{fill(notice, noun)}</Notice> : null}
      <div className={filterBar}>
        <nav className={filterTabs} aria-label={messages.common.status}>
          {CONTENT_FILTERS.map((view) => (
            <Link
              key={view}
              href={tabHref(view)}
              className={view === filter ? filterTabActive : filterTab}
              aria-current={view === filter ? "page" : undefined}
            >
              {filterLabel(view, messages)} <span className="text-[#646970]">({counts[view]})</span>
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          {type === "post" ? (
            <Form action={href} className={searchForm}>
              <input type="hidden" name="status" value={filter} />
              {search ? <input type="hidden" name="s" value={search} /> : null}
              <select
                name="category"
                className={filterSelect}
                defaultValue={categoryId ? String(categoryId) : ""}
                aria-label={messages.filters.category}
              >
                <option value="">{messages.filters.allCategories}</option>
                {categories.map((term) => (
                  <option key={term.taxonomyId} value={term.taxonomyId}>
                    {term.name}
                  </option>
                ))}
              </select>
              <button type="submit" className={secondaryButton}>
                {messages.filters.filterButton}
              </button>
            </Form>
          ) : null}
          <Form action={href} className={searchForm}>
            <input type="hidden" name="status" value={filter} />
            {categoryId ? <input type="hidden" name="category" value={categoryId} /> : null}
            <input
              className={searchInput}
              type="search"
              name="s"
              defaultValue={search}
              placeholder={fill(messages.filters.searchPlaceholder, noun)}
              aria-label={fill(messages.filters.searchPlaceholder, noun)}
            />
            <button type="submit" className={secondaryButton}>
              {fill(messages.filters.searchButton, noun)}
            </button>
          </Form>
        </div>
      </div>
      {items.length === 0 ? (
        <p className={muted}>{fill(messages.common.noResultsNamed, noun)}</p>
      ) : (
        <table className={listTable}>
          <thead>
            <tr>
              <th className={`${listHeadCell} w-16`}>{messages.common.id}</th>
              <th className={listHeadCell}>{messages.common.title}</th>
              <th className={listHeadCell}>{messages.users.author}</th>
              {terms ? <th className={listHeadCell}>{messages.nav.categories}</th> : null}
              {terms ? <th className={listHeadCell}>{messages.nav.tags}</th> : null}
              <th className={`${listHeadCell} min-w-[100px]`}>{messages.common.status}</th>
              <th className={`${listHeadCell} min-w-[150px]`}>{messages.common.date}</th>
              <th className={listHeadCell} />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className={listRow}>
                <td className={`${listCell} text-[#646970]`}>{item.id}</td>
                <td className={listCell}>
                  <Link href={`${href}/${item.id}`} className={`font-semibold ${linkClass}`}>
                    {item.title || messages.common.untitled}
                  </Link>
                </td>
                <td className={listCell}>{item.author || "—"}</td>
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
                <td className={`${listCell} min-w-[100px]`}>
                  {statusLabel(item.status, messages)}
                </td>
                <td className={`${listCell} min-w-[150px] whitespace-nowrap`}>
                  {formatStoredDate(item.date, settings.dateFormat, session?.locale)}{" "}
                  {formatStoredDate(item.date, settings.timeFormat, session?.locale)}
                </td>
                <td className={`${listCell} text-right whitespace-nowrap`}>
                  {item.status === "publish" ? (
                    <Link
                      href={pagePaths.get(item.id) ?? publicContentPath(item.slug)}
                      className={rowActionClass}
                    >
                      {messages.common.view}
                    </Link>
                  ) : null}
                  {filter === "trash" ? (
                    <>
                      <form
                        action={restoreContentAction.bind(null, type, item.id, listQuery)}
                        className="inline"
                      >
                        <button type="submit" className={rowActionClass}>
                          {messages.content.restore}
                        </button>
                      </form>
                      <DeleteForm
                        action={deleteContentAction.bind(null, type, item.id, listQuery)}
                        label={messages.content.deletePermanently}
                        confirmLabel={messages.common.confirmPermanentDelete}
                        compact
                      />
                    </>
                  ) : (
                    <DeleteForm
                      action={trashContentAction.bind(null, type, item.id, listQuery)}
                      label={messages.content.trashAction}
                      confirmLabel={messages.common.confirmTrash}
                      compact
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function filterLabel(filter: ContentFilter, messages: Messages) {
  switch (filter) {
    case "all":
      return messages.filters.all;
    case "mine":
      return messages.filters.mine;
    case "publish":
      return messages.filters.published;
    case "draft":
      return messages.filters.draft;
    case "trash":
      return messages.filters.trash;
  }
}

function statusLabel(status: string, messages: Messages) {
  switch (status) {
    case "publish":
      return messages.content.publish;
    case "draft":
      return messages.content.draft;
    case "trash":
      return messages.content.trash;
    case "pending":
      return messages.content.pending;
    case "private":
      return messages.content.private;
    case "future":
      return messages.content.future;
    default:
      return status;
  }
}

function noticeText(notice: string | undefined, messages: Messages) {
  switch (notice) {
    case "trashed":
      return messages.content.trashed;
    case "restored":
      return messages.content.restored;
    case "deleted":
      return messages.content.deleted;
    default:
      return null;
  }
}
