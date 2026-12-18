import Link from "next/link";
import { getSiteSettings } from "@/lib/options";

export async function SiteHeader() {
  const settings = await getSiteSettings();
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="h-8 w-auto max-w-40 object-contain" />
          ) : null}
          <span className="truncate">{settings.blogname}</span>
        </Link>
        <Link href="/admin" className="text-sm text-zinc-500">
          后台
        </Link>
      </div>
    </header>
  );
}
