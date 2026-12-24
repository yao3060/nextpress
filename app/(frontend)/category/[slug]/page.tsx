import type { Metadata } from "next";
import { TermArchivePage, termArchiveMetadata } from "../../_components/term-archive";

export async function generateMetadata(props: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return termArchiveMetadata("category", slug, "分类");
}

export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <TermArchivePage
      taxonomy="category"
      params={props.params}
      searchParams={props.searchParams}
      kindLabel="分类"
    />
  );
}
