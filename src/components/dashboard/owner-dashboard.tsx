"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  Clock3,
  ImageIcon,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  Notice,
  PaginationControls,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import {
  OwnerHoursModal,
  OwnerImagesModal,
  OwnerTurfFormModal,
} from "@/components/dashboard/owner-turf-modals";
import {
  ApiError,
  approveOwnerBooking,
  archiveOwnerTurf,
  getOwnerDashboard,
  listOwnerBookings,
  listOwnerTurfs,
  publishOwnerTurf,
  rejectOwnerBooking,
} from "@/lib/api";
import {
  bookingStatusMeta,
  BOOKING_STATUS_OPTIONS,
  formatDateTime,
  turfStatusMeta,
} from "@/lib/dashboard";
import { formatCurrency, formatHourRange } from "@/lib/format";
import type {
  BookingStatus,
  OwnerBooking,
  OwnerDashboard as OwnerDashboardData,
  OwnerTurf,
  PaginationMeta,
} from "@/types/api";

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: 9,
  total: 0,
  totalPages: 1,
};

type OwnerTab = "overview" | "turfs" | "bookings";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function TurfHoursSummary({ turf }: { turf: OwnerTurf }) {
  const openDays = [...turf.operatingHours]
    .filter((hour) => !hour.isClosed)
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek);

  if (openDays.length === 0) {
    return <span>No open days configured</span>;
  }

  const first = openDays[0];
  return (
    <span>
      {openDays.length} open {openDays.length === 1 ? "day" : "days"} ·{" "}
      {formatHourRange(first.opensAtMinute, first.closesAtMinute)}
    </span>
  );
}

