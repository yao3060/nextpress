import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "./_components/site-header";
import { getSiteSettings } from "@/lib/options";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: settings.blogname,
      template: `%s · ${settings.blogname}`,
    },
    description: settings.blogdescription || settings.blogname,
    icons: settings.iconUrl ? { icon: settings.iconUrl } : undefined,
  };
}

export default function FrontendLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <Suspense fallback={<div className="h-14 border-b border-zinc-200 dark:border-zinc-800" />}>
        <SiteHeader />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
