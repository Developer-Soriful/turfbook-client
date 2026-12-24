import { TurfGridSkeleton } from "@/components/ui/turf-card-skeleton";

export default function TurfsLoading() {
  return (
    <div className="pb-20">
      <section className="border-b border-slate-200/80 bg-white">
        <div className="section-shell py-10 sm:py-14">
          <div className="h-7 w-44 animate-pulse rounded-full bg-slate-100" />
          <div className="mt-5 h-12 w-full max-w-xl animate-pulse rounded-2xl bg-slate-100" />
          <div className="mt-4 h-5 w-full max-w-lg animate-pulse rounded-lg bg-slate-100" />
        </div>
      </section>
      <div className="section-shell pt-8">
        <div className="card h-36 animate-pulse bg-slate-100/80" />
        <div className="mt-8 h-5 w-48 animate-pulse rounded-lg bg-slate-100" />
        <div className="mt-5">
          <TurfGridSkeleton count={6} />
        </div>
      </div>
    </div>
  );
}
