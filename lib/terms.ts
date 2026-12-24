import "server-only";

import { insertRow } from "@/lib/db";
import type { Database } from "@/lib/db/sql";
import { AppError } from "./app-error";
import { readOption, writeOption } from "./options";
import { requestDb } from "./request-db";
import { canonicalSlug, slugVariants, slugify } from "./slug";

export type Taxonomy = "category" | "post_tag";

export type TermItem = {
  taxonomyId: number;
  termId: number;
  name: string;
  slug: string;
  description: string;
  parentId: number;
  count: number;
};

export type PostTermSelection = {
  categoryIds: number[];
  tagNames: string;
};

export type PostTermLink = {
  name: string;
  slug: string;
};

export type PostTermNames = {
  categories: PostTermLink[];
  tags: PostTermLink[];
};

const DEFAULT_SLUG = "uncategorized";
const DEFAULT_NAME = "未分类";

type TermRow = {
  taxonomyid: number;
  termid: number;
  name: string;
  slug: string;
  description: string;
  parentid: number;
  count: number;
};

type TermInput = {
  taxonomy: Taxonomy;
  name: string;
  slug?: string;
  description?: string;
  parentId?: number;
};

export async function listTerms(taxonomy: Taxonomy) {
  const db = await requestDb();
  const defaultTermId = taxonomy === "category" ? await ensureDefaultCategory(db) : null;
  return { terms: await queryTerms(db, taxonomy), defaultTermId };
}

export async function getPostTerms(postId: number): Promise<PostTermSelection> {
  const grouped = await listTermsByPostIds([postId]);
  const names = grouped.get(postId) ?? { categories: [], tags: [] };
  const db = await requestDb();
  const rows = await db.query<{ taxonomyid: number; taxonomy: string }>(
    `SELECT tt.term_taxonomy_id AS taxonomyid, tt.taxonomy AS taxonomy
     FROM ${db.tables.termRelationships} r
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_taxonomy_id = r.term_taxonomy_id
     WHERE r.object_id = ? AND tt.taxonomy = 'category'`,
    [postId],
  );
  return {
    categoryIds: rows.map((row) => Number(row.taxonomyid)),
    tagNames: names.tags.map((tag) => tag.name).join(", "),
  };
}

export async function listTermsByPostIds(postIds: number[]) {
  const grouped = new Map<number, PostTermNames>();
  if (postIds.length === 0) return grouped;
  const db = await requestDb();
  const placeholders = postIds.map(() => "?").join(", ");
  const rows = await db.query<{ postid: number; taxonomy: string; name: string; slug: string }>(
    `SELECT r.object_id AS postid, tt.taxonomy AS taxonomy, t.name AS name, t.slug AS slug
     FROM ${db.tables.termRelationships} r
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_taxonomy_id = r.term_taxonomy_id
     JOIN ${db.tables.terms} t ON t.term_id = tt.term_id
     WHERE r.object_id IN (${placeholders}) AND tt.taxonomy IN ('category', 'post_tag')
     ORDER BY t.name`,
    postIds,
  );
  for (const row of rows) {
    const entry = grouped.get(Number(row.postid)) ?? { categories: [], tags: [] };
    const link = { name: row.name, slug: row.slug };
    if (row.taxonomy === "category") entry.categories.push(link);
    if (row.taxonomy === "post_tag") entry.tags.push(link);
    grouped.set(Number(row.postid), entry);
  }
  return grouped;
}

export async function getTerm(taxonomy: Taxonomy, taxonomyId: number) {
  const db = await requestDb();
  const terms = await queryTerms(db, taxonomy);
  return terms.find((term) => term.taxonomyId === taxonomyId) ?? null;
}

export async function findTermBySlug(taxonomy: Taxonomy, rawSlug: string) {
  const slug = canonicalSlug(rawSlug);
  const variants = slugVariants(slug);
  if (variants.length === 0) return null;
  const db = await requestDb();
  const placeholders = variants.map(() => "?").join(", ");
  const rows = await db.query<TermRow>(
    `SELECT tt.term_taxonomy_id AS taxonomyid, t.term_id AS termid, t.name AS name, t.slug AS slug,
            tt.description AS description, tt.parent AS parentid, tt.count AS count
     FROM ${db.tables.termTaxonomy} tt
     JOIN ${db.tables.terms} t ON t.term_id = tt.term_id
     WHERE tt.taxonomy = ? AND t.slug IN (${placeholders})
     LIMIT 1`,
    [taxonomy, ...variants],
  );
  if (rows[0]) return normalizeTerm(rows[0]);
  const all = await db.query<TermRow>(
    `SELECT tt.term_taxonomy_id AS taxonomyid, t.term_id AS termid, t.name AS name, t.slug AS slug,
            tt.description AS description, tt.parent AS parentid, tt.count AS count
     FROM ${db.tables.termTaxonomy} tt
     JOIN ${db.tables.terms} t ON t.term_id = tt.term_id
     WHERE tt.taxonomy = ?`,
    [taxonomy],
  );
  const match = all.find((row) => canonicalSlug(row.slug) === slug);
  return match ? normalizeTerm(match) : null;
}

