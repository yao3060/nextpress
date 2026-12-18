import Link from "next/link";
import { getAdminMessages } from "@/lib/i18n/admin";

export default async function NotFound() {
  const messages = await getAdminMessages();
  return (
    <main className="p-8">
      <h1 className="text-xl font-semibold">{messages.common.notFound}</h1>
      <Link href="/admin" className="mt-4 inline-block text-sm underline">
        {messages.common.backOverview}
      </Link>
    </main>
  );
}
