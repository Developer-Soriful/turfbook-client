import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { BookingAction } from "@/components/turfs/booking-action";
import { ApiError, getPublicTurf } from "@/lib/api";
import {
  dayName,
  formatCurrency,
  formatDate,
  formatHourRange,
} from "@/lib/format";
import type { PublicTurfDetail, TurfOperatingHour } from "@/types/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Turf details",
  description:
    "View hourly pricing, location, operating hours, and booking information for a TurfBook venue.",
};

interface TurfDetailPageProps {
  params: Promise<{ turfId: string }>;
}

const WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6];

function buildWeek(
  hours: TurfOperatingHour[],
): { dayOfWeek: number; hour: TurfOperatingHour | undefined }[] {
  return WEEK_DAYS.map((dayOfWeek) => ({
    dayOfWeek,
    hour: hours.find((item) => item.dayOfWeek === dayOfWeek),
  }));
}

export default async function TurfDetailPage({ params }: TurfDetailPageProps) {
  const { turfId } = await params;
  let turf: PublicTurfDetail;

  try {
    turf = await getPublicTurf(turfId);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }

  const week = buildWeek(turf.operatingHours);

  return (
    <div className="pb-20">
      <section className="hero-grid text-white">
        <div className="section-shell py-8 sm:py-12">
          <Link
            href="/turfs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-100/70 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all turfs
          </Link>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-lime-200 uppercase">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {turf.location}
              </span>
              <h1 className="mt-4 max-w-3xl text-3xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
                {turf.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-emerald-50/70">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-4 w-4 text-lime-300" aria-hidden="true" />
                  Time zone: {turf.timeZone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck className="h-4 w-4 text-lime-300" aria-hidden="true" />
                  Listed {formatDate(turf.createdAt)}
                </span>
              </div>
            </div>

            <div className="pitch-pattern relative h-52 overflow-hidden rounded-3xl border border-white/15 sm:h-60">
              <div className="absolute inset-0 bg-gradient-to-t from-[#03100b]/75 via-transparent to-transparent" />
              <div className="absolute inset-x-12 top-1/2 h-32 -translate-y-1/2 rounded-full border border-white/15" />
              <div className="absolute inset-y-7 left-1/2 w-24 -translate-x-1/2 rounded-full border border-white/15" />
              <div className="absolute right-4 bottom-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-extrabold text-emerald-950">
                {formatCurrency(turf.hourlyRate)}
                <span className="text-xs font-semibold text-slate-500"> / hour</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="section-shell grid gap-8 pt-8 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-8">
          <section className="card p-6 sm:p-8">
            <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
              About this venue
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
              Venue details
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
              {turf.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                {turf.location}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                <Clock3 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                {turf.timeZone}
              </span>
            </div>
          </section>

          <section className="card p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
                  Opening schedule
                </p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">
                  Operating hours
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Shown in {turf.timeZone} time
              </p>
            </div>

            <div className="mt-6 divide-y divide-slate-100">
              {week.map(({ dayOfWeek, hour }) => (
                <div
                  key={dayOfWeek}
                  className="flex items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <span className="font-semibold text-slate-700">
                    {dayName(dayOfWeek)}
                  </span>
                  {!hour ? (
                    <span className="text-slate-400">Not configured</span>
                  ) : hour.isClosed ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                      Closed
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-900">
                      {formatHourRange(hour.opensAtMinute, hour.closesAtMinute)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="card p-6 sm:p-7 lg:sticky lg:top-24">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
            Booking information
          </p>
          <div className="mt-3 flex items-end gap-2">
            <p className="text-3xl font-black tracking-tight text-slate-950">
              {formatCurrency(turf.hourlyRate)}
            </p>
            <p className="pb-1 text-sm font-semibold text-slate-500">/ hour</p>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Hourly sessions, subject to owner approval and secure online payment.
          </p>

          <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              One-hour booking windows selected by start time.
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              Requests are reviewed by the venue owner before payment.
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              Payment is completed only after the booking is approved.
            </li>
          </ul>

          <div className="mt-6 border-t border-slate-100 pt-6">
            <BookingAction
              turfId={turf.id}
              turfName={turf.name}
              hourlyRate={turf.hourlyRate}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
