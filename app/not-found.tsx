import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "页面不存在",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">页面不存在</h1>
      <Link href="/" className="mt-4 text-sm underline">
        返回首页
      </Link>
    </main>
  );
}
