import type { Metadata } from "next";
import { TermArchivePage, termArchiveMetadata } from "../../_components/term-archive";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  return termArchiveMetadata("post_tag", slug, "标签");
}

export default function TagPage(props: Props) {
  return <TermArchivePage taxonomy="post_tag" params={props.params} kindLabel="标签" />;
}
