import { getAdminMessages } from "./i18n/admin";
import { errorText } from "./i18n/messages";
import { AppError } from "./app-error";

export type ActionState = { error: string } | null;

export async function runAction(fn: () => Promise<void>): Promise<ActionState> {
  try {
    await fn();
    return null;
  } catch (error) {
    if (error instanceof AppError) {
      return { error: errorText(await getAdminMessages(), error.code) };
    }
    throw error;
  }
}
