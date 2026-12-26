import { updateContentAction, createContentAction } from "../_actions/content";
import {
  getFeaturedImageId,
  getPageBlocks,
  getPagePath,
  listPageOptions,
  type ContentEntry,
  type ContentType,
} from "@/lib/content";
import { getAdminMessages } from "@/lib/i18n/admin";
import { fill } from "@/lib/i18n/messages";
import { getEnv } from "@/lib/env";
import { listMedia } from "@/lib/media";
import { getSession } from "@/lib/session";
import { contentPath } from "@/lib/slug";
import { listUsers } from "@/lib/users";
import { EditorForm } from "./editor-form";
import { FeaturedImageField } from "./featured-image-field";
import { SelectField, TextArea, TextField } from "./fields";
import { Notice, PageHeader } from "./page-header";
import { PageParentField } from "./page-parent-field";
import { PostTermsFields } from "./post-terms";
import { PuckField } from "./puck-field";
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
  const session = await getSession();
  const canAssignAuthor =
    session?.capabilities.includes(type === "post" ? "edit_others_posts" : "edit_others_pages") ??
    false;
  const users = canAssignAuthor ? await listUsers() : [];
  const media = (await listMedia())
    .filter((entry) => entry.url.startsWith("/media/"))
    .map((entry) => ({ id: entry.id, title: entry.title, url: entry.url }));
  const featuredId = item ? await getFeaturedImageId(item.id) : 0;
  const featuredUrl = media.find((entry) => entry.id === featuredId)?.url ?? "";
  const pages = type === "page" ? await listPageOptions() : [];
  const pagePath = type === "page" && item ? await getPagePath(item.id) : "";
  const blocks = type === "page" && item ? await getPageBlocks(item.id) : null;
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
          top={
            type === "page" ? (
              <PuckField name="blocks" label={messages.content.blocks} initialData={blocks} />
            ) : null
          }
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
                  <a
                    href={pagePath || contentPath(item.slug)}
                    className="text-wp-blue hover:text-wp-blue-dark"
                  >
                    {`${getEnv().siteUrl.replace(/\/$/, "")}${pagePath || contentPath(item.slug)}`}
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
            <>
              <SelectField
                label={messages.common.status}
                name="status"
                defaultValue={item?.status ?? "draft"}
                options={[
                  { value: "draft", label: messages.content.draft },
                  { value: "publish", label: messages.content.publish },
                ]}
              />
              {canAssignAuthor && session ? (
                <SelectField
                  label={messages.users.author}
                  name="author_id"
                  defaultValue={String(item?.authorId ?? session.id)}
                  options={users.map((entry) => ({
                    value: String(entry.id),
                    label: entry.displayName || entry.login,
                  }))}
                />
              ) : (
                <input type="hidden" name="author_id" value={session?.id ?? 0} />
              )}
            </>
          }
          extra={
            type === "post" ? (
              <>
                <FeaturedImageField media={media} initialId={featuredId} initialUrl={featuredUrl} />
                <PostTermsFields postId={item?.id} />
              </>
            ) : (
              <PageParentField
                pages={pages}
                currentId={item?.id ?? 0}
                parentId={item?.parentId ?? 0}
                messages={messages}
              />
            )
          }
          deleteUrl={
            item ? `/api/core/v1/${type === "post" ? "posts" : "pages"}/${item.id}` : undefined
          }
          listHref={type === "post" ? "/admin/posts" : "/admin/pages"}
          previewHref={item ? pagePath || contentPath(item.slug) : undefined}
        />
      </div>
    </div>
  );
}
