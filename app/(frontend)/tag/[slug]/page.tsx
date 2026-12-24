import type { Metadata } from "next";
import { TermArchivePage, termArchiveMetadata } from "../../_components/term-archive";

export async function generateMetadata(props: PageProps<"/tag/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return termArchiveMetadata("post_tag", slug, "标签");
}

export default function TagPage(props: PageProps<"/tag/[slug]">) {
  return (
    <TermArchivePage
      taxonomy="post_tag"
      params={props.params}
      searchParams={props.searchParams}
      kindLabel="标签"
    />
  );
}
