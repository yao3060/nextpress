import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type PageToken = number | "ellipsis";

export function resolvePage(raw: string | string[] | undefined, totalPages: number): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(value) && value > 0 ? Math.min(value, totalPages) : 1;
}

function pageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current]);
  for (let i = current - 1; i <= current + 1; i += 1) {
    if (i >= 1 && i <= total) pages.add(i);
  }
  if (current <= 3) {
    for (let i = 2; i <= 4; i += 1) pages.add(i);
  }
  if (current >= total - 2) {
    for (let i = total - 3; i <= total - 1; i += 1) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const tokens: PageToken[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (page - previous > 1) tokens.push("ellipsis");
    tokens.push(page);
    previous = page;
  }
  return tokens;
}

export function PostPagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <Pagination className="mt-10">
      <PaginationContent>
        <PaginationItem>
          {page > 1 ? (
            <PaginationPrevious href={hrefFor(page - 1)} text="上一页" aria-label="上一页" />
          ) : (
            <Button variant="ghost" size="default" disabled className="pl-1.5!" aria-label="上一页">
              <ChevronLeftIcon data-icon="inline-start" />
              <span className="hidden sm:block">上一页</span>
            </Button>
          )}
        </PaginationItem>
        {pageTokens(page, totalPages).map((token, index) =>
          token === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={token}>
              <PaginationLink
                href={hrefFor(token)}
                isActive={token === page}
                aria-label={`第 ${token} 页`}
              >
                {token}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          {page < totalPages ? (
            <PaginationNext href={hrefFor(page + 1)} text="下一页" aria-label="下一页" />
          ) : (
            <Button variant="ghost" size="default" disabled className="pr-1.5!" aria-label="下一页">
              <span className="hidden sm:block">下一页</span>
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          )}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
