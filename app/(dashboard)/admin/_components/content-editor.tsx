import { updateContentAction, createContentAction } from "../_actions/content";
import { getFeaturedImageId, type ContentEntry, type ContentType } from "@/lib/content";
import { getAdminMessages } from "@/lib/i18n/admin";
import { fill } from "@/lib/i18n/messages";
import { getEnv } from "@/lib/env";
import { listMedia } from "@/lib/media";
import { contentPath, publicContentUrl } from "@/lib/slug";
import { EditorForm } from "./editor-form";
import { FeaturedImageField } from "./featured-image-field";
import { SelectField, TextArea, TextField } from "./fields";
import { Notice, PageHeader } from "./page-header";
import { PostTermsFields } from "./post-terms";
import { TinyMceField } from "./tinymce-field";
import { muted } from "./styles";

export async function ContentEditor({
  type,
  item,
  saved = false,
}: {
  type: ContentType;
  item?: ContentEntry;
  saved?: boolean;
}) {
  const messages = await getAdminMessages();
  const media = (await listMedia())
    .filter((entry) => entry.url.startsWith("/media/"))
    .map((entry) => ({ id: entry.id, title: entry.title, url: entry.url }));
  const featuredId = item ? await getFeaturedImageId(item.id) : 0;
  const featuredUrl = media.find((entry) => entry.id === featuredId)?.url ?? "";
  const noun = type === "post" ? messages.content.post : messages.content.page;
  const action = item
    ? updateContentAction.bind(null, type, item.id)
    : createContentAction.bind(null, type);
  return (
    <div>
      <PageHeader
        title={fill(item ? messages.common.editNamed : messages.common.createNamed, noun)}
      />
      {saved ? <Notice>{messages.common.saved}</Notice> : null}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
        <EditorForm
          action={action}
          submitLabel={item ? messages.common.save : messages.common.create}
          publishTitle={messages.content.publishBox}
          main={
            <>
              <TextField
                label={messages.common.title}
                name="title"
                defaultValue={item?.title}
                required
              />
              <TextField label={messages.content.slug} name="slug" defaultValue={item?.slug} />
              <p className={muted}>{messages.content.slugHint}</p>
              {item?.slug ? (
                <p className={muted}>
                  {messages.content.permalink}：
                  <a href={contentPath(item.slug)} className="text-wp-blue hover:text-wp-blue-dark">
                    {publicContentUrl(item.slug, getEnv().siteUrl)}
                  </a>
                </p>
              ) : null}
              <TextArea
                label={messages.content.excerpt}
                name="excerpt"
                defaultValue={item?.excerpt}
                rows={3}
              />
              <TinyMceField name="content" defaultValue={item?.content} media={media} />
            </>
          }
          publishFields={
            <SelectField
              label={messages.common.status}
              name="status"
              defaultValue={item?.status ?? "draft"}
              options={[
                { value: "draft", label: messages.content.draft },
                { value: "publish", label: messages.content.publish },
              ]}
            />
          }
          extra={
            type === "post" ? (
              <>
                <FeaturedImageField media={media} initialId={featuredId} initialUrl={featuredUrl} />
                <PostTermsFields postId={item?.id} />
              </>
            ) : null
          }
          deleteUrl={
            item ? `/api/core/v1/${type === "post" ? "posts" : "pages"}/${item.id}` : undefined
          }
          listHref={type === "post" ? "/admin/posts" : "/admin/pages"}
          previewHref={item?.slug ? contentPath(item.slug) : undefined}
        />
      </div>
    </div>
  );
}
