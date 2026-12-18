"use client";

import { useState } from "react";
import { useMessages } from "./i18n";
import { MediaDialog, type EditorMedia } from "./media-dialog";
import { secondaryButton } from "./styles";

export function SiteImageField({
  label,
  hint,
  name,
  media,
  initialId = 0,
  initialUrl = "",
}: {
  label: string;
  hint: string;
  name: string;
  media: EditorMedia[];
  initialId?: number;
  initialUrl?: string;
}) {
  const messages = useMessages();
  const [chosen, setChosen] = useState(
    initialId && initialUrl ? { id: initialId, url: initialUrl } : null,
  );
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-2 text-sm">
      <span className="sr-only">{label}</span>
      <input type="hidden" name={name} value={chosen?.id ?? ""} />
      {chosen ? (
        <img
          src={chosen.url}
          alt=""
          className="h-16 w-16 border border-wp-border bg-white object-contain"
        />
      ) : null}
      <div className="flex gap-2">
        <button type="button" className={secondaryButton} onClick={() => setOpen(true)}>
          {messages.settings.choose}
        </button>
        {chosen ? (
          <button
            type="button"
            className="text-[13px] text-wp-danger hover:underline"
            onClick={() => setChosen(null)}
          >
            {messages.settings.remove}
          </button>
        ) : null}
      </div>
      <p className="text-[13px] text-[#646970]">{hint}</p>
      {open ? (
        <MediaDialog
          media={media}
          onClose={() => setOpen(false)}
          onInsert={(item) => {
            if (item.id) setChosen({ id: item.id, url: item.url });
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
