"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({
  href,
  children,
  active,
  nested = false,
  icon,
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  nested?: boolean;
  icon?: MenuIconName;
}) {
  const pathname = usePathname();
  const current = active ?? (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 py-2 ${nested ? "px-3 pl-9" : "px-2"} ${
        current
          ? nested
            ? "font-medium text-white"
            : "bg-wp-blue text-white"
          : nested
            ? "text-wp-subtext hover:text-wp-highlight"
            : "text-wp-menu hover:bg-wp-submenu hover:text-wp-highlight"
      }`}
      aria-current={current ? "page" : undefined}
    >
      {icon ? <MenuIcon name={icon} /> : null}
      <span className="truncate">{children}</span>
    </Link>
  );
}

export function PostsMenu({
  posts,
  categories,
  tags,
  showTerms = true,
}: {
  posts: string;
  categories: string;
  tags: string;
  showTerms?: boolean;
}) {
  const pathname = usePathname();
  const section =
    pathname.startsWith("/admin/posts") ||
    pathname.startsWith("/admin/categories") ||
    pathname.startsWith("/admin/tags");
  return (
    <div className="group/posts relative">
      <NavLink href="/admin/posts" active={section} icon="posts">
        {posts}
      </NavLink>
      {showTerms ? (
        <div
          className={
            section
              ? "bg-wp-submenu py-1"
              : "absolute top-0 left-full z-40 hidden w-40 bg-wp-submenu py-1 shadow-[0_3px_5px_rgba(0,0,0,0.2)] group-hover/posts:block group-focus-within/posts:block"
          }
        >
          <NavLink href="/admin/categories" nested>
            {categories}
          </NavLink>
          <NavLink href="/admin/tags" nested>
            {tags}
          </NavLink>
        </div>
      ) : null}
    </div>
  );
}

export function UsersMenu({
  users,
  allUsers,
  roles,
}: {
  users: string;
  allUsers: string;
  roles: string;
}) {
  const pathname = usePathname();
  const section = pathname.startsWith("/admin/users") || pathname.startsWith("/admin/roles");
  return (
    <div className="group/users relative">
      <NavLink href="/admin/users" active={section} icon="users">
        {users}
      </NavLink>
      <div
        className={
          section
            ? "bg-wp-submenu py-1"
            : "absolute top-0 left-full z-40 hidden w-40 bg-wp-submenu py-1 shadow-[0_3px_5px_rgba(0,0,0,0.2)] group-hover/users:block group-focus-within/users:block"
        }
      >
        <NavLink href="/admin/users" nested>
          {allUsers}
        </NavLink>
        <NavLink href="/admin/roles" nested>
          {roles}
        </NavLink>
      </div>
    </div>
  );
}

export function AppearanceMenu({ appearance, menus }: { appearance: string; menus: string }) {
  const pathname = usePathname();
  const section = pathname.startsWith("/admin/appearance");
  return (
    <div className="group/appearance relative">
      <NavLink href="/admin/appearance/menus" active={section} icon="appearance">
        {appearance}
      </NavLink>
      <div
        className={
          section
            ? "bg-wp-submenu py-1"
            : "absolute top-0 left-full z-40 hidden w-40 bg-wp-submenu py-1 shadow-[0_3px_5px_rgba(0,0,0,0.2)] group-hover/appearance:block group-focus-within/appearance:block"
        }
      >
        <NavLink href="/admin/appearance/menus" nested>
          {menus}
        </NavLink>
      </div>
    </div>
  );
}

type MenuIconName = "appearance" | "dashboard" | "posts" | "pages" | "media" | "users" | "settings";

function MenuIcon({ name }: { name: MenuIconName }) {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

const icons: Record<MenuIconName, string> = {
  appearance: "M10 2 3 7h14l-7-5zm-6 7v8h4v-5h4v5h4V9H4zm6 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z",
  dashboard: "M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 2h6v4h-6v-4z",
  posts: "M4 3h9l3 3v11H4V3zm8 1.5V7h2.5L12 4.5zM6 9h8v1.4H6V9zm0 3h8v1.4H6V12z",
  pages: "M5 2h7l3 3v13H5V2zm6 1.2V6h2.8L11 3.2zM7 9h6v1.3H7V9zm0 3h6v1.3H7V12z",
  media:
    "M3 4h14v12H3V4zm2 2v6.2l2.2-2.2 1.6 1.6 2.4-2.8L15 12V6H5zm2 8.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z",
  users: "M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 16.5c.6-2.4 2.8-3.8 5.5-3.8s4.9 1.4 5.5 3.8H4.5z",
  settings:
    "M11.2 2.4 12 4.6a5.4 5.4 0 0 1 1.5.9l2.1-.9 1.3 2.2-1.6 1.6c.2.5.3 1 .3 1.6s-.1 1.1-.3 1.6l1.6 1.6-1.3 2.2-2.1-.9a5.4 5.4 0 0 1-1.5.9l-.8 2.2H8.8l-.8-2.2a5.4 5.4 0 0 1-1.5-.9l-2.1.9-1.3-2.2 1.6-1.6A5.2 5.2 0 0 1 4.4 10c0-.6.1-1.1.3-1.6L3.1 6.8l1.3-2.2 2.1.9a5.4 5.4 0 0 1 1.5-.9l.8-2.2h2.4zM10 12.4A2.4 2.4 0 1 0 10 7.6a2.4 2.4 0 0 0 0 4.8z",
};