export function OwnerDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState<OwnerTab>("overview");
  const [dashboard, setDashboard] = useState<OwnerDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [turfs, setTurfs] = useState<OwnerTurf[]>([]);
  const [turfMeta, setTurfMeta] = useState<PaginationMeta>(EMPTY_META);
  const [turfPage, setTurfPage] = useState(1);
  const [turfLoading, setTurfLoading] = useState(true);
  const [turfError, setTurfError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<OwnerBooking[]>([]);
  const [bookingMeta, setBookingMeta] = useState<PaginationMeta>({
    ...EMPTY_META,
    limit: 10,
  });
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingFilter, setBookingFilter] = useState<BookingStatus | "">("");
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [turfFormState, setTurfFormState] = useState<{
    open: boolean;
    turf: OwnerTurf | null;
  }>({ open: false, turf: null });
  const [hoursTurf, setHoursTurf] = useState<OwnerTurf | null>(null);
  const [imagesTurf, setImagesTurf] = useState<OwnerTurf | null>(null);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "info"; text: string } | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getOwnerDashboard()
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

    listOwnerTurfs({ page: turfPage, limit: 9 })
      .then((result) => {
        if (active) {
          setTurfs(result.turfs);
          setTurfMeta(result.meta);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setTurfError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setTurfLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [turfPage, refreshKey]);

  useEffect(() => {
    let active = true;

    listOwnerBookings({
      page: bookingPage,
      limit: 10,
      status: bookingFilter || undefined,
    })
      .then((result) => {
        if (active) {
          setBookings(result.bookings);
          setBookingMeta(result.meta);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setBookingError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setBookingLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [bookingPage, bookingFilter, refreshKey]);

  function refresh() {
    setDashboardLoading(true);
    setDashboardError(null);
    setTurfLoading(true);
    setTurfError(null);
    setBookingLoading(true);
    setBookingError(null);
    setRefreshKey((value) => value + 1);
  }

  function changeTurfPage(nextPage: number) {
    setTurfLoading(true);
    setTurfError(null);
    setTurfPage(nextPage);
  }

  function changeBookingPage(nextPage: number) {
    setBookingLoading(true);
    setBookingError(null);
    setBookingPage(nextPage);
  }

  function replaceTurf(updated: OwnerTurf) {
    setTurfs((current) =>
      current.map((turf) => (turf.id === updated.id ? updated : turf)),
    );
  }

  async function handlePublish(turf: OwnerTurf) {
    setActionKey(`publish:${turf.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await publishOwnerTurf(turf.id);
      replaceTurf(updated);
      setNotice({ tone: "success", text: `"${updated.name}" is now published.` });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  async function handleArchive(turf: OwnerTurf) {
    if (
      !window.confirm(
        `Archive "${turf.name}"? It will become inactive and disappear from the public directory. As an owner you cannot republish an inactive turf; an admin must restore it to draft first.`,
      )
    ) {
      return;
    }

    setActionKey(`archive:${turf.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await archiveOwnerTurf(turf.id);
      replaceTurf(updated);
      setNotice({
        tone: "info",
        text: `"${updated.name}" was archived and is now inactive.`,
      });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  async function handleBookingAction(
    booking: OwnerBooking,
    action: "approve" | "reject",
  ) {
    const label = action === "approve" ? "Approve" : "Reject";
    if (
      !window.confirm(
        `${label} ${booking.player.name}'s booking request for ${booking.turf.name}?`,
      )
    ) {
      return;
    }

    setActionKey(`${action}:${booking.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated =
        action === "approve"
          ? await approveOwnerBooking(booking.id)
          : await rejectOwnerBooking(booking.id);
      setBookings((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({
        tone: action === "approve" ? "success" : "info",
        text:
          action === "approve"
            ? "Booking approved. The player can now pay."
            : "Booking request rejected.",
      });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  const pendingCount = dashboard?.bookingsByStatus.PENDING ?? 0;

  const tabs: { id: OwnerTab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "turfs", label: "My turfs", count: dashboard?.ownedTurfCount },
    { id: "bookings", label: "Booking requests", count: pendingCount },
  ];

  return (
    <div className="section-shell py-10 sm:py-14">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800 uppercase">
            Owner portal
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            {user ? `${user.name}'s venues` : "Your venues"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Manage turf listings and weekly hours, respond to incoming booking requests, and
            track revenue from paid bookings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary px-5 py-2.5 text-sm"
            onClick={() => {
              setActionError(null);
              setTurfFormState({ open: true, turf: null });
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add turf
          </button>
          <button
            type="button"
            className="btn-secondary px-5 py-2.5 text-sm"
            onClick={refresh}
            disabled={dashboardLoading || turfLoading || bookingLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${
                dashboardLoading || turfLoading || bookingLoading ? "animate-spin" : ""
              }`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        {actionError ? <Notice tone="error">{actionError}</Notice> : null}
      </div>

      <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Owner sections">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
              tab === item.id
                ? "bg-emerald-800 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/60"
            }`}
          >
            {item.label}
            {item.count !== undefined ? (
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  tab === item.id
                    ? "bg-white/15 text-lime-200"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <section className="mt-6 space-y-6" role="tabpanel">
          {dashboardError ? (
            <ErrorBlock message={dashboardError} onRetry={refresh} />
          ) : dashboardLoading && !dashboard ? (
            <LoadingBlock label="Loading your owner dashboard…" />
          ) : dashboard ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Owned turfs"
                  value={dashboard.ownedTurfCount}
                  detail="Draft, published, and inactive venues."
                  icon={Building2}
                />
                <StatCard
                  label="Total bookings"
                  value={dashboard.totalBookings}
                  detail="All requests across your turfs."
                  icon={CalendarDays}
                />
                <StatCard
                  label="Awaiting your response"
                  value={pendingCount}
                  detail="Pending requests that can still expire."
                  icon={Clock3}
                />
                <StatCard
                  label="Revenue"
                  value={formatCurrency(dashboard.revenue)}
                  detail="Total from successful payments only."
                  icon={Wallet}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="card p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                        Recent bookings
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Latest activity across your venues.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary px-4 py-2 text-xs"
                      onClick={() => setTab("bookings")}
                    >
                      View all requests
                    </button>
                  </div>
                  <div className="mt-5">
                    {dashboard.recentBookings.length === 0 ? (
                      <EmptyBlock
                        title="No bookings yet"
                        description="Publish a turf so players can send booking requests."
                      />
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {dashboard.recentBookings.map((booking) => {
                          const meta = bookingStatusMeta(booking.status);
                          return (
                            <li
                              key={booking.id}
                              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {booking.turf.name}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {booking.player.name} · {formatDateTime(booking.startAt)}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <StatusBadge label={meta.label} tone={meta.tone} />
                                <span className="text-sm font-extrabold text-slate-900">
                                  {formatCurrency(booking.totalAmount)}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <aside className="card p-5 sm:p-7">
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                    Booking status breakdown
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Counts from all bookings on your turfs.
                  </p>
                  <dl className="mt-5 space-y-2.5">
                    {BOOKING_STATUS_OPTIONS.map((status) => {
                      const meta = bookingStatusMeta(status);
                      return (
                        <div
                          key={status}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5"
                        >
                          <dt>
                            <StatusBadge label={meta.label} tone={meta.tone} />
                          </dt>
                          <dd className="text-sm font-extrabold text-slate-900">
                            {dashboard.bookingsByStatus[status]}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </aside>
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {tab === "turfs" ? (
        <section className="mt-6" role="tabpanel">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                  My turfs
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create drafts, edit details, publish, archive, and set weekly hours.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary px-4 py-2.5 text-sm"
                onClick={() => {
                  setActionError(null);
                  setTurfFormState({ open: true, turf: null });
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add turf
              </button>
            </div>
            <div className="mt-5">
              {turfError ? (
                <ErrorBlock message={turfError} onRetry={refresh} />
              ) : turfLoading && turfs.length === 0 ? (
                <LoadingBlock label="Loading your turfs…" />
              ) : turfs.length === 0 ? (
                <EmptyBlock
                  title="No turfs yet"
                  description="Create your first venue as a draft, configure its hours, then publish it to the directory."
                  action={
                    <button
                      type="button"
                      className="btn-primary px-5 py-2.5 text-sm"
                      onClick={() => setTurfFormState({ open: true, turf: null })}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add your first turf
                    </button>
                  }
                />
              ) : (
                <div
                  className={`grid gap-4 lg:grid-cols-2 ${turfLoading ? "opacity-60" : ""}`}
                  aria-busy={turfLoading}
                >
                  {turfs.map((turf) => {
                    const meta = turfStatusMeta(turf.status);
                    const publishBusy = actionKey === `publish:${turf.id}`;
                    const archiveBusy = actionKey === `archive:${turf.id}`;
                    const busy = publishBusy || archiveBusy;

                    return (
                      <article
                        key={turf.id}
                        className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                              {turf.name}
                            </h3>
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {turf.location}
                            </p>
                          </div>
                          <StatusBadge label={meta.label} tone={meta.tone} />
                        </div>
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
                          {turf.description}
                        </p>
                        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50/70 p-3.5 text-sm">
                          <div>
                            <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Hourly rate
                            </dt>
                            <dd className="mt-0.5 font-extrabold text-slate-900">
                              {formatCurrency(turf.hourlyRate)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Time zone
                            </dt>
                            <dd className="mt-0.5 truncate font-semibold text-slate-800">
                              {turf.timeZone}
                            </dd>
                          </div>
                          <div className="col-span-2">
                            <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Weekly hours
                            </dt>
                            <dd className="mt-0.5 text-xs font-semibold text-slate-700">
                              <TurfHoursSummary turf={turf} />
                            </dd>
                          </div>
                        </dl>
                        {turf.status === "INACTIVE" ? (
                          <p className="mt-3 text-xs leading-5 text-slate-500">
                            Inactive turf. Ask an administrator to restore it to draft before
                            publishing again.
                          </p>
                        ) : null}
                        {turf.status === "DRAFT" ? (
                          <p className="mt-3 text-xs leading-5 text-slate-500">
                            Drafts are only visible to you. Set weekly hours with at least
                            one open day before publishing.
                          </p>
                        ) : null}
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                          <button
                            type="button"
                            className="btn-secondary px-4 py-2 text-xs"
                            onClick={() => {
                              setActionError(null);
                              setTurfFormState({ open: true, turf });
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-secondary px-4 py-2 text-xs"
                            onClick={() => {
                              setActionError(null);
                              setHoursTurf(turf);
                            }}
                          >
                            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                            Hours
                          </button>
                          <button
                            type="button"
                            className="btn-secondary px-4 py-2 text-xs"
                            onClick={() => {
                              setActionError(null);
                              setImagesTurf(turf);
                            }}
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            Images ({turf.images.length})
                          </button>
                          {turf.status === "DRAFT" ? (
                            <button
                              type="button"
                              className="btn-primary px-4 py-2 text-xs"
                              onClick={() => handlePublish(turf)}
                              disabled={busy}
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              {publishBusy ? "Publishing…" : "Publish"}
                            </button>
                          ) : null}
                          {turf.status !== "INACTIVE" ? (
                            <button
                              type="button"
                              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                              onClick={() => handleArchive(turf)}
                              disabled={busy}
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              {archiveBusy ? "Archiving…" : "Archive"}
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              <PaginationControls
                meta={turfMeta}
                onPageChange={changeTurfPage}
                disabled={turfLoading}
              />
            </div>
          </div>
        </section>
      ) : null}

      {tab === "bookings" ? (
        <section className="mt-6" role="tabpanel">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                  Incoming booking requests
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Approve pending requests so players can pay. Times are shown in your
                  device&apos;s local time zone.
                </p>
              </div>
              <div>
                <label htmlFor="owner-booking-status" className="sr-only">
                  Filter requests by status
                </label>
                <select
                  id="owner-booking-status"
                  className="input-field h-11 w-full min-w-52 sm:w-auto"
                  value={bookingFilter}
                  onChange={(event) => {
                    setBookingLoading(true);
                    setBookingError(null);
                    setBookingFilter(event.target.value as BookingStatus | "");
                    setBookingPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  {BOOKING_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {bookingStatusMeta(status).label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5">
              {bookingError ? (
                <ErrorBlock message={bookingError} onRetry={refresh} />
              ) : bookingLoading && bookings.length === 0 ? (
                <LoadingBlock label="Loading booking requests…" />
              ) : bookings.length === 0 ? (
                <EmptyBlock
                  title="No booking requests found"
                  description={
                    bookingFilter
                      ? "No requests match this status filter."
                      : "When players request your turfs, their bookings will appear here."
                  }
                />
              ) : (
                <div
                  className={`space-y-4 ${bookingLoading ? "opacity-60" : ""}`}
                  aria-busy={bookingLoading}
                >
                  {bookings.map((booking) => {
                    const meta = bookingStatusMeta(booking.status);
                    const approveBusy = actionKey === `approve:${booking.id}`;
                    const rejectBusy = actionKey === `reject:${booking.id}`;
                    const busy = approveBusy || rejectBusy;

                    return (
                      <article
                        key={booking.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                                {booking.turf.name}
                              </h3>
                              <StatusBadge label={meta.label} tone={meta.tone} />
                            </div>
                            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="font-semibold text-slate-800">
                                {booking.player.name}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span>{booking.player.email}</span>
                            </p>
                            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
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
                            <div className="text-lg font-black tracking-tight text-slate-950">
                              {formatCurrency(booking.totalAmount)}
                            </div>
                            <p className="text-xs text-slate-500">
                              Request expires {formatDateTime(booking.expiresAt)}
                            </p>
                            {booking.status === "PENDING" ? (
                              <div className="flex flex-wrap gap-2 lg:justify-end">
                                <button
                                  type="button"
                                  className="btn-primary px-4 py-2 text-xs"
                                  onClick={() => handleBookingAction(booking, "approve")}
                                  disabled={busy}
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  {approveBusy ? "Approving…" : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                                  onClick={() => handleBookingAction(booking, "reject")}
                                  disabled={busy}
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  {rejectBusy ? "Rejecting…" : "Reject"}
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              <PaginationControls
                meta={bookingMeta}
                onPageChange={changeBookingPage}
                disabled={bookingLoading}
              />
            </div>
          </div>
        </section>
      ) : null}

      {turfFormState.open ? (
        <OwnerTurfFormModal
          key={turfFormState.turf?.id ?? "new-turf"}
          turf={turfFormState.turf}
          onClose={() => setTurfFormState({ open: false, turf: null })}
          onSaved={(saved) => {
            setTurfFormState({ open: false, turf: null });
            replaceTurf(saved);
            setNotice({
              tone: "success",
              text: turfFormState.turf
                ? `"${saved.name}" was updated.`
                : `"${saved.name}" was created as a draft.`,
            });
            refresh();
          }}
        />
      ) : null}

      {hoursTurf ? (
        <OwnerHoursModal
          key={hoursTurf.id}
          turf={hoursTurf}
          onClose={() => setHoursTurf(null)}
          onSaved={(hours) => {
            const updated = { ...hoursTurf, operatingHours: hours };
            replaceTurf(updated);
            setHoursTurf(null);
            setNotice({
              tone: "success",
              text: `Weekly hours for "${updated.name}" were saved.`,
            });
            refresh();
          }}
        />
      ) : null}

      {imagesTurf ? (
        <OwnerImagesModal
          key={imagesTurf.id}
          turf={imagesTurf}
          onClose={() => setImagesTurf(null)}
          onUpdated={(images) => {
            const updated = { ...imagesTurf, images };
            setImagesTurf(updated);
            replaceTurf(updated);
          }}
        />
      ) : null}
    </div>
  );
}
