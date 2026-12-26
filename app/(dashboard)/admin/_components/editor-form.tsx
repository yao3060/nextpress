"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { useMessages } from "./i18n";
import { MetaBox } from "./page-header";
import { noticeError, primaryButton, secondaryButton } from "./styles";

export function EditorForm({
  action,
  submitLabel,
  publishTitle,
  top,
  main,
  publishFields,
  extra,
  deleteUrl,
  listHref,
  previewHref,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  publishTitle: string;
  top?: React.ReactNode;
  main: React.ReactNode;
  publishFields: React.ReactNode;
  extra?: React.ReactNode;
  deleteUrl?: string;
  listHref?: string;
  previewHref?: string;
}) {
  const messages = useMessages();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function remove() {
    if (!deleteUrl || !listHref || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(deleteUrl, { method: "DELETE" });
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        setDeleteError(body?.message || messages.common.errorFallback);
        setConfirming(false);
        setDeleting(false);
        return;
      }
      router.push(listHref);
      router.refresh();
    } catch {
      setDeleteError(messages.common.errorFallback);
      setConfirming(false);
      setDeleting(false);
    }
  }

  return (
    <form action={formAction} className="contents">
      {top ? <div className="min-w-0 lg:col-span-2">{top}</div> : null}
      <div className="grid min-w-0 gap-4 *:min-w-0 lg:col-start-1">
        {state?.error ? <p className={noticeError}>{state.error}</p> : null}
        {main}
      </div>
      <aside className="grid content-start gap-4 lg:col-start-2">
        <MetaBox title={publishTitle}>
          {publishFields}
          {deleteError ? <p className="text-[13px] text-wp-danger">{deleteError}</p> : null}
          <div className="flex items-center justify-between gap-3 border-t border-wp-border pt-3">
            {deleteUrl ? (
              <button
                type="button"
                className="text-[13px] text-wp-danger hover:underline"
                onClick={() => setConfirming(true)}
              >
                {messages.common.delete}
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              {previewHref ? (
                <a
                  href={previewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondaryButton}
                >
                  {messages.content.preview}
                </a>
              ) : null}
              <button type="submit" className={`${primaryButton} w-fit`} disabled={pending}>
                {pending ? messages.common.submitting : submitLabel}
              </button>
            </div>
          </div>
        </MetaBox>
        {extra}
        {confirming ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="presentation"
            onClick={() => {
              if (!deleting) setConfirming(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-confirm-title"
              className="w-full max-w-sm border border-wp-border bg-white p-5 text-wp-ink shadow-lg"
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !deleting) setConfirming(false);
              }}
            >
              <p id="delete-confirm-title">{messages.common.confirmDelete}</p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={deleting}
                  onClick={() => setConfirming(false)}
                >
                  {messages.common.cancel}
                </button>
                <button
                  type="button"
                  className={primaryButton}
                  disabled={deleting}
                  onClick={remove}
                >
                  {deleting ? messages.common.submitting : messages.common.delete}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </aside>
    </form>
  );
}
