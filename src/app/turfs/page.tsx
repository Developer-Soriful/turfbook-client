import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/turfs/pagination";
import { TurfCard } from "@/components/turfs/turf-card";
import {
  TurfFilters,
  type TurfFilterValues,
} from "@/components/turfs/turf-filters";
import { getPublicTurfs } from "@/lib/api";
import type {
  PublicTurfQuery,
  PublicTurfSortBy,
  SortOrder,
} from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore turfs",
  description:
    "Search published sports turfs by name or location, filter by hourly price, and sort venues.",
};

const PAGE_SIZE = 9;
const SORT_FIELDS: PublicTurfSortBy[] = [
  "createdAt",
  "updatedAt",
  "name",
  "hourlyRate",
];

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

function parsePage(value: string): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100_000 ? parsed : 1;
}

function parsePrice(value: string): number | undefined {
  if (!value.trim()) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 2_000_000_000
    ? parsed
    : undefined;
}

interface TurfsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TurfsPage({ searchParams }: TurfsPageProps) {
  const resolved = await searchParams;
  const search = firstValue(resolved.search).trim().slice(0, 100);
  const minPrice = parsePrice(firstValue(resolved.minPrice));
  const maxPrice = parsePrice(firstValue(resolved.maxPrice));
  const rawSortBy = firstValue(resolved.sortBy);
  const sortBy: PublicTurfSortBy = SORT_FIELDS.includes(
    rawSortBy as PublicTurfSortBy,
  )
    ? (rawSortBy as PublicTurfSortBy)
    : "createdAt";
  const sortOrder: SortOrder =
    firstValue(resolved.sortOrder) === "asc" ? "asc" : "desc";
  const page = parsePage(firstValue(resolved.page));

  const query: PublicTurfQuery = {
    page,
    limit: PAGE_SIZE,
    sortBy,
    sortOrder,
    ...(search ? { search } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
  };

  const { turfs, meta } = await getPublicTurfs(query);

  const filterValues: TurfFilterValues = {
    search,
    minPrice: minPrice !== undefined ? String(minPrice) : "",
    maxPrice: maxPrice !== undefined ? String(maxPrice) : "",
    sortBy,
    sortOrder,
  };

  const paginationParams: Record<string, string | undefined> = {
    search: search || undefined,
    minPrice: minPrice !== undefined ? String(minPrice) : undefined,
    maxPrice: maxPrice !== undefined ? String(maxPrice) : undefined,
    sortBy: sortBy !== "createdAt" ? sortBy : undefined,
    sortOrder: sortOrder !== "desc" ? sortOrder : undefined,
  };

  const rangeStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeEnd = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="pb-20">
      <section className="border-b border-slate-200/80 bg-white">
        <div className="section-shell py-10 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800 uppercase">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Live venue directory
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
            Find your next home ground
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Search every published TurfBook venue, compare hourly pricing, and
            open a listing to check its operating hours.
          </p>
        </div>
      </section>

      <div className="section-shell pt-8">
        <TurfFilters values={filterValues} />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-700">
            {meta.total === 0 ? (
              "No venues found"
            ) : (
              <>
                Showing <span className="text-slate-950">{rangeStart}–{rangeEnd}</span>{" "}
                of <span className="text-slate-950">{meta.total}</span>{" "}
                {meta.total === 1 ? "venue" : "venues"}
              </>
            )}
          </p>
          {search ? (
            <p className="text-sm text-slate-500">
              Results for <span className="font-semibold text-slate-800">“{search}”</span>
            </p>
          ) : null}
        </div>

        <div className="mt-5">
          {turfs.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No turfs match these filters"
              description="Try a broader search, widen the price range, or clear your filters to see every published venue."
              actionLabel="Clear filters"
              actionHref="/turfs"
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {turfs.map((turf) => (
                <TurfCard key={turf.id} turf={turf} />
              ))}
            </div>
          )}
        </div>

        <Pagination meta={meta} params={paginationParams} />

        <div className="mt-14 flex flex-col items-center justify-between gap-4 rounded-3xl bg-emerald-900 px-6 py-7 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">
              Have a venue to list?
            </p>
            <p className="mt-1 text-sm text-emerald-100/70">
              Turf owners can manage listings and booking requests after signing in.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-lime-300 px-5 text-sm font-extrabold text-emerald-950 transition hover:bg-lime-200"
          >
            Owner sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
