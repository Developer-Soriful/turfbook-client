"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Building2,
  CalendarCheck,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { useAuth } from "@/components/providers/auth-provider";
import { getInitials, roleLabel } from "@/lib/format";
import type { UserRole } from "@/types/api";

const ROLE_LINKS: Record<UserRole, { href: string; label: string; icon: typeof UserRound }> = {
  PLAYER: { href: "/player", label: "Player hub", icon: CalendarCheck },
  OWNER: { href: "/owner", label: "Owner portal", icon: Building2 },
  ADMIN: { href: "/admin", label: "Admin console", icon: ShieldCheck },
};

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/turfs", label: "Explore turfs" },
];

function navLinkClass(active: boolean): string {
  return `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
    active
      ? "bg-emerald-50 text-emerald-800"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
  }`;
}

export function Navbar() {
  const { user, status, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    setOpen(false);
    logout()
      .then(() => {
        router.push("/");
        router.refresh();
      })
      .catch(() => undefined);
  };

  const roleLink = user ? ROLE_LINKS[user.role] : null;
  const RoleIcon = roleLink?.icon;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={navLinkClass(active)}
                >
                  {link.label}
                </Link>
              );
            })}
            {user && roleLink && RoleIcon ? (
              <Link
                href={roleLink.href}
                className={navLinkClass(
                  pathname === roleLink.href || pathname.startsWith(`${roleLink.href}/`),
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RoleIcon className="h-4 w-4" aria-hidden="true" />
                  {roleLink.label}
                </span>
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {status === "loading" ? (
            <span
              className="h-10 w-28 animate-pulse rounded-full bg-slate-100"
              aria-label="Loading account"
            />
          ) : user ? (
            <>
              <Link
                href="/account"
                className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1.5 pr-3.5 pl-1.5 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50/50"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-lime-200">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-32 truncate text-sm font-semibold text-slate-800">
                  {user.name}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  {roleLabel(user.role)}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
              >
                Log in
              </Link>
              <Link href="/register" className="btn-primary h-10 px-5 text-sm">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 md:hidden"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
        >
          {open ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200/70 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {link.label}
              </Link>
            ))}
            {user && roleLink ? (
              <Link
                href={roleLink.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {roleLink.label}
              </Link>
            ) : null}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {status === "loading" ? (
              <span className="block h-10 w-full animate-pulse rounded-full bg-slate-100" />
            ) : user ? (
              <div className="space-y-3">
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-lime-200">
                    {getInitials(user.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {roleLabel(user.role)} · View account
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary h-10 w-full text-sm text-rose-700"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="btn-secondary h-10 text-sm"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="btn-primary h-10 text-sm"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
