"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useMessages } from "./i18n";
import { inputClass, primaryButton } from "./styles";

export type EditorMedia = { id?: number; title: string; url: string };

export function MediaDialog({
  media,
  onClose,
  onInsert,
  title,
  insertLabel,
  showAlt = true,
}: {
  media: EditorMedia[];
  onClose: () => void;
  onInsert: (item: EditorMedia, alt: string) => void;
  title?: string;
  insertLabel?: string;
  showAlt?: boolean;
}) {
  const messages = useMessages();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [selectedUrl, setSelectedUrl] = useState("");
  const [alt, setAlt] = useState("");
  const keyword = query.trim().toLowerCase();
  const visible = keyword
    ? media.filter((item) => `${item.title} ${item.url}`.toLowerCase().includes(keyword))
    : media;
  const selected = media.find((item) => item.url === selectedUrl) ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  function choose(item: EditorMedia) {
    setSelectedUrl(item.url);
    setAlt(item.title);
  }

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-[30px] m-0 flex h-auto max-h-none w-auto max-w-none flex-col overflow-hidden border border-wp-border bg-white p-0 text-wp-ink shadow-xl backdrop:bg-black/70 max-[640px]:inset-0"
      onClose={onClose}
      aria-labelledby="media-dialog-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-wp-border px-4 py-3">
        <h2 id="media-dialog-title" className="text-base font-semibold">
          {title ?? messages.content.insertImage}
        </h2>
        <button
          type="button"
          className="px-2 text-lg leading-none"
          onClick={onClose}
          aria-label={messages.common.cancel}
        >
          ×
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-4 py-3">
        <input
          className={inputClass}
          value={query}
          placeholder={messages.content.searchMedia}
          aria-label={messages.content.searchMedia}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
        <div className="mt-3 min-h-0 flex-1 overflow-auto">
          {media.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#646970]">{messages.content.noMedia}</p>
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#646970]">
              {messages.content.noMediaResults}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
              {visible.map((item) => {
                const active = item.url === selectedUrl;
                return (
                  <button
                    key={item.url}
                    type="button"
                    className={`overflow-hidden rounded border text-left ${
                      active ? "border-wp-blue ring-2 ring-wp-blue" : "border-wp-border"
                    }`}
                    aria-pressed={active}
                    onClick={() => choose(item)}
                    onDoubleClick={() => onInsert(item, item.title)}
                  >
                    <Image
                      src={item.url}
                      alt={item.title}
                      width={240}
                      height={160}
                      unoptimized
                      className="aspect-square w-full object-cover"
                    />
                    <span className="block truncate px-2 py-1 text-xs">{item.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-wp-border px-4 py-3">
        {selected && showAlt ? (
          <label className="mr-auto grid min-w-48 flex-1 gap-1 text-xs">
            <span>{messages.content.alt}</span>
            <input
              className={inputClass}
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          </label>
        ) : null}
        <button type="button" className="text-sm underline" onClick={onClose}>
          {messages.common.cancel}
        </button>
        <button
          type="button"
          className={primaryButton}
          disabled={!selected}
          onClick={() => {
            if (selected) onInsert(selected, alt);
          }}
        >
          {insertLabel ?? messages.content.insert}
        </button>
      </div>
    </dialog>
  );
}
