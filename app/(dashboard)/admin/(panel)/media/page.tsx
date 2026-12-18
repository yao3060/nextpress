import { Suspense } from "react";
import Image from "next/image";
import { deleteMediaAction, uploadMediaAction } from "../../_actions/media";
import { ActionForm } from "../../_components/action-form";
import { DeleteForm } from "../../_components/delete-form";
import { Notice, PageHeader } from "../../_components/page-header";
import { inputClass, muted, postbox } from "../../_components/styles";
import { getAdminMessages } from "@/lib/i18n/admin";
import { errorText, zhCN } from "@/lib/i18n/messages";
import { listMedia } from "@/lib/media";
import { queryValue } from "@/lib/read-form";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.media };
}

export default function MediaPage(props: PageProps<"/admin/media">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <MediaLibrary searchParams={props.searchParams} />
    </Suspense>
  );
}

async function MediaLibrary({
  searchParams,
}: {
  searchParams: PageProps<"/admin/media">["searchParams"];
}) {
  const query = await searchParams;
  const [items, messages] = await Promise.all([listMedia(), getAdminMessages()]);
  const uploaded = queryValue(query.uploaded) === "1";
  const error = queryValue(query.error);
  return (
    <div>
      <PageHeader title={messages.nav.media} />
      {uploaded ? <Notice>{messages.media.uploaded}</Notice> : null}
      {error ? <Notice tone="error">{errorText(messages, error)}</Notice> : null}
      <ActionForm
        action={uploadMediaAction}
        submitLabel={messages.media.upload}
        encType="multipart/form-data"
      >
        <label className="grid gap-1 text-sm">
          <span>{messages.media.image}</span>
          <input
            className={inputClass}
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            required
          />
        </label>
        <p className={muted}>{messages.media.hint}</p>
      </ActionForm>
      {items.length === 0 ? (
        <p className={`mt-8 ${muted}`}>{messages.media.empty}</p>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id} className={`overflow-hidden ${postbox}`}>
              {item.url ? (
                <div className="relative h-36 bg-wp-row">
                  <Image
                    src={item.url}
                    alt={item.title}
                    fill
                    unoptimized
                    sizes="240px"
                    className="object-cover"
                  />
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 p-3">
                <p className="truncate text-sm">{item.title}</p>
                <DeleteForm action={deleteMediaAction.bind(null, item.id)} compact />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
