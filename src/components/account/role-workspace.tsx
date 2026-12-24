"use client";

import Link from "next/link";
import { ArrowRight, Construction, MapPin } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { roleLabel } from "@/lib/format";
import type { UserRole } from "@/types/api";

interface RoleWorkspaceProps {
  role: UserRole;
  eyebrow: string;
  title: string;
  description: string;
  nextMilestone: string;
}

export function RoleWorkspace({
  role,
  eyebrow,
  title,
  description,
  nextMilestone,
}: RoleWorkspaceProps) {
  const { user } = useAuth();

  return (
    <div className="section-shell py-10 sm:py-14">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800 uppercase">
          {eyebrow}
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{description}</p>
        {user ? (
          <p className="mt-2 text-sm text-slate-500">
            Signed in as <span className="font-semibold text-slate-800">{user.name}</span> ·{" "}
            {roleLabel(user.role)}
          </p>
        ) : null}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card flex flex-col items-start p-7 sm:p-9">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Construction className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold tracking-tight text-slate-950">
            Your {roleLabel(role).toLowerCase()} tools are next
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            {nextMilestone} The public venue directory and booking requests are
            ready to use today.
          </p>
          <Link href="/turfs" className="btn-primary mt-6">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Explore turfs
          </Link>
        </section>

        <aside className="card p-7 sm:p-8">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
            Quick links
          </p>
          <div className="mt-5 space-y-3">
            <Link
              href="/account"
              className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-800 transition hover:border-emerald-200 hover:bg-emerald-50/60"
            >
              Account details
              <ArrowRight className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            </Link>
            <Link
              href="/turfs"
              className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-800 transition hover:border-emerald-200 hover:bg-emerald-50/60"
            >
              Browse published venues
              <ArrowRight className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
