import { Suspense } from "react";
import Link from "next/link";
import { countContent } from "@/lib/content";
import { getAdminMessages } from "@/lib/i18n/admin";
import { zhCN } from "@/lib/i18n/messages";
import { countMedia } from "@/lib/media";
import { getSiteSettings } from "@/lib/options";
import { can, requireUser } from "@/lib/session";
import { countUsers } from "@/lib/users";
import { linkClass, postbox } from "../_components/styles";

export async function generateMetadata() {
  return { title: (await getAdminMessages()).meta.pages.overview };
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const session = await requireUser();
  const [settings, messages, posts, pages, media, users] = await Promise.all([
    getSiteSettings(),
    getAdminMessages(),
    countContent("post"),
    countContent("page"),
    countMedia(),
    countUsers(),
  ]);
  const cards = [
    can(session, "edit_posts")
      ? { href: "/admin/posts", label: messages.nav.posts, value: posts }
      : null,
    can(session, "edit_pages")
      ? { href: "/admin/pages", label: messages.nav.pages, value: pages }
      : null,
    can(session, "upload_files")
      ? { href: "/admin/media", label: messages.nav.media, value: media }
      : null,
    can(session, "list_users")
      ? { href: "/admin/users", label: messages.nav.users, value: users }
      : null,
  ].filter((card): card is { href: string; label: string; value: number } => card !== null);
  return (
    <div>
      <h1 className="mb-4 text-[23px] font-normal leading-tight text-wp-heading">
        {messages.nav.overview}
      </h1>
      <section className={`max-w-sm ${postbox}`}>
        <h2 className="border-b border-wp-border px-3 py-2 text-sm font-semibold text-wp-heading">
          {settings.blogname}
        </h2>
        {settings.blogdescription ? (
          <p className="border-b border-wp-border px-3 py-2 text-[#646970]">
            {settings.blogdescription}
          </p>
        ) : null}
        <ul>
          {cards.map((card) => (
            <li key={card.href} className="border-b border-[#f0f0f1] last:border-b-0">
              <Link
                href={card.href}
                className={`flex items-center justify-between px-3 py-2 ${linkClass}`}
              >
                <span>{card.label}</span>
                <span className="font-semibold">{card.value}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
