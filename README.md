# Nextpress

用 Next.js 重做无插件 WordPress 站点的前台和后台，直接读写 WordPress 单站点核心表。开发用 SQLite，生产用 Postgres 或 Neon。

开发说明、已实现功能和菜单等待做项见 [docs/开发文档.md](docs/开发文档.md)。编码约定在 [AGENTS.md](AGENTS.md) 和 `.cursor/rules/`。

```bash
npm install
npm run dev
```

打开 http://localhost:3000 。首次使用先访问 http://localhost:3000/admin/setup 创建管理员。生产环境设置 `DATABASE_URL` 后执行 `npm run db:migrate`。
