"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  HelpCircle,
  MapPin,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { PageLoading } from "@/components/auth/auth-guard";
import {
  ErrorBlock,
  LoadingBlock,
  Notice,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiError, getPlayerBooking } from "@/lib/api";
import { bookingStatusMeta, formatDateTime } from "@/lib/dashboard";
import { formatCurrency } from "@/lib/format";
import type { PlayerBooking } from "@/types/api";

export type PaymentOutcomeHint =
  | "success"
  | "failed"
  | "cancelled"
  | "pending"
  | "unknown";

interface PaymentResultViewProps {
  bookingId: string | null;
  outcomeHint: PaymentOutcomeHint;
}

type ResultPresentation = {
  title: string;
  description: string;
  tone: "emerald" | "rose" | "amber" | "slate";
  noticeTone?: "info" | "success" | "error";
  noticeText?: string;
};

function buildReturnPath(
  bookingId: string | null,
  outcomeHint: PaymentOutcomeHint,
): string {
  const params = new URLSearchParams();
  if (outcomeHint !== "unknown") {
    params.set("outcome", outcomeHint);
  }
  if (bookingId) {
    params.set("bookingId", bookingId);
  }
  const query = params.toString();
  return query ? `/payments/result?${query}` : "/payments/result";
}

function presentWithBooking(
  booking: PlayerBooking,
  outcomeHint: PaymentOutcomeHint,
): ResultPresentation {
  switch (booking.status) {
    case "PAID":
    case "COMPLETED":
      return {
        title: "Payment confirmed",
        description:
          "Your booking is confirmed and marked as paid by TurfBook.",
        tone: "emerald",
        noticeTone: "success",
        noticeText: booking.paidAt
          ? `Payment recorded on ${formatDateTime(booking.paidAt)}.`
          : "Confirmed by authoritative booking status.",
      };

    case "APPROVED":
      if (outcomeHint === "cancelled") {
        return {
          title: "Payment cancelled",
          description:
            "You cancelled the checkout at the payment gateway. No payment was confirmed.",
          tone: "slate",
          noticeTone: "info",
          noticeText: `Your booking is still approved and awaiting payment until ${formatDateTime(booking.expiresAt)}.`,
        };
      }

      if (outcomeHint === "failed") {
        return {
          title: "Payment failed",
          description:
            "The payment attempt could not be completed or verified.",
          tone: "rose",
          noticeTone: "error",
          noticeText: `Your booking is still approved and awaiting payment until ${formatDateTime(booking.expiresAt)}. You can retry payment from your player dashboard.`,
        };
      }

      if (outcomeHint === "pending" || outcomeHint === "success") {
        return {
          title: "Payment verification pending",
          description:
            "TurfBook has not recorded a confirmed payment for this booking yet.",
          tone: "amber",
          noticeTone: "info",
          noticeText:
            "If you just completed checkout, gateway confirmation (IPN) may still be processing. Refresh status in a moment or check your player dashboard.",
        };
      }

      return {
        title: "Payment status not confirmed",
        description:
          "This booking is still approved and awaiting payment. No confirmed payment has been recorded yet.",
        tone: "amber",
        noticeTone: "info",
        noticeText: `Complete payment before ${formatDateTime(booking.expiresAt)} from your player dashboard.`,
      };

    case "PENDING":
      return {
        title: "Booking awaiting approval",
        description:
          "This booking is still pending venue approval and has not been paid.",
        tone: "amber",
      };

    case "EXPIRED":
      return {
        title: "Booking expired",
        description:
          "The payment deadline for this booking has passed, so it is no longer payable.",
        tone: "slate",
      };

    case "CANCELLED":
      return {
        title: "Booking cancelled",
        description: "This booking has been cancelled and cannot be paid.",
        tone: "slate",
      };

    case "REJECTED":
      return {
        title: "Booking rejected",
        description:
          "This booking was rejected by the venue and cannot be paid.",
        tone: "rose",
      };
  }
}

function presentWithoutBooking(
  outcomeHint: PaymentOutcomeHint,
): ResultPresentation {
  switch (outcomeHint) {
    case "cancelled":
      return {
        title: "Payment status unverified",
        description:
          "The return URL indicates checkout was cancelled, but no booking reference was provided to verify this. Check your player dashboard for the authoritative status.",
        tone: "slate",
      };
    case "failed":
      return {
        title: "Payment status unverified",
        description:
          "The return URL indicates the payment did not complete, but no booking reference was provided to verify this. Check your player dashboard for the authoritative status.",
        tone: "amber",
      };
    case "pending":
      return {
        title: "Payment verification pending",
        description:
          "No booking reference was provided to verify this payment. Check your player dashboard in a moment for the authoritative status.",
        tone: "amber",
      };
    case "success":
    case "unknown":
      return {
        title: "Payment status unknown",
        description:
          "No valid booking reference was provided, so payment cannot be confirmed from this page. Check your player dashboard for the authoritative status of your bookings.",
        tone: "amber",
      };
  }
}

