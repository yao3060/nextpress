import { Suspense } from "react";
import { redirect } from "next/navigation";
import { setupAction } from "../_actions/session";
import { ActionForm } from "../_components/action-form";
import { TextField } from "../_components/fields";
import { zhCN } from "@/lib/i18n/messages";
import { countUsers } from "@/lib/users";

export const metadata = { title: zhCN.meta.pages.setup };

export default function SetupPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <SetupScreen />
    </Suspense>
  );
}

async function SetupScreen() {
  if ((await countUsers()) > 0) redirect("/admin/login");
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center bg-wp-base px-4 pt-16 font-wp text-wp-ink">
      <div className="w-full max-w-xs">
        <h1 className="text-center text-xl font-normal text-wp-heading">{zhCN.setup.title}</h1>
        <p className="mt-2 mb-4 text-center text-[13px] text-[#646970]">{zhCN.setup.intro}</p>
        <div className="mt-6">
          <ActionForm action={setupAction} submitLabel={zhCN.setup.submit} wideSubmit>
            <TextField label={zhCN.setup.username} name="login" required autoComplete="username" />
            <TextField label={zhCN.setup.displayName} name="displayName" required />
            <TextField
              label={zhCN.setup.email}
              name="email"
              type="email"
              required
              autoComplete="email"
            />
            <TextField
              label={zhCN.setup.password}
              name="password"
              type="password"
              required
              autoComplete="new-password"
            />
            <TextField
              label={zhCN.setup.confirm}
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
            />
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
