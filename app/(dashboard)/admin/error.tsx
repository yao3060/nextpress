"use client";

import { useMessages } from "./_components/i18n";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const messages = useMessages();
  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-semibold">{messages.common.errorTitle}</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {error.message || messages.common.errorFallback}
      </p>
      <button type="button" className="mt-4 text-sm underline" onClick={() => reset()}>
        {messages.common.retry}
      </button>
    </main>
  );
}
