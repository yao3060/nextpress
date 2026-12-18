import { deleteTermAction, updateTermAction } from "../_actions/terms";
import { getAdminMessages } from "@/lib/i18n/admin";
import { fill } from "@/lib/i18n/messages";
import { listTerms, type Taxonomy, type TermItem } from "@/lib/terms";
import { ActionForm } from "./action-form";
import { DeleteForm } from "./delete-form";
import { Notice, PageHeader } from "./page-header";
import { TermFields } from "./term-fields";

export async function TermEditor({
  taxonomy,
  term,
  saved = false,
}: {
  taxonomy: Taxonomy;
  term: TermItem;
  saved?: boolean;
}) {
  const [{ terms, defaultTermId }, messages] = await Promise.all([
    listTerms(taxonomy),
    getAdminMessages(),
  ]);
  const noun = taxonomy === "category" ? messages.terms.category : messages.terms.tag;
  return (
    <div>
      <PageHeader title={fill(messages.common.editNamed, noun)} />
      {saved ? <Notice>{messages.common.saved}</Notice> : null}
      <ActionForm
        action={updateTermAction.bind(null, taxonomy, term.taxonomyId)}
        submitLabel={messages.common.save}
      >
        <TermFields taxonomy={taxonomy} messages={messages} terms={terms} current={term} />
      </ActionForm>
      {term.termId === defaultTermId ? null : (
        <DeleteForm action={deleteTermAction.bind(null, taxonomy, term.taxonomyId)} />
      )}
    </div>
  );
}
