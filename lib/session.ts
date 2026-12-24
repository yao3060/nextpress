import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getEnv } from "@/lib/env";
import { getContent, type ContentType } from "./content";
import { AppError } from "./app-error";
import { hashPassword, verifyPassword } from "./password";
import type { Locale } from "./i18n/locale";
import { effectiveCapabilities, getRoles, userCan, type CapabilityContext } from "./roles";
import { findUserByLogin, getUser, getUserLocale, type PublicUser, type UserRole } from "./users";

export const SESSION_COOKIE = "nextpress_session";
const MAX_AGE = 60 * 60 * 24 * 14;

export type SessionUser = Omit<PublicUser, "capabilities"> & {
  role: UserRole;
  /** Effective WordPress capability list (roles + direct caps). */
  capabilities: string[];
  locale: Locale;
};

export const getSession = cache(async (): Promise<SessionUser | null> => {
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verify(token, Date.now());
  if (!payload) return null;
  const found = await getUser(payload.id);
  if (!found) return null;
  const caps = await resolveCapabilities(found.roles, found.capabilities);
  if (!caps.has("read")) return null;
  return {
    ...found,
    role: found.role ?? "",
    capabilities: [...caps].sort(),
    locale: await getUserLocale(found.id),
  };
});

export async function login(loginName: string, password: string): Promise<SessionUser> {
  const name = loginName.trim();
  if (!name || !password) throw new AppError("auth.required");
  const user = await findUserByLogin(name);
  const caps = user ? await resolveCapabilities(user.roles, user.capabilities) : new Set<string>();
  if (!user || !caps.has("read")) {
    await hashPassword(password);
    throw new AppError("auth.invalid");
  }
  const matches = await verifyPassword(password, user.passwordHash);
  if (!matches) throw new AppError("auth.invalid");
  await startSession(user.id);
  return {
    id: user.id,
    login: user.login,
    email: user.email,
    displayName: user.displayName,
    role: user.role ?? "",
    roles: user.roles,
    capabilities: [...caps].sort(),
    registered: user.registered,
    locale: await getUserLocale(user.id),
  };
}

export async function startSession(userId: number) {
  await connection();
  const exp = Date.now() + MAX_AGE * 1000;
  const body = Buffer.from(JSON.stringify({ id: userId, exp })).toString("base64url");
  const token = `${body}.${sign(body)}`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv().nodeEnv === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function requireUser() {
  const user = await getSession();
  if (!user) redirect("/admin/login");
  return user;
}

/** WordPress current_user_can() equivalent for the signed-in session. */
export function can(
  user: SessionUser,
  capability: string,
  context?: Omit<CapabilityContext, "userId">,
): boolean {
  return userCan(new Set(user.capabilities), capability, { ...context, userId: user.id });
}

export async function requireCapability(
  capability: string,
  context?: Omit<CapabilityContext, "userId">,
) {
  const user = await requireUser();
  if (!can(user, capability, context)) redirect("/admin");
  return user;
}

/** WordPress map_meta_cap() check for a specific post or page. */
export async function requirePostCapability(
  capability: "edit_post" | "delete_post" | "publish_post",
  type: ContentType,
  id: number,
) {
  const user = await requireUser();
  const post = await getContent(id, type);
  if (
    !post ||
    !can(user, capability, { post: { authorId: post.authorId, status: post.status, type } })
  ) {
    redirect("/admin");
  }
  return user;
}

/** Backward-compatible alias: WordPress "manage_options" is the administrator capability. */
export async function requireAdmin() {
  return requireCapability("manage_options");
}

async function resolveCapabilities(roles: string[], directCaps: Record<string, boolean>) {
  return effectiveCapabilities(roles, directCaps, await getRoles());
}

function sign(body: string) {
  return createHmac("sha256", authSecret()).update(body).digest("base64url");
}

function verify(token: string, now: number) {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = sign(body);
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      id?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.id !== "number" || !Number.isInteger(parsed.id) || parsed.id <= 0)
      return null;
    if (typeof parsed.exp !== "number" || parsed.exp < now) return null;
    return { id: parsed.id };
  } catch {
    return null;
  }
}

function authSecret() {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;
  if (getEnv().nodeEnv === "production") {
    throw new AppError("auth.secret");
  }
  return "nextpress-dev-auth-secret";
}