export async function createTerm(input: TermInput) {
  const db = await requestDb();
  return db.transaction((tx) => createTermOn(tx, input));
}

export async function updateTerm(taxonomyId: number, input: TermInput) {
  const db = await requestDb();
  const current = await findTaxonomy(db, taxonomyId);
  if (!current || current.taxonomy !== input.taxonomy) throw new AppError("term.missing");
  const name = cleanName(input.name);
  const description = cleanDescription(input.description);
  const parentId =
    input.taxonomy === "category" ? await validParent(db, input.parentId ?? 0, current.termId) : 0;
  const slug = await resolveSlug(db, input.taxonomy, input.slug, name, current.termId);
  await db.transaction(async (tx) => {
    await tx.execute(`UPDATE ${tx.tables.terms} SET name = ?, slug = ? WHERE term_id = ?`, [
      name,
      slug,
      current.termId,
    ]);
    await tx.execute(
      `UPDATE ${tx.tables.termTaxonomy} SET description = ?, parent = ? WHERE term_taxonomy_id = ?`,
      [description, parentId, taxonomyId],
    );
  });
}

export async function deleteTerm(taxonomyId: number) {
  const db = await requestDb();
  const term = await findTaxonomy(db, taxonomyId);
  if (!term) throw new AppError("term.missing");
  if (term.taxonomy === "category") {
    const defaultTermId = Number(await readOption("default_category"));
    if (term.termId === defaultTermId) throw new AppError("term.default");
  }
  await db.transaction(async (tx) => {
    if (term.taxonomy === "category") {
      await tx.execute(
        `UPDATE ${tx.tables.termTaxonomy} SET parent = ? WHERE taxonomy = 'category' AND parent = ?`,
        [term.parentId, term.termId],
      );
    }
    await tx.execute(`DELETE FROM ${tx.tables.termRelationships} WHERE term_taxonomy_id = ?`, [
      taxonomyId,
    ]);
    await tx.execute(`DELETE FROM ${tx.tables.termTaxonomy} WHERE term_taxonomy_id = ?`, [
      taxonomyId,
    ]);
    const stillUsed = await tx.query<{ term_id: number }>(
      `SELECT term_id FROM ${tx.tables.termTaxonomy} WHERE term_id = ?`,
      [term.termId],
    );
    if (stillUsed.length === 0) {
      await tx.execute(`DELETE FROM ${tx.tables.terms} WHERE term_id = ?`, [term.termId]);
    }
  });
}

export async function setPostTerms(
  postId: number,
  input: {
    categoryIds: number[];
    tags: string;
  },
) {
  const db = await requestDb();
  await db.transaction(async (tx) => {
    const defaultTermId = await ensureDefaultCategory(tx);
    const categories = await queryTerms(tx, "category");
    const selected = new Set<number>();
    for (const id of input.categoryIds) {
      if (!categories.some((term) => term.taxonomyId === id)) throw new AppError("term.missing");
      selected.add(id);
    }
    if (selected.size === 0) {
      const fallback = categories.find((term) => term.termId === defaultTermId);
      if (fallback) selected.add(fallback.taxonomyId);
    }
    const tagIds = await resolveTags(tx, parseTagNames(input.tags));
    await replaceTerms(tx, postId, [...selected, ...tagIds]);
  });
}

export async function removeObjectTerms(db: Database, objectId: number) {
  const rows = await db.query<{ taxonomyid: number }>(
    `SELECT term_taxonomy_id AS taxonomyid FROM ${db.tables.termRelationships} WHERE object_id = ?`,
    [objectId],
  );
  await db.execute(`DELETE FROM ${db.tables.termRelationships} WHERE object_id = ?`, [objectId]);
  await recount(
    db,
    rows.map((row) => Number(row.taxonomyid)),
  );
}

