import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/types/api";

interface PaginationProps {
  meta: PaginationMeta;
  params: Record<string, string | undefined>;
}

function buildHref(page: number, params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      query.set(key, value);
    }
  }

  query.set("page", String(page));
  return `/turfs?${query.toString()}`;
}

function pageNumbers(current: number, total: number): number[] {
  const start = Math.max(1, Math.min(current - 1, total - 2));
  const end = Math.min(total, Math.max(current + 1, 3));
  const pages: number[] = [];

  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  return pages;
}

export function Pagination({ meta, params }: PaginationProps) {
  if (meta.totalPages <= 1) {
    return null;
  }

  const pages = pageNumbers(meta.page, meta.totalPages);
  const linkBase =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-bold transition";

  return (
    <nav
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
      aria-label="Turf pagination"
    >
      {meta.page > 1 ? (
        <Link
          href={buildHref(meta.page - 1, params)}
          className={`${linkBase} border border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50`}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="ml-1 hidden sm:inline">Previous</span>
        </Link>
      ) : null}

      {pages.map((page) => (
        <Link
          key={page}
          href={buildHref(page, params)}
          aria-current={page === meta.page ? "page" : undefined}
          className={`${linkBase} ${
            page === meta.page
              ? "bg-emerald-800 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50"
          }`}
        >
          {page}
        </Link>
      ))}

      {meta.page < meta.totalPages ? (
        <Link
          href={buildHref(meta.page + 1, params)}
          className={`${linkBase} border border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50`}
          aria-label="Next page"
        >
          <span className="mr-1 hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
