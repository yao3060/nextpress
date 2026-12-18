"use client";

export function LogoutButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="hover:text-wp-highlight"
      onClick={async () => {
        await fetch("/api/core/v1/session", { method: "DELETE" });
        window.location.assign("/admin/login");
      }}
    >
      {label}
    </button>
  );
}
