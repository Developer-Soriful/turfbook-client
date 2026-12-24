"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getInitials, roleLabel } from "@/lib/format";
import type { UserRole } from "@/types/api";

const ROLE_WORKSPACES: Record<
  UserRole,
  { href: string; label: string; description: string }
> = {
  PLAYER: {
    href: "/player",
    label: "Open player hub",
    description: "Find turfs and send booking requests.",
  },
  OWNER: {
    href: "/owner",
    label: "Open owner portal",
    description: "Your venue workspace for listings and bookings.",
  },
  ADMIN: {
    href: "/admin",
    label: "Open admin console",
    description: "Platform oversight for users, venues, and payments.",
  },
};

export function AccountView() {
  const { user, logout } = useAuth();
  const router = useRouter();

  if (!user) {
    return null;
  }

  const workspace = ROLE_WORKSPACES[user.role];

  function handleLogout() {
    logout()
      .then(() => {
        router.push("/");
        router.refresh();
      })
      .catch(() => undefined);
  }

  return (
    <div className="section-shell py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
          Your TurfBook profile
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
          Signed-in account details and role-based shortcuts.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-800 text-xl font-black text-lime-200">
              {getInitials(user.name)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-extrabold tracking-tight text-slate-950">
                {user.name}
              </h2>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {roleLabel(user.role)}
              </span>
            </div>
          </div>

          <dl className="mt-8 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 uppercase">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Full name
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">{user.name}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 uppercase">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Email
              </dt>
              <dd className="mt-1.5 truncate text-sm font-semibold text-slate-900">
                {user.email}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="card flex flex-col p-6 sm:p-8">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700 uppercase">
            Your workspace
          </p>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-950">
            {roleLabel(user.role)}
          </h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
            {workspace.description}
          </p>
          <Link href={workspace.href} className="btn-primary mt-6 w-full">
            {workspace.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/turfs" className="btn-secondary mt-3 w-full">
            Explore turfs
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </aside>
      </div>
    </div>
  );
}
