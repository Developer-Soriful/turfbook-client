import Link from "next/link";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import type {
  PublicTurfSortBy,
  SortOrder,
} from "@/types/api";

export interface TurfFilterValues {
  search: string;
  minPrice: string;
  maxPrice: string;
  sortBy: PublicTurfSortBy;
  sortOrder: SortOrder;
}

export function TurfFilters({ values }: { values: TurfFilterValues }) {
  const hasFilters =
    values.search ||
    values.minPrice ||
    values.maxPrice ||
    values.sortBy !== "createdAt" ||
    values.sortOrder !== "desc";

  return (
    <form
      action="/turfs"
      method="get"
      className="card p-4 sm:p-5"
      aria-label="Filter turfs"
    >
      <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
        <SlidersHorizontal className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        Find your fit
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_repeat(2,0.75fr)_1fr_0.8fr_auto] lg:items-end">
        <div>
          <label htmlFor="search" className="label-field">
            Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="search"
              name="search"
              type="search"
              maxLength={100}
              defaultValue={values.search}
              placeholder="Turf name or location"
              className="input-field pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="minPrice" className="label-field">
            Min price
          </label>
          <input
            id="minPrice"
            name="minPrice"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            defaultValue={values.minPrice}
            placeholder="৳ 0"
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="maxPrice" className="label-field">
            Max price
          </label>
          <input
            id="maxPrice"
            name="maxPrice"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            defaultValue={values.maxPrice}
            placeholder="Any"
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="sortBy" className="label-field">
            Sort by
          </label>
          <select
            id="sortBy"
            name="sortBy"
            defaultValue={values.sortBy}
            className="input-field"
          >
            <option value="createdAt">Newest listed</option>
            <option value="hourlyRate">Hourly rate</option>
            <option value="name">Turf name</option>
            <option value="updatedAt">Recently updated</option>
          </select>
        </div>

        <div>
          <label htmlFor="sortOrder" className="label-field">
            Order
          </label>
          <select
            id="sortOrder"
            name="sortOrder"
            defaultValue={values.sortOrder}
            className="input-field"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <div className="flex gap-2 lg:pb-0">
          <button type="submit" className="btn-primary h-12 flex-1 px-5 lg:flex-none">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </button>
          {hasFilters ? (
            <Link
              href="/turfs"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
              aria-label="Clear filters"
              title="Clear filters"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </form>
  );
}
