import { Suspense } from "react";
import { saveSettingsAction } from "../../_actions/settings";
import { ActionForm } from "../../_components/action-form";
import { DateTimeFields } from "../../_components/date-time-fields";
import { TextArea, TextField } from "../../_components/fields";
import { Notice, PageHeader } from "../../_components/page-header";
import { SettingRow } from "../../_components/setting-row";
import { SiteImageField } from "../../_components/site-image-field";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { listMedia } from "@/lib/media";
import { getSiteSettings } from "@/lib/options";
import { queryValue } from "@/lib/read-form";
import { requireCapability } from "@/lib/session";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.settings };
}

export default function SettingsPage(props: PageProps<"/admin/settings">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Settings searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Settings({
  searchParams,
}: {
  searchParams: PageProps<"/admin/settings">["searchParams"];
}) {
  await requireCapability("manage_options");
  const [settings, messages, media] = await Promise.all([
    getSiteSettings(),
    getAdminMessages(),
    listMedia(),
  ]);
  const timezones = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")];
  const saved = queryValue((await searchParams).saved) === "1";
  return (
    <div>
      <PageHeader title={messages.nav.settings} />
      {saved ? <Notice>{messages.common.saved}</Notice> : null}
      <ActionForm
        className="grid max-w-4xl gap-0 [&>button]:mt-4"
        action={saveSettingsAction}
        submitLabel={messages.common.save}
      >
        <SettingRow label={messages.settings.name}>
          <div className="max-w-md">
            <TextField
              label={messages.settings.name}
              name="blogname"
              defaultValue={settings.blogname}
              required
              hideLabel
            />
          </div>
        </SettingRow>
        <SettingRow label={messages.settings.description}>
          <div className="max-w-xl">
            <TextArea
              label={messages.settings.description}
              name="blogdescription"
              defaultValue={settings.blogdescription}
              rows={3}
              hideLabel
            />
          </div>
        </SettingRow>
        <SettingRow label={messages.settings.perPage}>
          <div className="max-w-32">
            <TextField
              label={messages.settings.perPage}
              name="postsPerPage"
              type="number"
              defaultValue={String(settings.postsPerPage)}
              required
              min={1}
              max={100}
              hideLabel
            />
          </div>
        </SettingRow>
        <SettingRow label={messages.settings.siteIcon}>
          <SiteImageField
            label={messages.settings.siteIcon}
            hint={messages.settings.iconHint}
            name="siteIcon"
            media={media}
            initialId={settings.iconId}
            initialUrl={settings.iconUrl}
          />
        </SettingRow>
        <SettingRow label={messages.settings.siteLogo}>
          <SiteImageField
            label={messages.settings.siteLogo}
            hint={messages.settings.logoHint}
            name="siteLogo"
            media={media}
            initialId={settings.logoId}
            initialUrl={settings.logoUrl}
          />
        </SettingRow>
        <DateTimeFields
          timezone={settings.timezone}
          dateFormat={settings.dateFormat}
          timeFormat={settings.timeFormat}
          timezones={timezones}
        />
      </ActionForm>
    </div>
  );
}
