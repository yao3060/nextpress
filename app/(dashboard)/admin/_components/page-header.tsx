import { noticeError, noticeOk, postbox } from "./styles";

export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="inline text-[23px] font-normal leading-tight text-wp-heading">{title}</h1>
      {action}
    </div>
  );
}

export function MetaBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={postbox}>
      <h2 className="border-b border-wp-border px-3 py-2 text-sm font-semibold text-wp-heading">
        {title}
      </h2>
      <div className="grid gap-3 p-3">{children}</div>
    </section>
  );
}

export function Notice({
  children,
  tone = "ok",
}: {
  children: React.ReactNode;
  tone?: "ok" | "error";
}) {
  return <p className={tone === "ok" ? noticeOk : noticeError}>{children}</p>;
}
