import { NextResponse } from "next/server";
import { errorText, getMessages } from "@/lib/i18n/messages";
import { DEFAULT_LOCALE } from "@/lib/i18n/locale";
import { AppError } from "@/lib/app-error";
import { restError, restSession } from "@/lib/rest";
import { getSession, login, logout } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  const messages = getMessages(session?.locale ?? DEFAULT_LOCALE);
  if (!session) return restError("rest_not_logged_in", messages.rest.unauthorized, 401);
  return NextResponse.json(restSession(session));
}

export async function POST(request: Request) {
  const messages = getMessages(DEFAULT_LOCALE);
  const body = (await request.json().catch(() => null)) as {
    login?: unknown;
    password?: unknown;
  } | null;
  const loginName = typeof body?.login === "string" ? body.login : "";
  const password = typeof body?.password === "string" ? body.password : "";
  try {
    const user = await login(loginName, password);
    return NextResponse.json(restSession(user));
  } catch (error) {
    if (
      error instanceof AppError &&
      (error.code === "auth.required" || error.code === "auth.invalid")
    ) {
      const status = error.code === "auth.required" ? 400 : 401;
      return restError(error.code, errorText(messages, error.code), status);
    }
    throw error;
  }
}

export async function DELETE() {
  await logout();
  return new NextResponse(null, { status: 204 });
}
