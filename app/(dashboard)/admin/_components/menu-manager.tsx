import {
  addMenuItemAction,
  addMenuItemsAction,
  createMenuAction,
  deleteMenuAction,
  renameMenuAction,
  setPrimaryMenuAction,
} from "../_actions/menus";
import { getAdminMessages } from "@/lib/i18n/admin";
import type { Messages } from "@/lib/i18n/messages";
import { errorText, fill } from "@/lib/i18n/messages";
import {
  flattenMenuItems,
  getPrimaryMenuTermId,
  listMenuObjects,
  listMenus,
  resolveMenuItems,
  type Menu,
  type MenuObjectOption,
  type ResolvedMenuItem,
} from "@/lib/menus";
import { queryValue } from "@/lib/read-form";
import { requireCapability } from "@/lib/session";
import { ActionForm } from "./action-form";
import { DeleteForm } from "./delete-form";
import { SelectField, TextField } from "./fields";
import { MenuStructure } from "./menu-structure";
import { MetaBox, Notice, PageHeader } from "./page-header";
import {
  inputClass,
  listCell,
  listHeadCell,
  listRow,
  listTable,
  muted,
  postbox,
  secondaryButton,
} from "./styles";

const BASE = "/admin/appearance/menus";

export async function MenuManager({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCapability("edit_theme_options");
  const query = await searchParams;
  const tab = queryValue(query.tab) === "locations" ? "locations" : "edit";
  const [menus, messages, objects, primaryTermId] = await Promise.all([
    listMenus(),
    getAdminMessages(),
    listMenuObjects(),
    getPrimaryMenuTermId(),
  ]);
  const requested = positiveInt(queryValue(query.menu));
  const menu = menus.find((entry) => entry.termId === requested) ?? menus[0] ?? null;
  const items = menu ? await resolveMenuItems(menu.termId) : [];
  const flat = flattenMenuItems(items);
  const error = queryValue(query.error);
  const saved = queryValue(query.saved) === "1";
  const created = queryValue(query.created) === "1";

  return (
    <div>
      <PageHeader title={messages.nav.menus} />
      {error ? <Notice tone="error">{errorText(messages, error)}</Notice> : null}
      {saved ? <Notice>{messages.common.saved}</Notice> : null}
      {created ? <Notice>{fill(messages.common.createNamed, messages.menus.menus)}</Notice> : null}
      <nav className="mb-4 flex gap-1 border-b border-wp-border text-[13px]">
        <TabLink
          href={tabHref("edit", menu)}
          active={tab === "edit"}
          label={messages.menus.editTab}
        />
        <TabLink
          href={tabHref("locations", menu)}
          active={tab === "locations"}
          label={messages.menus.locationsTab}
        />
      </nav>
      {tab === "locations" ? (
        <LocationsTab menus={menus} messages={messages} primaryTermId={primaryTermId} />
      ) : (
        <EditMenuTab menus={menus} menu={menu} messages={messages} objects={objects} flat={flat} />
      )}
    </div>
  );
}

function EditMenuTab({
  menus,
  menu,
  messages,
  objects,
  flat,
}: {
  menus: Menu[];
  menu: Menu | null;
  messages: Messages;
  objects: MenuObjectOption[];
  flat: { item: ResolvedMenuItem; depth: number }[];
}) {
  return (
    <div>
      <form method="get" action={BASE} className="mb-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="tab" value="edit" />
        <label className="grid gap-1 text-sm">
          <span>{messages.menus.selectMenu}</span>
          <select
            className={`${inputClass} min-w-56`}
            name="menu"
            defaultValue={String(menu?.termId ?? "")}
          >
            {menus.map((entry) => (
              <option key={entry.termId} value={entry.termId}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={secondaryButton}>
          {messages.menus.selectMenu}
        </button>
      </form>
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="grid gap-4">
          <CollapsibleMetaBox title={messages.menus.addMenu}>
            <ActionForm
              action={createMenuAction}
              submitLabel={messages.menus.addMenu}
              className="grid gap-2"
            >
              <TextField label={messages.menus.menuName} name="name" required />
            </ActionForm>
          </CollapsibleMetaBox>
          <ObjectPicker
            title={messages.menus.page}
            menu={menu}
            messages={messages}
            type="post_type"
            object="page"
            options={objects.filter((entry) => entry.type === "page")}
            flat={flat}
          />
          <ObjectPicker
            title={messages.menus.post}
            menu={menu}
            messages={messages}
            type="post_type"
            object="post"
            options={objects.filter((entry) => entry.type === "post")}
            flat={flat}
          />
          <ObjectPicker
            title={messages.menus.category}
            menu={menu}
            messages={messages}
            type="taxonomy"
            object="category"
            options={objects.filter((entry) => entry.type === "category")}
            flat={flat}
          />
          <CollapsibleMetaBox title={messages.menus.custom}>
            {menu ? (
              <ActionForm
                action={addMenuItemAction.bind(null, menu.termId)}
                submitLabel={messages.menus.addSelected}
                className="grid gap-2"
              >
                <input type="hidden" name="type" value="custom" />
                <input type="hidden" name="object" value="custom" />
                <TextField label={messages.menus.customUrl} name="url" required />
                <TextField label={messages.menus.title} name="title" />
                <ParentField messages={messages} flat={flat} />
                <TargetField messages={messages} />
              </ActionForm>
            ) : (
              <p className={muted}>{messages.menus.noMenus}</p>
            )}
          </CollapsibleMetaBox>
        </aside>
        {menu ? (
          <section className="grid gap-4">
            <MetaBox title={messages.menus.menuName}>
              <div className="flex items-center gap-2">
                <ActionForm
                  action={renameMenuAction.bind(null, menu.termId)}
                  submitLabel={messages.common.save}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <TextField
                      label={messages.menus.menuName}
                      name="name"
                      defaultValue={menu.name}
                      required
                      hideLabel
                    />
                  </div>
                </ActionForm>
                <DeleteForm
                  action={deleteMenuAction.bind(null, menu.termId)}
                  confirmLabel={fill(messages.common.confirmDelete, menu.name)}
                  className="shrink-0"
                />
              </div>
            </MetaBox>
            <MetaBox title={messages.menus.menuStructure}>
              {flat.length === 0 ? (
                <p className={muted}>{messages.menus.empty}</p>
              ) : (
                <MenuStructure flat={flat} messages={messages} />
              )}
            </MetaBox>
          </section>
        ) : (
          <p className={muted}>{messages.menus.noMenus}</p>
        )}
      </div>
    </div>
  );
}

function LocationsTab({
  menus,
  messages,
  primaryTermId,
}: {
  menus: Menu[];
  messages: Messages;
  primaryTermId: number;
}) {
  return (
    <div className="max-w-3xl">
      <MetaBox title={messages.menus.location}>
        <p className={muted}>{messages.menus.locationHint}</p>
        {menus.length === 0 ? (
          <p className={muted}>{messages.menus.noMenus}</p>
        ) : (
          <table className={listTable}>
            <thead>
              <tr>
                <th className={listHeadCell}>{messages.menus.locationName}</th>
                <th className={listHeadCell}>{messages.menus.menus}</th>
                <th className={`${listHeadCell} text-right`}>{messages.menus.actions}</th>
              </tr>
            </thead>
            <tbody>
              <tr className={listRow}>
                <td className={listCell}>{messages.menus.primary}</td>
                <td className={listCell}>
                  <ActionForm
                    action={setPrimaryMenuAction}
                    submitLabel={messages.common.save}
                    className="flex flex-wrap items-end gap-2"
                  >
                    <label className="grid gap-1 text-sm">
                      <span className="sr-only">{messages.menus.chooseMenu}</span>
                      <select
                        className={`${inputClass} min-w-56`}
                        name="menu"
                        defaultValue={String(primaryTermId || 0)}
                      >
                        <option value="0">—</option>
                        {menus.map((entry) => (
                          <option key={entry.termId} value={entry.termId}>
                            {entry.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </ActionForm>
                </td>
                <td className={`${listCell} text-right text-[#646970]`}>
                  {messages.menus.primary}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </MetaBox>
    </div>
  );
}

function ObjectPicker({
  title,
  menu,
  messages,
  type,
  object,
  options,
  flat,
}: {
  title: string;
  menu: Menu | null;
  messages: Messages;
  type: string;
  object: string;
  options: MenuObjectOption[];
  flat: { item: ResolvedMenuItem; depth: number }[];
}) {
  return (
    <CollapsibleMetaBox title={title}>
      {menu ? (
        <ActionForm
          action={addMenuItemsAction.bind(null, menu.termId, type, object)}
          submitLabel={messages.menus.addSelected}
          className="grid gap-2"
        >
          {options.length === 0 ? (
            <p className={muted}>{fill(messages.common.noResultsNamed, title)}</p>
          ) : (
            <div className="max-h-52 overflow-auto border border-wp-border bg-white p-2">
              {options.map((option) => (
                <label key={option.objectId} className="flex items-center gap-2 py-1 text-sm">
                  <input type="checkbox" name="object_id" value={option.objectId} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          )}
          <ParentField messages={messages} flat={flat} />
          <TargetField messages={messages} />
        </ActionForm>
      ) : (
        <p className={muted}>{messages.menus.noMenus}</p>
      )}
    </CollapsibleMetaBox>
  );
}

function ParentField({
  messages,
  flat,
  defaultValue = "0",
}: {
  messages: Messages;
  flat: { item: ResolvedMenuItem; depth: number }[];
  defaultValue?: string;
}) {
  return (
    <SelectField
      label={messages.menus.parent}
      name="parent"
      defaultValue={defaultValue}
      options={[
        { value: "0", label: messages.terms.none },
        ...flat.map((entry) => ({
          value: String(entry.item.id),
          label: `${"— ".repeat(entry.depth)}${entry.item.title || `#${entry.item.id}`}`,
        })),
      ]}
    />
  );
}

function TargetField({
  messages,
  defaultValue = "",
}: {
  messages: Messages;
  defaultValue?: string;
}) {
  return (
    <SelectField
      label={messages.menus.target}
      name="target"
      defaultValue={defaultValue}
      options={[
        { value: "", label: messages.menus.sameTab },
        { value: "_blank", label: messages.menus.newTab },
      ]}
    />
  );
}

function CollapsibleMetaBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className={`${postbox} group`}>
      <summary className="flex cursor-pointer select-none list-none items-center justify-between border-b border-wp-border px-3 py-2 text-sm font-semibold text-wp-heading [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span
          aria-hidden="true"
          className="text-[#646970] transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="grid gap-3 p-3">{children}</div>
    </details>
  );
}

function TabLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <a
      href={href}
      className={`border-b-2 px-3 py-2 ${
        active
          ? "border-wp-blue font-semibold text-wp-heading"
          : "border-transparent text-wp-blue hover:text-wp-blue-dark"
      }`}
      aria-current={active ? "page" : undefined}
    >
      {label}
    </a>
  );
}

function tabHref(tab: "edit" | "locations", menu: Menu | null) {
  const params = new URLSearchParams({ tab });
  if (menu) params.set("menu", String(menu.termId));
  return `${BASE}?${params}`;
}

function positiveInt(value: string | undefined) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}