export function flattenTerms(terms: TermItem[]) {
  const byParent = new Map<number, TermItem[]>();
  for (const term of terms) {
    const list = byParent.get(term.parentId) ?? [];
    list.push(term);
    byParent.set(term.parentId, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  }
  const flat: { term: TermItem; depth: number }[] = [];
  const seen = new Set<number>();
  const walk = (parentId: number, depth: number) => {
    for (const term of byParent.get(parentId) ?? []) {
      if (seen.has(term.termId)) continue;
      seen.add(term.termId);
      flat.push({ term, depth });
      walk(term.termId, depth + 1);
    }
  };
  walk(0, 0);
  for (const term of terms) {
    if (!seen.has(term.termId)) flat.push({ term, depth: 0 });
  }
  return flat;
}

async function queryTerms(db: Database, taxonomy: Taxonomy) {
  const rows = await db.query<TermRow>(
    `SELECT tt.term_taxonomy_id AS taxonomyid, t.term_id AS termid, t.name AS name, t.slug AS slug,
            tt.description AS description, tt.parent AS parentid, tt.count AS count
     FROM ${db.tables.termTaxonomy} tt
     JOIN ${db.tables.terms} t ON t.term_id = tt.term_id
     WHERE tt.taxonomy = ?
     ORDER BY t.name`,
    [taxonomy],
  );
  return rows.map(normalizeTerm);
}

async function ensureDefaultCategory(db: Database) {
  const existing = await db.query<{ termid: number }>(
    `SELECT t.term_id AS termid
     FROM ${db.tables.terms} t
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
     WHERE tt.taxonomy = 'category' AND t.slug = ?`,
    [DEFAULT_SLUG],
  );
  const termId = existing[0] ? Number(existing[0].termid) : (await createDefault(db)).termId;
  const stored = Number(await readOption("default_category"));
  if (stored !== termId) await writeOption("default_category", String(termId));
  return termId;
}

async function createDefault(db: Database) {
  return createTermOn(db, {
    taxonomy: "category",
    name: DEFAULT_NAME,
    parentId: 0,
    slug: DEFAULT_SLUG,
  });
}

async function createTermOn(db: Database, input: TermInput) {
  const name = cleanName(input.name);
  const description = cleanDescription(input.description);
  const parentId = input.taxonomy === "category" ? await validParent(db, input.parentId ?? 0) : 0;
  const slug = await resolveSlug(db, input.taxonomy, input.slug, name);
  const termId = await insertRow(
    db,
    `INSERT INTO ${db.tables.terms} (name, slug, term_group) VALUES (?, ?, 0)`,
    [name, slug],
    "term_id",
  );
  const taxonomyId = await insertRow(
    db,
    `INSERT INTO ${db.tables.termTaxonomy} (term_id, taxonomy, description, parent, count) VALUES (?, ?, ?, ?, 0)`,
    [termId, input.taxonomy, description, parentId],
    "term_taxonomy_id",
  );
  return { taxonomyId, termId, name, slug, description, parentId, count: 0 };
}

function cleanName(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name || name.length > 200) throw new AppError("term.name");
  return name;
}

function cleanDescription(value: string | undefined) {
  const description = (value ?? "").trim();
  if (description.length > 10000) throw new AppError("term.description");
  return description;
}

async function resolveSlug(
  db: Database,
  taxonomy: Taxonomy,
  requested: string | undefined,
  name: string,
  exceptTermId = 0,
) {
  const explicit = requested?.trim() ?? "";
  if (!explicit) {
    const slug = await uniqueSlug(db, taxonomy, slugify(name), exceptTermId);
    if (!slug) throw new AppError("term.slug");
    return slug;
  }
  const slug = slugify(explicit);
  if (!slug) throw new AppError("term.slug");
  await assertSlugFree(db, taxonomy, slug, exceptTermId);
  return slug;
}

async function validParent(db: Database, parentId: number, selfTermId = 0) {
  if (!Number.isInteger(parentId) || parentId < 0) throw new AppError("term.parent");
  if (parentId === 0) return 0;
  if (selfTermId && parentId === selfTermId) throw new AppError("term.parent");
  let current = parentId;
  const seen = new Set<number>();
  while (current !== 0) {
    if (seen.has(current)) throw new AppError("term.parent");
    seen.add(current);
    const rows = await db.query<{ termid: number; parentid: number }>(
      `SELECT t.term_id AS termid, tt.parent AS parentid
       FROM ${db.tables.terms} t
       JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
       WHERE tt.taxonomy = 'category' AND t.term_id = ?`,
      [current],
    );
    const row = rows[0];
    if (!row) throw new AppError("term.parent");
    current = Number(row.parentid);
    if (selfTermId && current === selfTermId) throw new AppError("term.parent");
  }
  return parentId;
}