function ResultIcon({ tone }: { tone: ResultPresentation["tone"] }) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-700",
  }[tone];

  const Icon =
    tone === "emerald"
      ? CheckCircle2
      : tone === "rose"
        ? XCircle
        : tone === "amber"
          ? Clock3
          : HelpCircle;

  return (
    <div
      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${styles}`}
    >
      <Icon className="h-7 w-7" aria-hidden="true" />
    </div>
  );
}

export function PaymentResultView({
  bookingId,
  outcomeHint,
}: PaymentResultViewProps) {
  const { user, status } = useAuth();
  const router = useRouter();
  const [booking, setBooking] = useState<PlayerBooking | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") {
      const next = encodeURIComponent(buildReturnPath(bookingId, outcomeHint));
      router.replace(`/login?next=${next}`);
    }
  }, [status, bookingId, outcomeHint, router]);

  useEffect(() => {
    if (status !== "authenticated" || user?.role !== "PLAYER" || !bookingId) {
      return;
    }

    let active = true;

    getPlayerBooking(bookingId)
      .then((authoritativeBooking) => {
        if (active) {
          setBooking(authoritativeBooking);
          setError(null);
        }
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setBooking(null);
          setError(
            caughtError instanceof ApiError
              ? caughtError.message
              : "Unable to verify booking status right now.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [status, user?.role, bookingId, refreshKey]);

  function handleRefresh() {
    if (!bookingId) {
      return;
    }
    setLoading(true);
    setError(null);
    setRefreshKey((current) => current + 1);
  }

  if (status === "loading" || status === "unauthenticated" || !user) {
    return <PageLoading />;
  }

  if (user.role !== "PLAYER") {
    return (
      <section className="section-shell flex min-h-[55vh] items-center justify-center py-20">
        <div className="card max-w-lg p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">
            Player account required
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            You are signed in as {user.name}. Payment results can only be
            verified by the player who owns the booking.
          </p>
          <Link href="/" className="btn-primary mt-7">
            Back to home
          </Link>
        </div>
      </section>
    );
  }

  const presentation = booking
    ? presentWithBooking(booking, outcomeHint)
    : presentWithoutBooking(outcomeHint);
  const bookingMeta = booking ? bookingStatusMeta(booking.status) : null;

  return (
    <section className="section-shell py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="card p-6 sm:p-9">
          {loading ? (
            <LoadingBlock label="Verifying authoritative booking status…" />
          ) : error ? (
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs font-bold tracking-[0.12em] text-slate-500 uppercase">
                    Payment return
                  </span>
                  <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">
                    Unable to verify booking status
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    We could not confirm the authoritative payment status from
                    the server.
                  </p>
                </div>
              </div>
              <ErrorBlock message={error} onRetry={handleRefresh} />
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/player" className="btn-primary px-5 py-2.5 text-sm">
                  Go to player dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/turfs" className="btn-secondary px-5 py-2.5 text-sm">
                  Browse turfs
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <ResultIcon tone={presentation.tone} />
                <div>
                  <span className="text-xs font-bold tracking-[0.12em] text-slate-500 uppercase">
                    Payment return
                  </span>
                  <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                    {presentation.title}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {presentation.description}
                  </p>
                </div>
              </div>

              {presentation.noticeText ? (
                <Notice tone={presentation.noticeTone ?? "info"}>
                  {presentation.noticeText}
                </Notice>
              ) : null}

              {booking && bookingMeta ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-base font-extrabold text-slate-950">
                        {booking.turf.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {booking.turf.location}
                      </p>
                    </div>
                    <StatusBadge
                      label={bookingMeta.label}
                      tone={bookingMeta.tone}
                    />
                  </div>

                  <dl className="mt-4 grid gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                        Session
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
                        <CalendarDays
                          className="h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        {formatDateTime(booking.startAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                        Total amount
                      </dt>
                      <dd className="mt-1 font-extrabold text-slate-950">
                        {formatCurrency(booking.totalAmount)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/player" className="btn-primary px-5 py-2.5 text-sm">
                  Go to player dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                {bookingId ? (
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="btn-secondary px-5 py-2.5 text-sm"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Refresh status
                  </button>
                ) : null}

                <Link href="/turfs" className="btn-secondary px-5 py-2.5 text-sm">
                  Browse turfs
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
