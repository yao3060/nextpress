"use client";

import { useMessages } from "./i18n";

export function DeleteForm({
  action,
  label,
  confirmLabel,
  compact = false,
  className,
}: {
  action: () => void | Promise<void>;
  label?: string;
  confirmLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  const messages = useMessages();
  return (
    <form action={action} className={className ?? (compact ? "inline" : "mt-8")}>
      <button
        type="submit"
        className={`${compact ? "ml-3" : ""} text-[13px] text-wp-danger hover:underline`}
        onClick={(event) => {
          if (!window.confirm(confirmLabel ?? messages.common.confirmDelete)) {
            event.preventDefault();
          }
        }}
      >
        {label ?? messages.common.delete}
      </button>
    </form>
  );
}
