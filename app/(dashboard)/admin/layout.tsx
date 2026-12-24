import type { Metadata } from "next";
import { getAdminMessages } from "@/lib/i18n/admin";
import { getSiteSettings } from "@/lib/options";

export async function generateMetadata(): Promise<Metadata> {
  const [messages, settings] = await Promise.all([getAdminMessages(), getSiteSettings()]);
  return {
    robots: { index: false, follow: false },
    title: { default: messages.meta.admin, template: `%s · ${messages.meta.admin}` },
    description: settings.blogdescription || settings.blogname,
    icons: settings.iconUrl ? { icon: settings.iconUrl } : undefined,
  };
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
