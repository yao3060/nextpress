import Link from "next/link";
import { createTermAction, deleteTermAction } from "../_actions/terms";
import { getAdminMessages } from "@/lib/i18n/admin";
import { errorText, fill } from "@/lib/i18n/messages";
import { queryValue } from "@/lib/read-form";
import { flattenTerms, listTerms, type Taxonomy } from "@/lib/terms";
import { ActionForm } from "./action-form";
import { DeleteForm } from "./delete-form";
import { Notice, PageHeader } from "./page-header";
import { linkClass, listCell, listHeadCell, listRow, listTable, muted } from "./styles";
import { TermFields } from "./term-fields";

export async function TermManager({
  taxonomy,
  searchParams,
}: {
  taxonomy: Taxonomy;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const [{ terms, defaultTermId }, messages] = await Promise.all([
    listTerms(taxonomy),
    getAdminMessages(),
  ]);
  const error = queryValue(query.error);
  const noun = taxonomy === "category" ? messages.terms.category : messages.terms.tag;
  const title = taxonomy === "category" ? messages.nav.categories : messages.nav.tags;
  const addTitle = taxonomy === "category" ? messages.terms.addCategory : messages.terms.addTag;
  const href = taxonomy === "category" ? "/admin/categories" : "/admin/tags";
  const flat = flattenTerms(terms);
  return (
    <div>
      <PageHeader title={title} />
      {error ? <Notice tone="error">{errorText(messages, error)}</Notice> : null}
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-wp-heading">{addTitle}</h2>
          <ActionForm action={createTermAction.bind(null, taxonomy)} submitLabel={addTitle}>
            <TermFields taxonomy={taxonomy} messages={messages} terms={terms} />
          </ActionForm>
        </section>
        {terms.length === 0 ? (
          <p className={muted}>{fill(messages.common.emptyNamed, noun)}</p>
        ) : (
          <table className={listTable}>
            <thead>
              <tr>
                <th className={listHeadCell}>{messages.terms.name}</th>
                <th className={listHeadCell}>{messages.terms.description}</th>
                <th className={`${listHeadCell} max-w-[200px]`}>{messages.terms.slug}</th>
                <th className={`${listHeadCell} text-right`}>{messages.terms.count}</th>
              </tr>
            </thead>
            <tbody>
              {flat.map(({ term, depth }) => (
                <tr key={term.taxonomyId} className={listRow}>
                  <td className={listCell} style={{ paddingLeft: 10 + depth * 16 }}>
                    <Link
                      href={`${href}/${term.taxonomyId}`}
                      className={`font-semibold ${linkClass}`}
                    >
                      {term.name}
                    </Link>
                    {term.termId === defaultTermId ? (
                      <span className="ml-2 text-xs text-[#646970]">
                        {messages.terms.defaultCategory}
                      </span>
                    ) : null}
                    <div className="mt-1 flex gap-3">
                      <Link href={`${href}/${term.taxonomyId}`} className={linkClass}>
                        {messages.terms.edit}
                      </Link>
                      {term.termId === defaultTermId ? null : (
                        <DeleteForm
                          action={deleteTermAction.bind(null, taxonomy, term.taxonomyId)}
                          compact
                        />
                      )}
                    </div>
                  </td>
                  <td className={`${listCell} max-w-xs text-[#646970]`}>
                    {term.description ? (
                      <span className="line-clamp-2 whitespace-pre-line">{term.description}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={`${listCell} max-w-[200px] break-all`}>{term.slug}</td>
                  <td className={`${listCell} text-right`}>{term.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
