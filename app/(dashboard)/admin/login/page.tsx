import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "../_components/login-form";
import { zhCN } from "@/lib/i18n/messages";
import { getSession } from "@/lib/session";
import { countUsers } from "@/lib/users";

export const metadata = { title: zhCN.meta.pages.login };

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <LoginScreen />
    </Suspense>
  );
}

async function LoginScreen() {
  if ((await countUsers()) === 0) redirect("/admin/setup");
  if (await getSession()) redirect("/admin");
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center bg-wp-base px-4 pt-16 font-wp text-wp-ink">
      <div className="w-full max-w-xs">
        <h1 className="mb-4 text-center text-xl font-normal text-wp-heading">{zhCN.login.title}</h1>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
