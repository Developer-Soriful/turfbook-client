"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CircleCheckBig,
  Clock3,
  CreditCard,
  Eye,
  MapPin,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  Modal,
  Notice,
  PaginationControls,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import {
  ApiError,
  BOOKING_STATUSES,
  cancelBookingRequest,
  getPlayerBooking,
  getPlayerDashboard,
  initiatePaymentRequest,
  listPlayerBookings,
} from "@/lib/api";
import {
  bookingStatusMeta,
  canCancelBooking,
  canPayBooking,
  derivePaymentDisplay,
  formatDateTime,
  isActivePaymentAttempt,
  paymentStatusLabel,
} from "@/lib/dashboard";
import { formatCurrency } from "@/lib/format";
import type {
  BookingStatus,
  PaginationMeta,
  PaymentDto,
  PaymentStatus,
  PlayerBooking,
  PlayerDashboard as PlayerDashboardData,
} from "@/types/api";

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function PaymentSnapshot({
  paymentsByStatus,
}: {
  paymentsByStatus: Record<PaymentStatus, number>;
}) {
  const keys: PaymentStatus[] = [
    "SUCCESS",
    "PENDING",
    "INITIATED",
    "FAILED",
    "EXPIRED",
    "REFUNDED",
    "INITIATION_UNKNOWN",
  ];
  const visible = keys.filter((key) => (paymentsByStatus[key] ?? 0) > 0);

  return (
    <div className="card p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-950">
            Payment snapshot
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Counts from all payment records attached to your bookings.
          </p>
        </div>
        <Wallet className="h-5 w-5 text-emerald-700" aria-hidden="true" />
      </div>
      {visible.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No payment attempts yet.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {visible.map((status) => (
            <span
              key={status}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              {paymentStatusLabel(status)}
              <span className="rounded-full bg-white px-2 py-0.5 text-slate-900 ring-1 ring-slate-200">
                {paymentsByStatus[status]}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function PlayerDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<PlayerDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<PlayerBooking[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "">("");
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<PlayerBooking | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "info"; text: string } | null>(
    null,
  );
  const [payments, setPayments] = useState<Record<string, PaymentDto>>({});
  const [paymentConflicts, setPaymentConflicts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;

    getPlayerDashboard()
      .then((data) => {
        if (active) {
          setDashboard(data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setDashboardError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setDashboardLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;

    listPlayerBookings({
      page,
      limit: 10,
      status: statusFilter || undefined,
    })
      .then((result) => {
        if (active) {
          setBookings(result.bookings);
          setMeta(result.meta);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setListError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setListLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, statusFilter, refreshKey]);

  function refresh() {
    setDashboardLoading(true);
    setDashboardError(null);
    setListLoading(true);
    setListError(null);
    setPaymentConflicts({});
    setRefreshKey((value) => value + 1);
  }

  function changePage(nextPage: number) {
    setListLoading(true);
    setListError(null);
    setPage(nextPage);
  }

  async function openDetails(booking: PlayerBooking) {
    setSelected(booking);
    setActionError(null);
    setDetailsLoading(true);

    try {
      const fresh = await getPlayerBooking(booking.id);
      setSelected(fresh);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleCancel(booking: PlayerBooking) {
    if (
      !window.confirm(
        "Cancel this booking request? This action cannot be undone.",
      )
    ) {
      return;
    }

    setActionKey(`cancel:${booking.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await cancelBookingRequest(booking.id);
      setSelected((current) => (current?.id === booking.id ? updated : current));
      setNotice({ tone: "success", text: "Booking cancelled." });
      refresh();
    } catch (error) {
      const message = errorMessage(error);
      setActionError(message);
      setNotice({ tone: "info", text: message });
    } finally {
      setActionKey(null);
    }
  }

  function isPaymentInProgress(bookingId: string): boolean {
    if (paymentConflicts[bookingId]) {
      return true;
    }

    const localPayment = payments[bookingId];
    return localPayment ? isActivePaymentAttempt(localPayment.status) : false;
  }

  async function handlePay(booking: PlayerBooking) {
    if (isPaymentInProgress(booking.id)) {
      return;
    }

    setActionKey(`pay:${booking.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${booking.id}-${Date.now()}`;
      const result = await initiatePaymentRequest(booking.id, idempotencyKey);
      setPayments((current) => ({ ...current, [booking.id]: result.payment }));

      if (result.redirectUrl) {
        setNotice({
          tone: "info",
          text: "Payment session created. Redirecting to the secure gateway…",
        });
        window.location.assign(result.redirectUrl);
        return;
      }

      setNotice({
        tone: result.payment.status === "SUCCESS" ? "success" : "info",
        text: `Payment ${paymentStatusLabel(result.payment.status).toLowerCase()}. No gateway redirect was returned. There is no payment lookup endpoint, so this reflects the initiation response only.`,
      });
      refresh();
    } catch (error) {
      if (error instanceof ApiError && error.code === "PAYMENT_ALREADY_IN_PROGRESS") {
        setPaymentConflicts((current) => ({ ...current, [booking.id]: true }));
      }
      const message = errorMessage(error);
      setActionError(message);
      setNotice({ tone: "info", text: message });
    } finally {
      setActionKey(null);
    }
  }

  const counts = dashboard?.bookingsByStatus;
  const selectedPayment = selected ? payments[selected.id] : null;
  const selectedPaymentInProgress = selected ? isPaymentInProgress(selected.id) : false;

  return (
    <div className="section-shell py-10 sm:py-14">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800 uppercase">
            Player hub
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            {user ? `Welcome back, ${user.name}` : "Your bookings"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Track booking requests, cancel eligible reservations, and complete payment once a
            venue approves your request.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/turfs" className="btn-primary px-5 py-2.5 text-sm">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Book a turf
          </Link>
          <button
            type="button"
            onClick={refresh}
            className="btn-secondary px-5 py-2.5 text-sm"
            disabled={listLoading || dashboardLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${listLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        {actionError && !selected ? <Notice tone="error">{actionError}</Notice> : null}
      </div>

      {dashboardError ? (
        <div className="mt-6">
          <ErrorBlock message={dashboardError} onRetry={refresh} />
        </div>
      ) : dashboardLoading && !dashboard ? (
        <div className="mt-8">
          <LoadingBlock label="Loading your dashboard…" />
        </div>
      ) : dashboard ? (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total bookings"
              value={dashboard.totalBookings}
              detail="All booking requests you have made."
              icon={CalendarDays}
            />
            <StatCard
              label="Awaiting approval"
              value={counts?.PENDING ?? 0}
              detail="Owners still need to respond."
              icon={Clock3}
            />
            <StatCard
              label="Approved · payment due"
              value={counts?.APPROVED ?? 0}
              detail="Pay to confirm these reservations."
              icon={CreditCard}
            />
            <StatCard
              label="Paid or completed"
              value={(counts?.PAID ?? 0) + (counts?.COMPLETED ?? 0)}
              detail="Confirmed reservations."
              icon={CircleCheckBig}
            />
          </div>
          <div className="mt-4">
            <PaymentSnapshot paymentsByStatus={dashboard.paymentsByStatus} />
          </div>
        </>
      ) : null}

      <section className="card mt-8 p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
              Booking history
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Dates and times are shown in your device&apos;s local time zone.
            </p>
          </div>
          <div>
            <label htmlFor="player-booking-status" className="sr-only">
              Filter bookings by status
            </label>
            <select
              id="player-booking-status"
              className="input-field h-11 w-full min-w-52 sm:w-auto"
              value={statusFilter}
              onChange={(event) => {
                setListLoading(true);
                setListError(null);
                setStatusFilter(event.target.value as BookingStatus | "");
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {BOOKING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {bookingStatusMeta(status).label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          {listError ? (
            <ErrorBlock message={listError} onRetry={refresh} />
          ) : listLoading && bookings.length === 0 ? (
            <LoadingBlock label="Loading bookings…" />
          ) : bookings.length === 0 ? (
            <EmptyBlock
              title="No bookings found"
              description={
                statusFilter
                  ? "No bookings match this status filter. Try another status."
                  : "You have not requested a booking yet. Browse published turfs to get started."
              }
              action={
                <Link href="/turfs" className="btn-primary px-5 py-2.5 text-sm">
                  Explore turfs
                </Link>
              }
            />
          ) : (
            <div
              className={`space-y-4 ${listLoading ? "opacity-60" : ""}`}
              aria-busy={listLoading}
            >
              {bookings.map((booking) => {
                const paymentInProgress = isPaymentInProgress(booking.id);
                const payment = derivePaymentDisplay(
                  booking,
                  payments[booking.id] ?? null,
                  paymentInProgress,
                );
                const bookingMeta = bookingStatusMeta(booking.status);
                const cancelBusy = actionKey === `cancel:${booking.id}`;
                const payBusy = actionKey === `pay:${booking.id}`;
                const busy = cancelBusy || payBusy;

                return (
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-200"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                            {booking.turf.name}
                          </h3>
                          <StatusBadge label={bookingMeta.label} tone={bookingMeta.tone} />
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {booking.turf.location}
                        </p>
                        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Starts
                            </dt>
                            <dd className="mt-0.5 font-semibold text-slate-800">
                              {formatDateTime(booking.startAt)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Ends
                            </dt>
                            <dd className="mt-0.5 font-semibold text-slate-800">
                              {formatDateTime(booking.endAt)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="flex flex-col gap-3 lg:items-end">
                        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                          <StatusBadge label={payment.label} tone={payment.tone} />
                          <span className="text-lg font-black tracking-tight text-slate-950">
                            {formatCurrency(booking.totalAmount)}
                          </span>
                        </div>
                        <p className="max-w-md text-xs leading-5 text-slate-500 lg:text-right">
                          Payment: {payment.note}
                        </p>
                        <div className="flex flex-wrap gap-2 lg:justify-end">
                          <button
                            type="button"
                            className="btn-secondary px-4 py-2 text-xs"
                            onClick={() => openDetails(booking)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Details
                          </button>
                          {canPayBooking(booking.status) ? (
                            <button
                              type="button"
                              className="btn-primary px-4 py-2 text-xs"
                              onClick={() => handlePay(booking)}
                              disabled={busy || paymentInProgress}
                            >
                              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                              {payBusy
                                ? "Starting payment…"
                                : paymentInProgress
                                  ? "Payment in progress"
                                  : "Pay now"}
                            </button>
                          ) : null}
                          {canCancelBooking(booking.status) ? (
                            <button
                              type="button"
                              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                              onClick={() => handleCancel(booking)}
                              disabled={busy}
                            >
                              {cancelBusy ? "Cancelling…" : "Cancel booking"}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <PaginationControls
            meta={meta}
            onPageChange={changePage}
            disabled={listLoading}
          />
        </div>
      </section>

      <Modal
        open={selected !== null}
        title={selected ? selected.turf.name : "Booking details"}
        description={
          selected
            ? `Booking ${selected.id}`
            : undefined
        }
        onClose={() => {
          setSelected(null);
          setActionError(null);
        }}
        wide
        footer={
          selected ? (
            <>
              <button
                type="button"
                className="btn-secondary px-5 py-2.5 text-sm"
                onClick={() => {
                  setSelected(null);
                  setActionError(null);
                }}
              >
                Close
              </button>
              {canPayBooking(selected.status) ? (
                <button
                  type="button"
                  className="btn-primary px-5 py-2.5 text-sm"
                  onClick={() => handlePay(selected)}
                  disabled={
                    actionKey === `pay:${selected.id}` || selectedPaymentInProgress
                  }
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  {actionKey === `pay:${selected.id}`
                    ? "Starting payment…"
                    : selectedPaymentInProgress
                      ? "Payment in progress"
                      : "Pay now"}
                </button>
              ) : null}
              {canCancelBooking(selected.status) ? (
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={() => handleCancel(selected)}
                  disabled={actionKey === `cancel:${selected.id}`}
                >
                  {actionKey === `cancel:${selected.id}`
                    ? "Cancelling…"
                    : "Cancel booking"}
                </button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            {detailsLoading ? <LoadingBlock label="Refreshing booking details…" /> : null}
            {actionError ? <Notice tone="error">{actionError}</Notice> : null}
            {actionKey?.startsWith("pay:") ? (
              <Notice tone="info">
                Contacting the payment gateway. Keep this window open.
              </Notice>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={bookingStatusMeta(selected.status).label}
                tone={bookingStatusMeta(selected.status).tone}
              />
              <StatusBadge
                label={
                  derivePaymentDisplay(
                    selected,
                    selectedPayment,
                    selectedPaymentInProgress,
                  ).label
                }
                tone={
                  derivePaymentDisplay(
                    selected,
                    selectedPayment,
                    selectedPaymentInProgress,
                  ).tone
                }
              />
            </div>
            <p className="text-xs leading-5 text-slate-500">
              {
                derivePaymentDisplay(
                  selected,
                  selectedPayment,
                  selectedPaymentInProgress,
                ).note
              }
            </p>
            <dl className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Turf
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {selected.turf.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Location
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {selected.turf.location}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Starts
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(selected.startAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Ends
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(selected.endAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Hourly rate
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatCurrency(selected.hourlyRateSnapshot)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Total amount
                </dt>
                <dd className="mt-1 font-black text-slate-950">
                  {formatCurrency(selected.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Requested
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(selected.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Expires
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(selected.expiresAt)}
                </dd>
              </div>
              {selected.approvedAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Approved
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.approvedAt)}
                  </dd>
                </div>
              ) : null}
              {selected.paidAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Paid
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.paidAt)}
                  </dd>
                </div>
              ) : null}
              {selected.cancelledAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Cancelled
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.cancelledAt)}
                  </dd>
                </div>
              ) : null}
              {selected.rejectedAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Rejected
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.rejectedAt)}
                  </dd>
                </div>
              ) : null}
              {selected.completedAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Completed
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.completedAt)}
                  </dd>
                </div>
              ) : null}
              {selected.expiredAt ? (
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Expired
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatDateTime(selected.expiredAt)}
                  </dd>
                </div>
              ) : null}
              {selected.cancellationReason ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Cancellation reason
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {selected.cancellationReason}
                  </dd>
                </div>
              ) : null}
            </dl>
            {selectedPayment ? (
              <dl className="grid gap-4 rounded-2xl border border-slate-200 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Payment status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {paymentStatusLabel(selectedPayment.status)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Payment amount
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {formatCurrency(selectedPayment.amount)} · {selectedPayment.currency}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Payment ID
                  </dt>
                  <dd className="mt-1 font-mono text-xs break-all text-slate-700">
                    {selectedPayment.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    Transaction ID
                  </dt>
                  <dd className="mt-1 font-mono text-xs break-all text-slate-700">
                    {selectedPayment.transactionId || "—"}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
