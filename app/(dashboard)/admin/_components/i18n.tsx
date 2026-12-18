"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locale";
import { zhCN, type Messages } from "@/lib/i18n/messages";

const I18nContext = createContext<Messages>(zhCN);
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider({
  messages,
  locale = DEFAULT_LOCALE,
  children,
}: {
  messages: Messages;
  locale?: Locale;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={locale}>
      <I18nContext.Provider value={messages}>{children}</I18nContext.Provider>
    </LocaleContext.Provider>
  );
}

export function useMessages() {
  return useContext(I18nContext);
}

export function useLocale() {
  return useContext(LocaleContext);
}
