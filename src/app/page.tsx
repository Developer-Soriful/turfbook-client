import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { TurfCard } from "@/components/turfs/turf-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getPublicTurfs } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { PublicTurf } from "@/types/api";

export const dynamic = "force-dynamic";

async function loadFeaturedTurfs(): Promise<{
  turfs: PublicTurf[];
  failed: boolean;
}> {
  try {
    const result = await getPublicTurfs({
      page: 1,
      limit: 3,
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    return { turfs: result.turfs, failed: false };
  } catch {
    return { turfs: [], failed: true };
  }
}

const STEPS = [
  {
    icon: Search,
    title: "Find the right pitch",
    description:
      "Browse published venues, compare hourly rates, and check operating hours before you commit.",
  },
  {
    icon: CalendarCheck,
    title: "Request your slot",
    description:
      "Sign in as a player and send an hourly booking request for your preferred start time.",
  },
  {
    icon: CheckCircle2,
    title: "Get approved and play",
    description:
      "Your booking is confirmed once the owner approves it and the secure online payment succeeds.",
  },
];

const WORKSPACES = [
  {
    role: "For players",
    title: "Your next match starts here",
    description:
      "Discover venues, request slots, and keep track of every booking from one player hub.",
    icon: Users,
    href: "/register",
    cta: "Create player account",
  },
  {
    role: "For owners",
    title: "Run your venue with clarity",
    description:
      "Manage turf listings, opening hours, and incoming booking requests from an owner workspace.",
    icon: Building2,
    href: "/login",
    cta: "Owner sign in",
  },
  {
    role: "For admins",
    title: "Oversee the whole platform",
    description:
      "Review users, venues, bookings, and payment activity with role-protected admin access.",
    icon: ShieldCheck,
    href: "/login",
    cta: "Admin sign in",
  },
];

export default async function HomePage() {
  const { turfs, failed } = await loadFeaturedTurfs();
  const showcase = turfs[0];

  return (
    <>
      <section className="hero-grid relative overflow-hidden text-white">
        <div className="section-shell grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-lime-200 uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Local turfs. Easy bookings.
            </span>
            <h1 className="mt-6 max-w-2xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find your pitch.
              <span className="block text-lime-300">Own the game.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-emerald-50/75 sm:text-lg">
              TurfBook makes it simple to discover local sports venues, compare
              hourly rates, and request your next booking — all in one place.
            </p>

            <form
              action="/turfs"
              method="get"
              className="mt-8 flex max-w-xl flex-col gap-3 rounded-3xl border border-white/10 bg-white/10 p-2 backdrop-blur-sm sm:flex-row"
            >
              <label htmlFor="home-search" className="sr-only">
                Search turfs by name or location
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-emerald-100/60"
                  aria-hidden="true"
                />
                <input
                  id="home-search"
                  name="search"
                  type="search"
                  maxLength={100}
                  placeholder="Search by turf name or location"
                  className="h-12 w-full rounded-2xl border border-transparent bg-white/10 pr-4 pl-11 text-sm text-white outline-none placeholder:text-emerald-50/50 focus:border-lime-300/50 focus:bg-white/15"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-lime-300 px-6 text-sm font-extrabold text-emerald-950 transition hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
              >
                Explore turfs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-emerald-50/70">
              <Link href="/turfs" className="font-semibold text-lime-200 hover:text-white">
                Browse all venues
              </Link>
              <span className="hidden h-1 w-1 rounded-full bg-emerald-50/30 sm:block" />
              <Link
                href="/turfs?sortBy=hourlyRate&sortOrder=asc"
                className="font-semibold text-lime-200 hover:text-white"
              >
                Lowest hourly rates
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-emerald-400/10 blur-3xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.07] p-4 shadow-2xl backdrop-blur-xl sm:p-5">
              <div className="pitch-pattern relative flex min-h-64 flex-col justify-between overflow-hidden rounded-3xl p-5 sm:min-h-72 sm:p-6">
                <div className="absolute inset-0 bg-gradient-to-t from-[#03100b]/85 via-transparent to-transparent" />
                <div className="absolute inset-x-10 top-1/2 h-36 -translate-y-1/2 rounded-full border border-white/15" />
                <div className="absolute inset-y-8 left-1/2 w-28 -translate-x-1/2 rounded-full border border-white/15" />

                <div className="relative flex items-center justify-between">
                  <span className="rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-bold tracking-wide text-lime-200 uppercase backdrop-blur">
                    {showcase ? "Featured venue" : "TurfBook discovery"}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-emerald-900">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative">
                  {showcase ? (
                    <>
                      <p className="text-xs font-semibold text-lime-200">
                        {showcase.location}
                      </p>
                      <h2 className="mt-1 text-2xl font-black tracking-tight text-white">
                        {showcase.name}
                      </h2>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="text-lg font-extrabold text-white">
                          {formatCurrency(showcase.hourlyRate)}
                          <span className="text-xs font-medium text-white/65"> / hour</span>
                        </p>
                        <Link
                          href={`/turfs/${showcase.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-4 py-2 text-xs font-extrabold text-emerald-950 transition hover:bg-lime-200"
                        >
                          View venue
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-semibold text-lime-200">
                        Ready when you are
                      </p>
                      <h2 className="mt-1 max-w-xs text-2xl font-black tracking-tight text-white">
                        Your next pitch is closer than you think.
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-white/65">
                        Search published venues and see live hourly rates and opening hours.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
              Fresh on TurfBook
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Featured venues
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
              Real listings published by venue owners, with transparent hourly pricing.
            </p>
          </div>
          <Link href="/turfs" className="btn-secondary shrink-0">
            View all turfs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {failed ? (
            <div className="card flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Featured venues are temporarily unavailable
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  The listing service could not be reached. Please try the full directory.
                </p>
              </div>
              <Link href="/turfs" className="btn-primary shrink-0">
                Explore turfs
              </Link>
            </div>
          ) : turfs.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No published venues yet"
              description="As soon as owners publish their turfs, they will appear here and in the public directory."
              actionLabel="Check the directory"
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
      </section>

      <section className="border-y border-slate-200/80 bg-white">
        <div className="section-shell py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              From search to kick-off in three steps
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative rounded-3xl bg-slate-50 p-6 sm:p-7">
                  <span className="text-xs font-black tracking-[0.2em] text-emerald-700/60">
                    0{index + 1}
                  </span>
                  <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-lime-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold tracking-tight text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-shell py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
            Built for every role
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            One platform, three match-day views
          </h2>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {WORKSPACES.map((workspace) => {
            const Icon = workspace.icon;
            return (
              <div key={workspace.role} className="card flex flex-col p-6 sm:p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-5 text-xs font-bold tracking-[0.16em] text-emerald-700 uppercase">
                  {workspace.role}
                </p>
                <h3 className="mt-2 text-xl font-extrabold tracking-tight text-slate-950">
                  {workspace.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
                  {workspace.description}
                </p>
                <Link
                  href={workspace.href}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-600"
                >
                  {workspace.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
