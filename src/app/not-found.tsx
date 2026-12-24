import Link from "next/link";
import { MapPinOff } from "lucide-react";

export default function NotFound() {
  return (
    <section className="section-shell flex min-h-[60vh] items-center justify-center py-20">
      <div className="card max-w-lg p-8 text-center sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <MapPinOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
          404 — Off the map
        </p>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
          We could not find that page
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          The venue may have been unpublished, or the link may be incorrect.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/turfs" className="btn-primary">
            Explore turfs
          </Link>
          <Link href="/" className="btn-secondary">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
