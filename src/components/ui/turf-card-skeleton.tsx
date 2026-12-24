export function TurfCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="h-44 animate-pulse bg-slate-200/80" />
      <div className="space-y-4 p-5">
        <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
        <div className="h-6 w-3/4 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-100" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-24 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function TurfGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <TurfCardSkeleton key={index} />
      ))}
    </div>
  );
}
