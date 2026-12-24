export default function RootLoading() {
  return (
    <div className="section-shell py-20" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-full bg-slate-200" />
      <div className="mt-6 h-14 w-full max-w-2xl animate-pulse rounded-2xl bg-slate-100" />
      <div className="mt-4 h-5 w-full max-w-lg animate-pulse rounded-lg bg-slate-100" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card h-72 animate-pulse bg-slate-100/80" />
        ))}
      </div>
    </div>
  );
}
