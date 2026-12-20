"use client";

import Image from "next/image";
import { useState } from "react";
import { useMessages } from "./i18n";
import { MediaDialog, type EditorMedia } from "./media-dialog";
import { muted, postbox, secondaryButton } from "./styles";

export function FeaturedImageField({
  media,
  initialId = 0,
  initialUrl = "",
}: {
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
    <section className={postbox}>
      <h2 className="border-b border-wp-border px-3 py-2 text-sm font-semibold text-wp-heading">
        {messages.content.featuredImage}
      </h2>
      <div className="grid gap-3 p-3">
        <input type="hidden" name="featured_image" value={chosen?.id ?? ""} />
        {chosen ? (
          <Image
            src={chosen.url}
            alt=""
            width={300}
            height={180}
            unoptimized
            className="h-auto w-full border border-wp-border bg-white object-cover"
          />
        ) : (
          <p className={muted}>{messages.content.noFeaturedImage}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButton} onClick={() => setOpen(true)}>
            {chosen ? messages.content.replaceFeaturedImage : messages.content.setFeaturedImage}
          </button>
          {chosen ? (
            <button
              type="button"
              className="text-[13px] text-wp-danger hover:underline"
              onClick={() => setChosen(null)}
            >
              {messages.content.removeFeaturedImage}
            </button>
          ) : null}
        </div>
      </div>
      {open ? (
        <MediaDialog
          media={media}
          onClose={() => setOpen(false)}
          onInsert={(item) => {
            if (item.id) setChosen({ id: item.id, url: item.url });
            setOpen(false);
          }}
          title={messages.content.featuredImage}
          insertLabel={messages.content.setFeaturedImage}
          showAlt={false}
        />
      ) : null}
    </section>
  );
}
