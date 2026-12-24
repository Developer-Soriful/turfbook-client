export default function TurfDetailLoading() {
  return (
    <div>
      <section className="hero-grid">
        <div className="section-shell py-10 sm:py-14">
          <div className="h-5 w-32 animate-pulse rounded-lg bg-white/15" />
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
            <div>
              <div className="h-7 w-40 animate-pulse rounded-full bg-white/15" />
              <div className="mt-5 h-12 w-full max-w-xl animate-pulse rounded-2xl bg-white/15" />
              <div className="mt-4 h-5 w-64 animate-pulse rounded-lg bg-white/10" />
            </div>
            <div className="h-56 animate-pulse rounded-3xl bg-white/10" />
          </div>
        </div>
      </section>
      <div className="section-shell grid gap-8 pt-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <div className="card h-64 animate-pulse bg-slate-100/80" />
          <div className="card h-80 animate-pulse bg-slate-100/80" />
        </div>
        <div className="card h-96 animate-pulse bg-slate-100/80" />
      </div>
    </div>
  );
}
