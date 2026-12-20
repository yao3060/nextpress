import Link from "next/link";
import { buildMenuTree, getPrimaryMenuItems, type MenuTreeNode } from "@/lib/menus";
import { getSiteSettings } from "@/lib/options";

export async function SiteHeader() {
  const [settings, items] = await Promise.all([getSiteSettings(), getPrimaryMenuItems()]);
  const tree = buildMenuTree(items);
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="h-8 w-auto max-w-40 object-contain" />
          ) : null}
          <span className="truncate">{settings.blogname}</span>
        </Link>
        {tree.length ? (
          <nav aria-label="主菜单" className="hidden min-w-0 sm:block">
            <MenuTree nodes={tree} />
          </nav>
        ) : null}
        <Link href="/admin" className="shrink-0 text-sm text-zinc-500 hover:text-zinc-900">
          后台
        </Link>
      </div>
    </header>
  );
}

function MenuTree({ nodes, depth = 0 }: { nodes: MenuTreeNode[]; depth?: number }) {
  return (
    <ul
      className={
        depth === 0
          ? "flex items-center gap-4 text-sm"
          : "absolute top-full left-0 z-50 hidden min-w-44 flex-col gap-1 rounded-md border border-zinc-200 bg-white p-1 text-sm shadow-lg group-hover:block group-focus-within:block dark:border-zinc-800 dark:bg-zinc-900"
      }
    >
      {nodes.map((node) => (
        <li key={node.id} className="group relative">
          <MenuLink node={node} />
          {node.children.length ? <MenuTree nodes={node.children} depth={depth + 1} /> : null}
        </li>
      ))}
    </ul>
  );
}

function MenuLink({ node }: { node: MenuTreeNode }) {
  if (!node.href) return <span className="cursor-default text-zinc-400">{node.label}</span>;
  const target = node.target === "_blank" ? "_blank" : undefined;
  const rel = target ? "noopener noreferrer" : undefined;
  const className = "block rounded px-1 py-0.5 hover:text-zinc-900 dark:hover:text-zinc-100";
  if (/^https?:\/\//i.test(node.href)) {
    return (
      <a href={node.href} target={target} rel={rel} className={className}>
        {node.label}
      </a>
    );
  }
  return (
    <Link href={node.href} target={target} rel={rel} className={className}>
      {node.label}
    </Link>
  );
}
