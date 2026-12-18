import type { Metadata } from "next";
import { getAdminMessages } from "@/lib/i18n/admin";

export async function generateMetadata(): Promise<Metadata> {
  const messages = await getAdminMessages();
  return {
    robots: { index: false, follow: false },
    title: { default: messages.meta.admin, template: `%s · ${messages.meta.admin}` },
  };
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
