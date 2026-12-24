"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import type { UserRole } from "@/types/api";

export function PageLoading() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center px-6">
      <div className="flex flex-col items-center gap-4">
        <span
          className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-900/15 border-t-emerald-700"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-slate-500">Loading your workspace…</p>
      </div>
    </div>
  );
}

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/login?next=${next}`);
    }
  }, [status, pathname, router]);

  if (status === "loading") {
    return <PageLoading />;
  }

  if (status === "unauthenticated" || !user) {
    return <PageLoading />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="section-shell flex min-h-[55vh] items-center justify-center py-20">
        <div className="card max-w-lg p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">
            This area is for another account role
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            You are signed in as {user.name}. This page is restricted to a
            different TurfBook role.
          </p>
          <Link href="/" className="btn-primary mt-7">
            Back to home
          </Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
