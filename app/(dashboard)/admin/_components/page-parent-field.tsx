import type { Messages } from "@/lib/i18n/messages";
import { SelectField } from "./fields";
import { MetaBox } from "./page-header";

type PageOption = { id: number; title: string; parentId: number };

export function PageParentField({
  pages,
  currentId,
  parentId,
  messages,
}: {
  pages: PageOption[];
  currentId: number;
  parentId: number;
  messages: Messages;
}) {
  const excluded = new Set<number>();
  if (currentId) {
    const stack = [currentId];
    while (stack.length > 0) {
      const id = stack.pop() as number;
      if (excluded.has(id)) continue;
      excluded.add(id);
      for (const page of pages) {
        if (page.parentId === id) stack.push(page.id);
      }
    }
  }
  const children = new Map<number, PageOption[]>();
  for (const page of pages) {
    if (excluded.has(page.id)) continue;
    const list = children.get(page.parentId) ?? [];
    list.push(page);
    children.set(page.parentId, list);
  }
  const options = [{ value: "0", label: messages.content.noParent }];
  const addChildren = (parent: number, depth: number) => {
    for (const page of children.get(parent) ?? []) {
      options.push({
        value: String(page.id),
        label: `${"— ".repeat(depth)}${page.title || messages.common.untitled}`,
      });
      addChildren(page.id, depth + 1);
    }
  };
  addChildren(0, 0);
  return (
    <MetaBox title={messages.content.parentPage}>
      <SelectField
        label={messages.content.parentPage}
        name="parent_id"
        defaultValue={excluded.has(parentId) ? "0" : String(parentId)}
        options={options}
      />
    </MetaBox>
  );
}
