"use client";

import { useState, useTransition, type DragEvent } from "react";
import {
  deleteMenuItemAction,
  moveMenuItemAction,
  reorderMenuItemAction,
  updateMenuItemAction,
} from "../_actions/menus";
import type { Messages } from "@/lib/i18n/messages";
import type { MenuItem, ResolvedMenuItem } from "@/lib/menus";
import { ActionForm } from "./action-form";
import { DeleteForm } from "./delete-form";
import { SelectField, TextField } from "./fields";
import { linkClass, muted } from "./styles";

type FlatItem = { item: ResolvedMenuItem; depth: number };
type DropPosition = "before" | "after" | "inside";
type DropTarget = { id: number; position: DropPosition };

export function MenuStructure({ flat, messages }: { flat: FlatItem[]; messages: Messages }) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [rootDrop, setRootDrop] = useState(false);
  const [, startTransition] = useTransition();

  const byId = new Map(flat.map((entry) => [entry.item.id, entry.item]));

  function isDescendant(ancestorId: number, candidateId: number) {
    let cursor = byId.get(candidateId)?.parentId ?? 0;
    const seen = new Set<number>();
    while (cursor) {
      if (cursor === ancestorId) return true;
      if (seen.has(cursor)) return false;
      seen.add(cursor);
      cursor = byId.get(cursor)?.parentId ?? 0;
    }
    return false;
  }

  function isValidTarget(id: number) {
    return draggingId !== null && id !== draggingId && !isDescendant(draggingId, id);
  }

  function positionFromEvent(event: DragEvent<HTMLLIElement>): DropPosition {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / rect.height;
    return ratio < 0.3 ? "before" : ratio > 0.7 ? "after" : "inside";
  }

  function handleDragStart(event: DragEvent<HTMLSpanElement>, id: number) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(id));
    setDraggingId(id);
  }

  function clearDrag() {
    setDraggingId(null);
    setDropTarget(null);
    setRootDrop(false);
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>, id: number) {
    if (draggingId === null) return;
    event.preventDefault();
    event.stopPropagation();
    setRootDrop(false);
    setDropTarget(isValidTarget(id) ? { id, position: positionFromEvent(event) } : null);
  }

  function handleDrop(event: DragEvent<HTMLLIElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (draggingId === null) return;
    const targetId = Number(event.currentTarget.dataset.itemId);
    if (!isValidTarget(targetId)) {
      clearDrag();
      return;
    }
    const position = positionFromEvent(event);
    const sourceId = draggingId;
    startTransition(() => {
      void reorderMenuItemAction(sourceId, targetId, position);
    });
    clearDrag();
  }

  function handleRootDragOver(event: DragEvent<HTMLDivElement>) {
    if (draggingId === null) return;
    event.preventDefault();
    setDropTarget(null);
    setRootDrop(true);
  }

  function handleRootDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (draggingId === null) return;
    const sourceId = draggingId;
    startTransition(() => {
      void reorderMenuItemAction(sourceId, 0, "before");
    });
    clearDrag();
  }

  return (
    <div className="grid gap-2">
      <p className={muted}>{messages.menus.dragHint}</p>
      <ul className="grid gap-2">
        {flat.map(({ item, depth }) => {
          const active = dropTarget?.id === item.id;
          const indicator =
            active && dropTarget?.position === "before"
              ? "border-t-2 border-t-wp-blue"
              : active && dropTarget?.position === "after"
                ? "border-b-2 border-b-wp-blue"
                : active
                  ? "border-wp-blue bg-[#f0f6fc]"
                  : "";
          return (
            <li
              key={item.id}
              data-item-id={item.id}
              onDragOver={(event) => handleDragOver(event, item.id)}
              onDrop={handleDrop}
              className={`border border-wp-border bg-white ${indicator} ${
                draggingId === item.id ? "opacity-50" : ""
              }`}
              style={{ marginLeft: depth * 18 }}
            >
              <div className="flex items-start justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">{item.title || item.label}</div>
                  <div className="truncate text-xs text-[#646970]">
                    {itemTypeLabel(messages, item)}
                    {item.href ? ` · ${item.href}` : ""}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    draggable
                    onDragStart={(event) => handleDragStart(event, item.id)}
                    onDragEnd={clearDrag}
                    title={messages.menus.dragHint}
                    aria-label={messages.menus.dragHint}
                    className={`${linkClass} cursor-grab select-none active:cursor-grabbing`}
                  >
                    ⠿
                  </span>
                  <form action={moveMenuItemAction.bind(null, item.id, "up")}>
                    <button
                      type="submit"
                      className={linkClass}
                      aria-label={messages.menus.moveUp}
                      title={messages.menus.moveUp}
                    >
                      ↑
                    </button>
                  </form>
                  <form action={moveMenuItemAction.bind(null, item.id, "down")}>
                    <button
                      type="submit"
                      className={linkClass}
                      aria-label={messages.menus.moveDown}
                      title={messages.menus.moveDown}
                    >
                      ↓
                    </button>
                  </form>
                  <details className="relative text-left">
                    <summary className={`${linkClass} cursor-pointer`}>
                      {messages.terms.edit}
                    </summary>
                    <div className="absolute top-6 right-0 z-20 w-72 border border-wp-border bg-white p-3 shadow-sm">
                      <ActionForm
                        action={updateMenuItemAction.bind(null, item.id)}
                        submitLabel={messages.common.save}
                        className="grid gap-2"
                      >
                        <TextField
                          label={messages.menus.title}
                          name="title"
                          defaultValue={item.title}
                        />
                        <input type="hidden" name="type" value={item.type} />
                        <input type="hidden" name="object" value={item.object} />
                        <input type="hidden" name="object_id" value={String(item.objectId)} />
                        <SelectField
                          label={messages.menus.parent}
                          name="parent"
                          defaultValue={String(item.parentId)}
                          options={[
                            { value: "0", label: messages.terms.none },
                            ...flat
                              .filter((entry) => entry.item.id !== item.id)
                              .map((entry) => ({
                                value: String(entry.item.id),
                                label: `${"— ".repeat(entry.depth)}${entry.item.title || `#${entry.item.id}`}`,
                              })),
                          ]}
                        />
                        {item.type === "custom" ? (
                          <TextField
                            label={messages.menus.customUrl}
                            name="url"
                            defaultValue={item.url}
                          />
                        ) : (
                          <input type="hidden" name="url" value="" />
                        )}
                        <TargetField messages={messages} defaultValue={item.target} />
                      </ActionForm>
                    </div>
                  </details>
                  <DeleteForm
                    action={deleteMenuItemAction.bind(null, item.id)}
                    compact
                    label={messages.common.delete}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {draggingId !== null ? (
        <div
          onDragOver={handleRootDragOver}
          onDrop={handleRootDrop}
          className={`rounded border border-dashed px-3 py-2 text-center text-[13px] ${
            rootDrop
              ? "border-wp-blue bg-[#f0f6fc] text-wp-blue"
              : "border-wp-border text-[#646970]"
          }`}
        >
          {messages.menus.moveToRoot}
        </div>
      ) : null}
    </div>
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

function itemTypeLabel(messages: Messages, item: MenuItem) {
  if (item.type === "custom") return messages.menus.custom;
  if (item.type === "taxonomy") return messages.menus.category;
  return item.object === "page" ? messages.menus.page : messages.menus.post;
}
