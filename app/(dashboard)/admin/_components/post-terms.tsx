import { getAdminMessages } from "@/lib/i18n/admin";
import { flattenTerms, getPostTerms, listTerms } from "@/lib/terms";
import { TextField } from "./fields";
import { MetaBox } from "./page-header";
import { muted } from "./styles";

const indent = ["pl-0", "pl-4", "pl-8", "pl-12"] as const;

export async function PostTermsFields({ postId }: { postId?: number }) {
  const [{ terms, defaultTermId }, messages, assigned] = await Promise.all([
    listTerms("category"),
    getAdminMessages(),
    postId ? getPostTerms(postId) : Promise.resolve(null),
  ]);
  const checked = new Set(
    assigned?.categoryIds ??
      terms.filter((term) => term.termId === defaultTermId).map((term) => term.taxonomyId),
  );
  const flat = flattenTerms(terms);
  return (
    <>
      <MetaBox title={messages.nav.categories}>
        <div className="max-h-48 overflow-auto">
          {flat.map(({ term, depth }) => (
            <label
              key={term.taxonomyId}
              className={`${indent[Math.min(depth, indent.length - 1)]} flex items-center gap-2 py-1 text-sm`}
            >
              <input
                type="checkbox"
                name="category"
                value={term.taxonomyId}
                defaultChecked={checked.has(term.taxonomyId)}
              />
              <span>{term.name}</span>
              {term.termId === defaultTermId ? (
                <span className="text-xs text-[#646970]">{messages.terms.defaultCategory}</span>
              ) : null}
            </label>
          ))}
        </div>
        <p className={muted}>{messages.terms.categoryHint}</p>
      </MetaBox>
      <MetaBox title={messages.nav.tags}>
        <TextField
          label={messages.nav.tags}
          name="tags"
          defaultValue={assigned?.tagNames ?? ""}
          hideLabel
        />
        <p className={muted}>{messages.terms.tagHint}</p>
      </MetaBox>
    </>
  );
}
