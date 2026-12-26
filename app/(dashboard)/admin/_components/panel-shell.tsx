import { Suspense } from "react";
import Link from "next/link";
import { setLocaleAction } from "../_actions/locale";
import { getAdminMessages } from "@/lib/i18n/admin";
import type { Locale } from "@/lib/i18n/locale";
import { roleLabel, zhCN } from "@/lib/i18n/messages";
import { getSiteSettings } from "@/lib/options";
import { getRoles } from "@/lib/roles";
import { can, getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { I18nProvider } from "./i18n";
import { LogoutButton } from "./logout-button";
import { AppearanceMenu, NavLink, PostsMenu, UsersMenu } from "./nav-link";

export function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminFallback />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}

async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/admin/login");
  const [settings, messages, roles] = await Promise.all([
    getSiteSettings(),
    getAdminMessages(),
    getRoles(),
  ]);
  const role = (user.roles.length ? user.roles : [user.role])
    .map((slug) => roleLabel(messages, slug, roles[slug]?.name))
    .join("、");
  return (
    <I18nProvider messages={messages} locale={user.locale}>
      <div className="min-h-screen bg-wp-base font-wp text-[13px] text-wp-ink">
        <header className="fixed inset-x-0 top-0 z-40 flex h-8 items-center justify-between bg-wp-bar px-3 text-wp-subtext">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/admin"
              className="truncate font-medium text-wp-menu hover:text-wp-highlight"
            >
              {settings.blogname}
            </Link>
            <Link href="/" className="shrink-0 hover:text-wp-highlight">
              {messages.nav.viewSite}
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <div className="flex gap-2" aria-label={messages.locale.label}>
              <LocaleButton locale="zh-CN" current={user.locale} label={messages.locale.zhCN} />
              <LocaleButton locale="en" current={user.locale} label={messages.locale.en} />
            </div>
            <span className="max-w-40 truncate text-wp-menu" title={role}>
              {user.displayName}
            </span>
            <LogoutButton label={messages.nav.logout} />
          </div>
        </header>
        <aside className="fixed top-8 bottom-0 left-0 z-30 w-40 overflow-visible bg-wp-bar">
          <nav className="text-[13px]">
            <NavLink href="/admin" icon="dashboard">
              {messages.nav.overview}
            </NavLink>
            {can(user, "edit_posts") ? (
              <PostsMenu
                posts={messages.nav.posts}
                categories={messages.nav.categories}
                tags={messages.nav.tags}
                showTerms={can(user, "manage_categories")}
              />
            ) : null}
            {can(user, "edit_pages") ? (
              <NavLink href="/admin/pages" icon="pages">
                {messages.nav.pages}
              </NavLink>
            ) : null}
            {can(user, "upload_files") ? (
              <NavLink href="/admin/media" icon="media">
                {messages.nav.media}
              </NavLink>
            ) : null}
            {can(user, "edit_theme_options") ? (
              <AppearanceMenu appearance={messages.nav.appearance} menus={messages.nav.menus} />
            ) : null}
            {can(user, "list_users") ? (
              <UsersMenu
                users={messages.nav.users}
                allUsers={messages.nav.allUsers}
                roles={messages.nav.roles}
              />
            ) : null}
            {can(user, "manage_options") ? (
              <NavLink href="/admin/settings" icon="settings">
                {messages.nav.settings}
              </NavLink>
            ) : null}
          </nav>
        </aside>
        <div className="min-h-screen pt-8 pl-40">
          <div className="px-5 py-4">
            <Suspense fallback={<p className="text-wp-subtext">{messages.nav.loading}</p>}>
              {children}
            </Suspense>
          </div>
        </div>
      </div>
    </I18nProvider>
  );
}

function LocaleButton({
  locale,
  current,
  label,
}: {
  locale: Locale;
  current: Locale;
  label: string;
}) {
  const selected = locale === current;
  return (
    <form action={setLocaleAction.bind(null, locale)}>
      <button
        type="submit"
        className={selected ? "text-white" : "hover:text-wp-highlight"}
        aria-current={selected ? "true" : undefined}
      >
        {label}
      </button>
    </form>
  );
}

function AdminFallback() {
  return (
    <div className="min-h-screen bg-wp-base font-wp text-[13px] text-wp-ink">
      <div className="fixed inset-x-0 top-0 h-8 bg-wp-bar" />
      <div className="fixed top-8 bottom-0 left-0 w-40 bg-wp-bar" />
      <div className="pt-12 pl-44 text-[#646970]">{zhCN.nav.loadingAdmin}</div>
    </div>
  );
}
