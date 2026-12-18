"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { useMessages } from "./i18n";
import { noticeError, primaryButton } from "./styles";

export function ActionForm({
  action,
  children,
  submitLabel,
  encType,
  wideSubmit = false,
  className = "grid max-w-3xl gap-4",
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel: string;
  encType?: "multipart/form-data";
  wideSubmit?: boolean;
  className?: string;
}) {
  const messages = useMessages();
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} encType={encType} className={className}>
      {state?.error ? <p className={noticeError}>{state.error}</p> : null}
      {children}
      <button
        type="submit"
        className={`${primaryButton} ${wideSubmit ? "w-full" : "w-fit"}`}
        disabled={pending}
      >
        {pending ? messages.common.submitting : submitLabel}
      </button>
    </form>
  );
}
