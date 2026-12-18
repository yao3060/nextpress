import "server-only";

import { cache } from "react";
import { getSession } from "@/lib/session";
import { DEFAULT_LOCALE } from "./locale";
import { getMessages } from "./messages";

export const getAdminMessages = cache(async () => {
  const session = await getSession();
  return getMessages(session?.locale ?? DEFAULT_LOCALE);
});
