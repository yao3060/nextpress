<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Nextpress

WordPress 式的 Next.js 16 应用。编码约定在 `.cursor/rules/`。

- App Router、React 19、Tailwind CSS 4。格式化用 Biome，检查用 ESLint。
- 数据表按 WordPress 单站点核心表，默认前缀 `wp_`。开发用 SQLite（`file:./data/nextpress.sqlite`），生产用 Postgres 或 Neon。
- 对象缓存优先 Redis，连不上时用进程内 LRU。
- 服务端入口：`@/lib/db`、`@/lib/cache`。