async function uniqueSlug(db: Database, taxonomy: Taxonomy, base: string, exceptTermId = 0) {
  if (!base) return "";
  let candidate = base.slice(0, 200);
  for (let attempt = 2; attempt < 50; attempt += 1) {
    const rows = await db.query<{ slug: string }>(
      `SELECT t.slug AS slug
       FROM ${db.tables.terms} t
       JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
       WHERE tt.taxonomy = ? AND t.slug = ? AND t.term_id <> ?`,
      [taxonomy, candidate, exceptTermId],
    );
    if (rows.length === 0) return candidate;
    candidate = `${base}-${attempt}`.slice(0, 200);
  }
  return "";
}

async function assertSlugFree(db: Database, taxonomy: Taxonomy, slug: string, exceptTermId = 0) {
  const rows = await db.query<{ termid: number }>(
    `SELECT t.term_id AS termid
     FROM ${db.tables.terms} t
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_id = t.term_id
     WHERE tt.taxonomy = ? AND t.slug = ? AND t.term_id <> ?`,
    [taxonomy, slug, exceptTermId],
  );
  if (rows.length > 0) throw new AppError("term.slug");
}

function parseTagNames(value: string) {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const part of value.split(/[,，]/)) {
    const name = part.trim().replace(/\s+/g, " ");
    if (!name) continue;
    if (name.length > 200) throw new AppError("term.name");
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

async function resolveTags(db: Database, names: string[]) {
  if (names.length === 0) return [];
  const existing = await queryTerms(db, "post_tag");
  const ids: number[] = [];
  for (const name of names) {
    const slug = slugify(name);
    const found = existing.find(
      (term) => term.slug === slug || term.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    if (found) {
      ids.push(found.taxonomyId);
      continue;
    }
    const created = await createTermOn(db, { taxonomy: "post_tag", name });
    existing.push(created);
    ids.push(created.taxonomyId);
  }
  return ids;
}

async function replaceTerms(db: Database, postId: number, taxonomyIds: number[]) {
  const current = await db.query<{ taxonomyid: number }>(
    `SELECT r.term_taxonomy_id AS taxonomyid
     FROM ${db.tables.termRelationships} r
     JOIN ${db.tables.termTaxonomy} tt ON tt.term_taxonomy_id = r.term_taxonomy_id
     WHERE r.object_id = ? AND tt.taxonomy IN ('category', 'post_tag')`,
    [postId],
  );
  await db.execute(
    `DELETE FROM ${db.tables.termRelationships}
     WHERE object_id = ? AND term_taxonomy_id IN (
       SELECT term_taxonomy_id FROM ${db.tables.termTaxonomy} WHERE taxonomy IN ('category', 'post_tag')
     )`,
    [postId],
  );
  for (const taxonomyId of new Set(taxonomyIds)) {
    await db.execute(
      `INSERT INTO ${db.tables.termRelationships} (object_id, term_taxonomy_id, term_order) VALUES (?, ?, 0)`,
      [postId, taxonomyId],
    );
  }
  await recount(db, [...current.map((row) => Number(row.taxonomyid)), ...taxonomyIds]);
}

async function recount(db: Database, taxonomyIds: number[]) {
  for (const taxonomyId of new Set(taxonomyIds)) {
    await db.execute(
      `UPDATE ${db.tables.termTaxonomy}
       SET count = (SELECT COUNT(*) FROM ${db.tables.termRelationships} WHERE term_taxonomy_id = ?)
       WHERE term_taxonomy_id = ?`,
      [taxonomyId, taxonomyId],
    );
  }
}

async function findTaxonomy(db: Database, taxonomyId: number) {
  const rows = await db.query<{
    taxonomyid: number;
    termid: number;
    taxonomy: Taxonomy;
    parentid: number;
  }>(
    `SELECT term_taxonomy_id AS taxonomyid, term_id AS termid, taxonomy AS taxonomy, parent AS parentid
     FROM ${db.tables.termTaxonomy}
     WHERE term_taxonomy_id = ? AND taxonomy IN ('category', 'post_tag')`,
    [taxonomyId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    taxonomyId: Number(row.taxonomyid),
    termId: Number(row.termid),
    taxonomy: row.taxonomy,
    parentId: Number(row.parentid),
  };
}

function normalizeTerm(row: TermRow): TermItem {
  return {
    taxonomyId: Number(row.taxonomyid),
    termId: Number(row.termid),
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    parentId: Number(row.parentid),
    count: Number(row.count),
  };
}
