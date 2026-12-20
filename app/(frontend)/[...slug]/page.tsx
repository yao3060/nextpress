import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findPublished, findPublishedByPath, type ContentEntry } from "@/lib/content";
import { zhCN } from "@/lib/i18n/messages";
import { summarize } from "@/lib/text";
import { EntryView } from "../_components/entry-view";

async function findEntry(segments: string[]): Promise<ContentEntry | null> {
  if (segments.length === 0) return null;
  return segments.length === 1 ? findPublished(segments[0]) : findPublishedByPath(segments);
}

export async function generateMetadata(props: PageProps<"/[...slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const entry = await findEntry(slug);
  if (!entry) return { title: "未找到" };
  return {
    title: entry.title,
    description: summarize(entry.excerpt, entry.content) || entry.title,
  };
}

export default function EntryPage(props: PageProps<"/[...slug]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">{zhCN.nav.loading}</p>}>
      <Entry {...props} />
    </Suspense>
  );
}

async function Entry(props: PageProps<"/[...slug]">) {
  const { slug } = await props.params;
  const entry = await findEntry(slug);
  if (!entry) notFound();
  return <EntryView entry={entry} />;
}
