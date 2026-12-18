import type { Messages } from "@/lib/i18n/messages";
import { flattenTerms, type Taxonomy, type TermItem } from "@/lib/terms";
import { SelectField, TextArea, TextField } from "./fields";
import { muted } from "./styles";

export function TermFields({
  taxonomy,
  messages,
  terms,
  current,
}: {
  taxonomy: Taxonomy;
  messages: Messages;
  terms: TermItem[];
  current?: TermItem;
}) {
  const blocked = current ? blockedParents(terms, current.termId) : new Set<number>();
  const parents = flattenTerms(terms).filter(({ term }) => !blocked.has(term.termId));
  return (
    <>
      <TextField label={messages.terms.name} name="name" defaultValue={current?.name} required />
      <TextField label={messages.terms.slug} name="slug" defaultValue={current?.slug ?? ""} />
      <p className={muted}>{messages.terms.slugHint}</p>
      {taxonomy === "category" ? (
        <SelectField
          label={messages.terms.parent}
          name="parent"
          defaultValue={String(current?.parentId ?? 0)}
          options={[
            { value: "0", label: messages.terms.none },
            ...parents.map(({ term, depth }) => ({
              value: String(term.termId),
              label: `${"— ".repeat(depth)}${term.name}`,
            })),
          ]}
        />
      ) : null}
      <TextArea
        label={messages.terms.description}
        name="description"
        defaultValue={current?.description ?? ""}
        rows={5}
      />
      <p className={muted}>{messages.terms.descriptionHint}</p>
    </>
  );
}

function blockedParents(terms: TermItem[], termId: number) {
  const children = new Map<number, number[]>();
  for (const term of terms) {
    const list = children.get(term.parentId) ?? [];
    list.push(term.termId);
    children.set(term.parentId, list);
  }
  const blocked = new Set<number>([termId]);
  const stack = [termId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (id === undefined) break;
    for (const child of children.get(id) ?? []) {
      if (blocked.has(child)) continue;
      blocked.add(child);
      stack.push(child);
    }
  }
  return blocked;
}
