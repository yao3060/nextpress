import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.dirname(require.resolve("tinymce/package.json"));
const target = path.join(root, "public", "tinymce");

rmSync(target, { recursive: true, force: true });
mkdirSync(path.dirname(target), { recursive: true });
cpSync(source, target, { recursive: true });
cpSync(path.join(root, "scripts", "tinymce-langs"), path.join(target, "langs"), {
  recursive: true,
});
