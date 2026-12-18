import "server-only";

import { insertRow, type Database } from "@/lib/db";
import { AppError } from "./app-error";
import { LOCALE_KEY, type Locale, parseLocale } from "./i18n/locale";
import { hashPassword } from "./password";
import { requestDb } from "./request-db";
import { slugify } from "./slug";
import { wpNow } from "./wp-date";

export type UserRole = "administrator" | "editor";

export type PublicUser = {
  id: number;
  login: string;
  email: string;
  displayName: string;
  role: UserRole | null;
  registered: string;
};

export type AuthUser = PublicUser & { passwordHash: string };

const ROLE_KEY = "nextpress_role";
const LOGIN_PATTERN = /^[\p{L}\p{N}_.-]{3,60}$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type UserInput = {
  login: string;
  email: string;
  displayName: string;
  role: UserRole;
  password?: string;
};

export async function countUsers() {
  const db = await requestDb();
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM ${db.tables.users}`,
  );
  return Number(rows[0]?.count ?? 0);
}

export async function listUsers() {
  const db = await requestDb();
  const rows = await db.query<{
    ID: number;
    user_login: string;
    user_email: string;
    display_name: string;
    user_registered: string;
    role: string | null;
  }>(
    `SELECT u."ID", u.user_login, u.user_email, u.display_name, u.user_registered, m.meta_value AS role
     FROM ${db.tables.users} u
     LEFT JOIN ${db.tables.usermeta} m ON m.user_id = u."ID" AND m.meta_key = ?
     ORDER BY u."ID" ASC`,
    [ROLE_KEY],
  );
  const seen = new Set<number>();
  const users: PublicUser[] = [];
  for (const row of rows) {
    if (seen.has(row.ID)) continue;
    seen.add(row.ID);
    users.push(mapUser(row));
  }
  return users;
}

export async function getUser(id: number) {
  const db = await requestDb();
  const row = await findUserRow(db, id);
  return row ? mapUser(row) : null;
}

export async function findUserByLogin(login: string) {
  const db = await requestDb();
  const rows = await db.query<UserRow>(
    `SELECT u."ID", u.user_login, u.user_pass, u.user_email, u.display_name, u.user_registered, m.meta_value AS role
     FROM ${db.tables.users} u
     LEFT JOIN ${db.tables.usermeta} m ON m.user_id = u."ID" AND m.meta_key = ?
     WHERE LOWER(u.user_login) = LOWER(?)
     LIMIT 1`,
    [ROLE_KEY, login.trim()],
  );
  const row = rows[0];
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.user_pass ?? "" };
}

export async function createUser(input: UserInput & { password: string }) {
  assertProfile(input);
  assertPassword(input.password);
  const db = await requestDb();
  await assertAvailable(db, input.login, input.email);
  const passwordHash = await hashPassword(input.password);
  const now = wpNow();
  return db.transaction(async (tx) => {
    const id = await insertRow(
      tx,
      `INSERT INTO ${tx.tables.users} (
        user_login, user_pass, user_nicename, user_email, user_url,
        user_registered, user_activation_key, user_status, display_name
      ) VALUES (?, ?, ?, ?, '', ?, '', 0, ?)`,
      [
        input.login.trim(),
        passwordHash,
        nicename(input.login),
        input.email.trim(),
        now,
        input.displayName.trim(),
      ],
    );
    await setRole(tx, id, input.role);
    return id;
  });
}

export async function updateUser(id: number, input: UserInput) {
  assertProfile(input);
  if (input.password) assertPassword(input.password);
  const db = await requestDb();
  const existing = await findUserRow(db, id);
  if (!existing) throw new AppError("user.missing");
  const current = mapUser(existing);
  if (current.role === "administrator" && input.role !== "administrator") {
    if ((await countAdministrators(db)) <= 1) throw new AppError("user.lastAdmin");
  }
  await assertAvailable(db, input.login, input.email, id);
  await db.execute(
    `UPDATE ${db.tables.users}
     SET user_login = ?, user_nicename = ?, user_email = ?, display_name = ?
     WHERE "ID" = ?`,
    [input.login.trim(), nicename(input.login), input.email.trim(), input.displayName.trim(), id],
  );
  if (input.password) {
    await db.execute(`UPDATE ${db.tables.users} SET user_pass = ? WHERE "ID" = ?`, [
      await hashPassword(input.password),
      id,
    ]);
  }
  await setRole(db, id, input.role);
}

export async function deleteUser(id: number, actorId: number) {
  if (id === actorId) throw new AppError("user.selfDelete");
  const db = await requestDb();
  const existing = await findUserRow(db, id);
  if (!existing) throw new AppError("user.missing");
  if (mapUser(existing).role === "administrator" && (await countAdministrators(db)) <= 1) {
    throw new AppError("user.lastAdmin");
  }
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${tx.tables.usermeta} WHERE user_id = ?`, [id]);
    await tx.execute(`DELETE FROM ${tx.tables.users} WHERE "ID" = ?`, [id]);
  });
}

