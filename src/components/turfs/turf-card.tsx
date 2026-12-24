import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { PublicTurf } from "@/types/api";

export function TurfCard({ turf }: { turf: PublicTurf }) {
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_24px_60px_-32px_rgba(6,78,59,0.35)]">
      <div className="pitch-pattern relative h-44 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-tr from-[#04140e]/70 via-transparent to-emerald-200/10" />
        <div className="absolute inset-x-5 top-1/2 h-24 -translate-y-1/2 rounded-[999px] border border-white/20" />
        <div className="absolute inset-y-5 left-1/2 w-24 -translate-x-1/2 rounded-[999px] border border-white/20" />
        <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-bold tracking-wide text-lime-200 uppercase backdrop-blur">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          Hourly booking
        </div>
        <span className="absolute right-4 bottom-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 backdrop-blur">
          {turf.timeZone}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
          <span className="truncate">{turf.location}</span>
        </div>
        <h3 className="mt-2 text-lg font-extrabold tracking-tight text-slate-950">
          <Link
            href={`/turfs/${turf.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {turf.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
          {turf.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-5">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
              Starting from
            </p>
            <p className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-950">
              {formatCurrency(turf.hourlyRate)}
              <span className="text-xs font-semibold text-slate-500"> / hour</span>
            </p>
          </div>
          <Link
            href={`/turfs/${turf.id}`}
            className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-800 transition group-hover:bg-emerald-800 group-hover:text-lime-200"
            aria-label={`View ${turf.name}`}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
