import type { Metadata } from "next";
import { TermArchivePage, termArchiveMetadata } from "../../_components/term-archive";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  return termArchiveMetadata("category", slug, "分类");
}

export default function CategoryPage(props: Props) {
  return <TermArchivePage taxonomy="category" params={props.params} kindLabel="分类" />;
}