export function parseRole(value: string): UserRole {
  if (value === "administrator" || value === "editor") return value;
  throw new AppError("user.role");
}

type UserRow = {
  ID: number;
  user_login: string;
  user_pass?: string;
  user_email: string;
  display_name: string;
  user_registered: string;
  role: string | null;
};

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.ID,
    login: row.user_login,
    email: row.user_email,
    displayName: row.display_name,
    role: row.role === "administrator" || row.role === "editor" ? row.role : null,
    registered: row.user_registered,
  };
}

async function findUserRow(db: Database, id: number) {
  const rows = await db.query<UserRow>(
    `SELECT u."ID", u.user_login, u.user_email, u.display_name, u.user_registered, m.meta_value AS role
     FROM ${db.tables.users} u
     LEFT JOIN ${db.tables.usermeta} m ON m.user_id = u."ID" AND m.meta_key = ?
     WHERE u."ID" = ?
     LIMIT 1`,
    [ROLE_KEY, id],
  );
  return rows[0] ?? null;
}

async function assertAvailable(db: Database, login: string, email: string, excludeId?: number) {
  const loginRows = await db.query<{ ID: number }>(
    `SELECT "ID" FROM ${db.tables.users} WHERE LOWER(user_login) = LOWER(?) AND "ID" <> ?`,
    [login.trim(), excludeId ?? 0],
  );
  if (loginRows.length > 0) throw new AppError("user.loginTaken");
  const emailRows = await db.query<{ ID: number }>(
    `SELECT "ID" FROM ${db.tables.users} WHERE LOWER(user_email) = LOWER(?) AND "ID" <> ?`,
    [email.trim(), excludeId ?? 0],
  );
  if (emailRows.length > 0) throw new AppError("user.emailTaken");
}

async function countAdministrators(db: Database) {
  const rows = await db.query<{ count: number }>(
    `SELECT COUNT(DISTINCT user_id) AS count FROM ${db.tables.usermeta} WHERE meta_key = ? AND meta_value = ?`,
    [ROLE_KEY, "administrator"],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function getUserLocale(userId: number) {
  const db = await requestDb();
  const rows = await db.query<{ meta_value: string | null }>(
    `SELECT meta_value FROM ${db.tables.usermeta} WHERE user_id = ? AND meta_key = ? LIMIT 1`,
    [userId, LOCALE_KEY],
  );
  return parseLocale(rows[0]?.meta_value);
}

export async function setUserLocale(userId: number, locale: Locale) {
  const db = await requestDb();
  await db.execute(`DELETE FROM ${db.tables.usermeta} WHERE user_id = ? AND meta_key = ?`, [
    userId,
    LOCALE_KEY,
  ]);
  await db.execute(
    `INSERT INTO ${db.tables.usermeta} (user_id, meta_key, meta_value) VALUES (?, ?, ?)`,
    [userId, LOCALE_KEY, locale],
  );
}

async function setRole(db: Database, userId: number, role: UserRole) {
  await db.execute(`DELETE FROM ${db.tables.usermeta} WHERE user_id = ? AND meta_key = ?`, [
    userId,
    ROLE_KEY,
  ]);
  await db.execute(
    `INSERT INTO ${db.tables.usermeta} (user_id, meta_key, meta_value) VALUES (?, ?, ?)`,
    [userId, ROLE_KEY, role],
  );
}

function assertProfile(input: UserInput) {
  const login = input.login.trim();
  const email = input.email.trim();
  const displayName = input.displayName.trim();
  if (!LOGIN_PATTERN.test(login)) {
    throw new AppError("user.login");
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 100) throw new AppError("user.email");
  if (!displayName || displayName.length > 250) {
    throw new AppError("user.displayName");
  }
}

function assertPassword(password: string) {
  if (password.length < 8 || password.length > 200) throw new AppError("user.password");
}

function nicename(login: string) {
  return slugify(login).slice(0, 50) || "user";
}
