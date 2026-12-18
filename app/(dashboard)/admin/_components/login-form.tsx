"use client";

import { useState } from "react";
import { zhCN } from "@/lib/i18n/messages";
import { TextField } from "./fields";
import { noticeError, primaryButton } from "./styles";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/core/v1/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: data.get("login"),
          password: data.get("password"),
        }),
      });
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        setError(body?.message || zhCN.common.errorFallback);
        setPending(false);
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError(zhCN.common.errorFallback);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-4">
      {error ? <p className={noticeError}>{error}</p> : null}
      <TextField label={zhCN.login.username} name="login" required autoComplete="username" />
      <TextField
        label={zhCN.login.password}
        name="password"
        type="password"
        required
        autoComplete="current-password"
      />
      <button type="submit" className={`${primaryButton} w-full`} disabled={pending}>
        {pending ? zhCN.common.submitting : zhCN.login.submit}
      </button>
    </form>
  );
}
