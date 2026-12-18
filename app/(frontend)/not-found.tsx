import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16">
      <h1 className="text-2xl font-semibold">页面不存在</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">没有找到对应的文章或页面。</p>
      <Link href="/" className="mt-6 inline-block text-sm underline">
        返回首页
      </Link>
    </div>
  );
}
