"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  Ban,
  Building2,
  CalendarDays,
  CreditCard,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Users,
  Wallet,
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
  ApiError,
  BOOKING_STATUSES,
  getAdminDashboard,
  listAdminBookings,
  listAdminPayments,
  listAdminTurfs,
  listUsers,
  PAYMENT_STATUSES,
  updateAdminTurfStatus,
  updateUserRole,
  updateUserStatus,
} from "@/lib/api";
import {
  bookingStatusMeta,
  formatDateTime,
  paymentStatusMeta,
  TURF_STATUS_OPTIONS,
  TURF_STATUS_TRANSITIONS,
  turfStatusMeta,
  type BadgeTone,
} from "@/lib/dashboard";
import { formatCurrency, roleLabel } from "@/lib/format";
import type {
  AdminBooking,
  AdminDashboard as AdminDashboardData,
  AdminPayment,
  AdminPaymentListQuery,
  AdminTurf,
  AdminUser,
  BookingStatus,
  DashboardActivity,
  PaginationMeta,
  PaymentStatus,
  TurfStatus,
  UserRole,
} from "@/types/api";

type AdminTab = "overview" | "users" | "turfs" | "bookings" | "payments";

const EMPTY_USER_META: PaginationMeta = {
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

function roleTone(role: UserRole): BadgeTone {
  switch (role) {
    case "ADMIN":
      return "violet";
    case "OWNER":
      return "emerald";
    case "PLAYER":
      return "slate";
  }
}

function activityBadge(item: DashboardActivity): { label: string; tone: BadgeTone } {
  if (item.type === "BOOKING") {
    const meta = bookingStatusMeta(item.status);
    return { label: `Booking · ${meta.label}`, tone: meta.tone };
  }
  const meta = paymentStatusMeta(item.status);
  return { label: `Payment · ${meta.label}`, tone: meta.tone };
}

function ActivityList({ items }: { items: DashboardActivity[] }) {
  if (items.length === 0) {
    return (
      <EmptyBlock
        title="No recent activity"
        description="New bookings and payment attempts will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const badge = activityBadge(item);
        return (
          <li
            key={`${item.type}-${item.id}`}
            className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={badge.label} tone={badge.tone} />
                <span className="text-xs font-semibold text-slate-500">
                  {formatDateTime(item.createdAt)}
                </span>
              </div>
              {item.type === "BOOKING" ? (
                <p className="mt-1.5 text-sm text-slate-600">
                  Booking{" "}
                  <span className="font-mono text-xs text-slate-500">{item.id}</span> ·{" "}
                  <span className="font-bold text-slate-900">
                    {formatCurrency(item.totalAmount)}
                  </span>
                </p>
              ) : (
                <p className="mt-1.5 text-sm text-slate-600">
                  Payment{" "}
                  <span className="font-mono text-xs text-slate-500">{item.id}</span> for
                  booking{" "}
                  <span className="font-mono text-xs text-slate-500">{item.bookingId}</span>{" "}
                  ·{" "}
                  <span className="font-bold text-slate-900">
                    {formatCurrency(item.amount)} {item.currency}
                  </span>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState<AdminTab>("overview");

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userMeta, setUserMeta] = useState<PaginationMeta>(EMPTY_USER_META);
  const [userPage, setUserPage] = useState(1);
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | "">("");
  const [userBlockedFilter, setUserBlockedFilter] = useState<"" | "true" | "false">("");
  const [userLoading, setUserLoading] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  const [turfs, setTurfs] = useState<AdminTurf[]>([]);
  const [turfMeta, setTurfMeta] = useState<PaginationMeta>(EMPTY_USER_META);
  const [turfPage, setTurfPage] = useState(1);
  const [turfSearchInput, setTurfSearchInput] = useState("");
  const [turfSearch, setTurfSearch] = useState("");
  const [turfStatusFilter, setTurfStatusFilter] = useState<TurfStatus | "">("");
  const [turfLoading, setTurfLoading] = useState(true);
  const [turfError, setTurfError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [bookingMeta, setBookingMeta] = useState<PaginationMeta>(EMPTY_USER_META);
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingSearchInput, setBookingSearchInput] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | "">("");
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [paymentMeta, setPaymentMeta] = useState<PaginationMeta>(EMPTY_USER_META);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentSearchInput, setPaymentSearchInput] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | "">("");
  const [paymentSortBy, setPaymentSortBy] =
    useState<NonNullable<AdminPaymentListQuery["sortBy"]>>("createdAt");
  const [paymentSortOrder, setPaymentSortOrder] = useState<"asc" | "desc">("desc");
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "info"; text: string } | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getAdminDashboard()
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

    listUsers({
      page: userPage,
      limit: 10,
      search: userSearch || undefined,
      role: userRoleFilter || undefined,
      isBlocked: userBlockedFilter || undefined,
    })
      .then((result) => {
        if (active) {
          setUsers(result.users);
          setUserMeta(result.meta);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setUserError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setUserLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [userPage, userSearch, userRoleFilter, userBlockedFilter, refreshKey]);

  useEffect(() => {
    let active = true;

    listAdminTurfs({
      page: turfPage,
      limit: 10,
      search: turfSearch || undefined,
      status: turfStatusFilter || undefined,
    })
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
  }, [turfPage, turfSearch, turfStatusFilter, refreshKey]);

  useEffect(() => {
    if (!notice && !actionError) {
      return;
    }
    const timer = window.setTimeout(() => {
      setNotice(null);
      setActionError(null);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [notice, actionError]);

  useEffect(() => {
    let active = true;

    listAdminBookings({
      page: bookingPage,
      limit: 10,
      search: bookingSearch || undefined,
      status: bookingStatusFilter || undefined,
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
  }, [bookingPage, bookingSearch, bookingStatusFilter, refreshKey]);

  useEffect(() => {
    let active = true;

    listAdminPayments({
      page: paymentPage,
      limit: 10,
      search: paymentSearch || undefined,
      status: paymentStatusFilter || undefined,
      sortBy: paymentSortBy,
      sortOrder: paymentSortOrder,
    })
      .then((result) => {
        if (active) {
          setPayments(result.payments);
          setPaymentMeta(result.meta);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setPaymentError(errorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setPaymentLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [paymentPage, paymentSearch, paymentStatusFilter, paymentSortBy, paymentSortOrder, refreshKey]);

  function refresh() {
    setDashboardLoading(true);
    setDashboardError(null);
    setUserLoading(true);
    setUserError(null);
    setTurfLoading(true);
    setTurfError(null);
    setBookingLoading(true);
    setBookingError(null);
    setPaymentLoading(true);
    setPaymentError(null);
    setRefreshKey((value) => value + 1);
  }

  function changeBookingPage(nextPage: number) {
    setBookingLoading(true);
    setBookingError(null);
    setBookingPage(nextPage);
  }

  function submitBookingSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = bookingSearchInput.trim();
    setBookingLoading(true);
    setBookingError(null);
    if (nextSearch === bookingSearch && bookingPage === 1) {
      setRefreshKey((value) => value + 1);
      return;
    }
    setBookingSearch(nextSearch);
    setBookingPage(1);
  }

  function changeUserPage(nextPage: number) {
    setUserLoading(true);
    setUserError(null);
    setUserPage(nextPage);
  }

  function changeTurfPage(nextPage: number) {
    setTurfLoading(true);
    setTurfError(null);
    setTurfPage(nextPage);
  }

  function changePaymentPage(nextPage: number) {
    setPaymentLoading(true);
    setPaymentError(null);
    setPaymentPage(nextPage);
  }

  function submitPaymentSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = paymentSearchInput.trim();
    setPaymentLoading(true);
    setPaymentError(null);
    if (nextSearch === paymentSearch && paymentPage === 1) {
      setRefreshKey((value) => value + 1);
      return;
    }
    setPaymentSearch(nextSearch);
    setPaymentPage(1);
  }

  function submitUserSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = userSearchInput.trim();
    setUserLoading(true);
    setUserError(null);
    if (nextSearch === userSearch && userPage === 1) {
      setRefreshKey((value) => value + 1);
      return;
    }
    setUserSearch(nextSearch);
    setUserPage(1);
  }

  function submitTurfSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = turfSearchInput.trim();
    setTurfLoading(true);
    setTurfError(null);
    if (nextSearch === turfSearch && turfPage === 1) {
      setRefreshKey((value) => value + 1);
      return;
    }
    setTurfSearch(nextSearch);
    setTurfPage(1);
  }

  async function handleRoleChange(target: AdminUser, role: UserRole) {
    if (role === target.role || target.id === currentUser?.id) {
      return;
    }

    if (
      !window.confirm(
        `Change ${target.name}'s role from ${roleLabel(target.role)} to ${roleLabel(role)}?`,
      )
    ) {
      return;
    }

    setActionKey(`role:${target.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await updateUserRole(target.id, role);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({
        tone: "success",
        text: `${updated.name} is now ${roleLabel(updated.role)}.`,
      });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  async function handleBlockToggle(target: AdminUser) {
    if (target.id === currentUser?.id) {
      return;
    }

    const nextBlocked = !target.isBlocked;
    if (
      !window.confirm(
        nextBlocked
          ? `Block ${target.name}? They will no longer be able to sign in or use the platform.`
          : `Unblock ${target.name} and restore their access?`,
      )
    ) {
      return;
    }

    setActionKey(`block:${target.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await updateUserStatus(target.id, nextBlocked);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({
        tone: nextBlocked ? "info" : "success",
        text: nextBlocked
          ? `${updated.name} has been blocked.`
          : `${updated.name} can sign in again.`,
      });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  async function handleTurfStatusChange(turf: AdminTurf, status: TurfStatus) {
    if (status === turf.status) {
      return;
    }

    if (
      !window.confirm(
        `Change "${turf.name}" from ${turfStatusMeta(turf.status).label.toLowerCase()} to ${turfStatusMeta(status).label.toLowerCase()}?`,
      )
    ) {
      return;
    }

    setActionKey(`turf:${turf.id}`);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await updateAdminTurfStatus(turf.id, status);
      setTurfs((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({
        tone: "success",
        text: `"${updated.name}" is now ${turfStatusMeta(updated.status).label.toLowerCase()}.`,
      });
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionKey(null);
    }
  }

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users", count: dashboard?.totalUsers },
    { id: "turfs", label: "Turfs", count: dashboard?.totalTurfs },
    { id: "bookings", label: "Bookings", count: dashboard?.totalBookings },
    { id: "payments", label: "Payments" },
  ];

  return (
    <div className="section-shell py-10 sm:py-14">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-800 uppercase">
            Admin console
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Platform oversight
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Monitor platform totals, manage user roles and account access, and moderate turf
            listing status.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary w-fit px-5 py-2.5 text-sm"
          onClick={refresh}
          disabled={
            dashboardLoading ||
            userLoading ||
            turfLoading ||
            bookingLoading ||
            paymentLoading
          }
        >
          <RefreshCw
            className={`h-4 w-4 ${
              dashboardLoading ||
              userLoading ||
              turfLoading ||
              bookingLoading ||
              paymentLoading
                ? "animate-spin"
                : ""
            }`}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        {actionError ? <Notice tone="error">{actionError}</Notice> : null}
      </div>

      <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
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
            <LoadingBlock label="Loading platform overview…" />
          ) : dashboard ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Total users"
                  value={dashboard.totalUsers}
                  detail={`${dashboard.usersByRole.PLAYER} players · ${dashboard.usersByRole.OWNER} owners · ${dashboard.usersByRole.ADMIN} admins`}
                  icon={Users}
                />
                <StatCard
                  label="Blocked accounts"
                  value={dashboard.blockedUsers}
                  detail="Users currently unable to sign in."
                  icon={UserX}
                />
                <StatCard
                  label="Total turfs"
                  value={dashboard.totalTurfs}
                  detail={`${dashboard.turfsByStatus.PUBLISHED} published · ${dashboard.turfsByStatus.DRAFT} drafts · ${dashboard.turfsByStatus.INACTIVE} inactive`}
                  icon={Building2}
                />
                <StatCard
                  label="Total bookings"
                  value={dashboard.totalBookings}
                  detail={`${dashboard.bookingsByStatus.PENDING} pending · ${dashboard.bookingsByStatus.APPROVED} approved · ${dashboard.bookingsByStatus.PAID} paid`}
                  icon={CalendarDays}
                />
                <StatCard
                  label="Successful payments"
                  value={dashboard.successfulPayments.count}
                  detail="Payments with SUCCESS status."
                  icon={CreditCard}
                />
                <StatCard
                  label="Collected amount"
                  value={formatCurrency(dashboard.successfulPayments.totalAmount)}
                  detail="Total value of successful payments."
                  icon={Wallet}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="card p-5 sm:p-6">
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                    Users by role
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["PLAYER", "OWNER", "ADMIN"] as UserRole[]).map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        {roleLabel(role)}
                        <span className="rounded-full bg-white px-2 py-0.5 text-slate-900 ring-1 ring-slate-200">
                          {dashboard.usersByRole[role]}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="card p-5 sm:p-6">
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                    Turfs by status
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {TURF_STATUS_OPTIONS.map((status) => {
                      const meta = turfStatusMeta(status);
                      return (
                        <span
                          key={status}
                          className="inline-flex items-center gap-2 text-xs font-bold"
                        >
                          <StatusBadge label={meta.label} tone={meta.tone} />
                          <span className="text-slate-700">
                            {dashboard.turfsByStatus[status]}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="card p-5 sm:p-6">
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                    Bookings by status
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(
                      [
                        "PENDING",
                        "APPROVED",
                        "PAID",
                        "COMPLETED",
                        "CANCELLED",
                        "REJECTED",
                        "EXPIRED",
                      ] as const
                    ).map((status) => {
                      const meta = bookingStatusMeta(status);
                      return (
                        <span
                          key={status}
                          className="inline-flex items-center gap-2 text-xs font-bold"
                        >
                          <StatusBadge label={meta.label} tone={meta.tone} />
                          <span className="text-slate-700">
                            {dashboard.bookingsByStatus[status]}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="card p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                      Recent activity
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Latest bookings and payment attempts across the platform.
                    </p>
                  </div>
                  <Activity className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <Notice tone="info">
                    The backend exposes payments only through this dashboard activity feed
                    and successful-payment totals. There is no payment list or payment detail
                    endpoint, so a full payment history cannot be shown.
                  </Notice>
                </div>
                <div className="mt-4">
                  <ActivityList items={dashboard.recentActivity} />
                </div>
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {tab === "users" ? (
        <section className="mt-6" role="tabpanel">
          <div className="card p-5 sm:p-7">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                User management
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search accounts, change roles, and block or unblock access. You cannot change
                your own role or block your own account.
              </p>
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto_auto]">
              <form onSubmit={submitUserSearch} className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-user-search" className="sr-only">
                    Search users
                  </label>
                  <input
                    id="admin-user-search"
                    className="input-field h-11 pl-10"
                    placeholder="Search by name or email"
                    value={userSearchInput}
                    onChange={(event) => setUserSearchInput(event.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">
                  Search
                </button>
              </form>
              <div>
                <label htmlFor="admin-user-role" className="sr-only">
                  Filter users by role
                </label>
                <select
                  id="admin-user-role"
                  className="input-field h-11 w-full min-w-40 lg:w-auto"
                  value={userRoleFilter}
                  onChange={(event) => {
                    setUserLoading(true);
                    setUserError(null);
                    setUserRoleFilter(event.target.value as UserRole | "");
                    setUserPage(1);
                  }}
                >
                  <option value="">All roles</option>
                  <option value="PLAYER">Player</option>
                  <option value="OWNER">Turf owner</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
              <div>
                <label htmlFor="admin-user-blocked" className="sr-only">
                  Filter users by account status
                </label>
                <select
                  id="admin-user-blocked"
                  className="input-field h-11 w-full min-w-40 lg:w-auto"
                  value={userBlockedFilter}
                  onChange={(event) => {
                    setUserLoading(true);
                    setUserError(null);
                    setUserBlockedFilter(event.target.value as "" | "true" | "false");
                    setUserPage(1);
                  }}
                >
                  <option value="">All account states</option>
                  <option value="false">Active</option>
                  <option value="true">Blocked</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              {userError ? (
                <ErrorBlock message={userError} onRetry={refresh} />
              ) : userLoading && users.length === 0 ? (
                <LoadingBlock label="Loading users…" />
              ) : users.length === 0 ? (
                <EmptyBlock
                  title="No users found"
                  description="No accounts match the current search and filters."
                  action={
                    userSearch || userRoleFilter || userBlockedFilter ? (
                      <button
                        type="button"
                        className="btn-secondary px-4 py-2 text-xs"
                        onClick={() => {
                          setUserLoading(true);
                          setUserError(null);
                          setUserSearchInput("");
                          setUserSearch("");
                          setUserRoleFilter("");
                          setUserBlockedFilter("");
                          setUserPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div
                  className={`space-y-4 ${userLoading ? "opacity-60" : ""}`}
                  aria-busy={userLoading}
                >
                  {users.map((account) => {
                    const isSelf = account.id === currentUser?.id;
                    const roleBusy = actionKey === `role:${account.id}`;
                    const blockBusy = actionKey === `block:${account.id}`;
                    const busy = roleBusy || blockBusy;

                    return (
                      <article
                        key={account.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-base font-extrabold tracking-tight text-slate-950">
                                {account.name}
                              </h3>
                              <StatusBadge
                                label={roleLabel(account.role)}
                                tone={roleTone(account.role)}
                              />
                              {account.isBlocked ? (
                                <StatusBadge label="Blocked" tone="rose" />
                              ) : (
                                <StatusBadge label="Active" tone="emerald" />
                              )}
                              {isSelf ? <StatusBadge label="You" tone="sky" /> : null}
                            </div>
                            <p className="mt-1 truncate text-sm text-slate-600">
                              {account.email}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Joined {formatDateTime(account.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-end gap-3 lg:justify-end">
                            <div>
                              <label
                                htmlFor={`role-${account.id}`}
                                className="mb-1 block text-xs font-bold tracking-wide text-slate-400 uppercase"
                              >
                                Role
                              </label>
                              <select
                                id={`role-${account.id}`}
                                className="input-field h-10 w-40 px-3 text-sm"
                                value={account.role}
                                disabled={isSelf || busy}
                                onChange={(event) =>
                                  handleRoleChange(
                                    account,
                                    event.target.value as UserRole,
                                  )
                                }
                              >
                                <option value="PLAYER">Player</option>
                                <option value="OWNER">Turf owner</option>
                                <option value="ADMIN">Administrator</option>
                              </select>
                            </div>
                            <button
                              type="button"
                              className={
                                account.isBlocked
                                  ? "btn-secondary px-4 py-2.5 text-xs"
                                  : "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                              }
                              disabled={isSelf || busy}
                              onClick={() => handleBlockToggle(account)}
                            >
                              {account.isBlocked ? (
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {blockBusy
                                ? "Saving…"
                                : account.isBlocked
                                  ? "Unblock"
                                  : "Block"}
                            </button>
                          </div>
                        </div>
                        {isSelf ? (
                          <p className="mt-3 text-xs text-slate-500">
                            This is your signed-in account. Role and block controls are
                            disabled for you.
                          </p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
              <PaginationControls
                meta={userMeta}
                onPageChange={changeUserPage}
                disabled={userLoading}
              />
            </div>
          </div>
        </section>
      ) : null}

      {tab === "turfs" ? (
        <section className="mt-6" role="tabpanel">
          <div className="card p-5 sm:p-7">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                Turf moderation
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review all listings and change their status. Only statuses reachable from the
                current status are offered.
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
              <form onSubmit={submitTurfSearch} className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-turf-search" className="sr-only">
                    Search turfs
                  </label>
                  <input
                    id="admin-turf-search"
                    className="input-field h-11 pl-10"
                    placeholder="Search by turf name or location"
                    value={turfSearchInput}
                    onChange={(event) => setTurfSearchInput(event.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">
                  Search
                </button>
              </form>
              <div>
                <label htmlFor="admin-turf-status" className="sr-only">
                  Filter turfs by status
                </label>
                <select
                  id="admin-turf-status"
                  className="input-field h-11 w-full min-w-44 sm:w-auto"
                  value={turfStatusFilter}
                  onChange={(event) => {
                    setTurfLoading(true);
                    setTurfError(null);
                    setTurfStatusFilter(event.target.value as TurfStatus | "");
                    setTurfPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  {TURF_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {turfStatusMeta(status).label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5">
              {turfError ? (
                <ErrorBlock message={turfError} onRetry={refresh} />
              ) : turfLoading && turfs.length === 0 ? (
                <LoadingBlock label="Loading turfs…" />
              ) : turfs.length === 0 ? (
                <EmptyBlock
                  title="No turfs found"
                  description="No listings match the current search and filters."
                  action={
                    turfSearch || turfStatusFilter ? (
                      <button
                        type="button"
                        className="btn-secondary px-4 py-2 text-xs"
                        onClick={() => {
                          setTurfLoading(true);
                          setTurfError(null);
                          setTurfSearchInput("");
                          setTurfSearch("");
                          setTurfStatusFilter("");
                          setTurfPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div
                  className={`space-y-4 ${turfLoading ? "opacity-60" : ""}`}
                  aria-busy={turfLoading}
                >
                  {turfs.map((turf) => {
                    const meta = turfStatusMeta(turf.status);
                    const busy = actionKey === `turf:${turf.id}`;
                    const transitions = TURF_STATUS_TRANSITIONS[turf.status];

                    return (
                      <article
                        key={turf.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                                {turf.name}
                              </h3>
                              <StatusBadge label={meta.label} tone={meta.tone} />
                            </div>
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {turf.location}
                            </p>
                            <p className="mt-2 text-sm text-slate-600">
                              Owner:{" "}
                              <span className="font-semibold text-slate-800">
                                {turf.owner?.name ?? "Unknown"}
                              </span>
                              {turf.owner?.email ? (
                                <span className="text-slate-500"> · {turf.owner.email}</span>
                              ) : null}
                            </p>
                            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Hourly rate
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatCurrency(turf.hourlyRate)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Time zone
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {turf.timeZone}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Created
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatDateTime(turf.createdAt)}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <div className="w-full lg:w-56">
                            <label
                              htmlFor={`turf-status-${turf.id}`}
                              className="mb-1 block text-xs font-bold tracking-wide text-slate-400 uppercase"
                            >
                              Set status
                            </label>
                            <select
                              id={`turf-status-${turf.id}`}
                              className="input-field h-10 px-3 text-sm"
                              value={turf.status}
                              disabled={busy}
                              onChange={(event) =>
                                handleTurfStatusChange(
                                  turf,
                                  event.target.value as TurfStatus,
                                )
                              }
                            >
                              {transitions.map((status) => (
                                <option key={status} value={status}>
                                  {turfStatusMeta(status).label}
                                </option>
                              ))}
                            </select>
                            {turf.status === "INACTIVE" ? (
                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                Restore to draft so the owner can publish it again.
                              </p>
                            ) : null}
                            {busy ? (
                              <p className="mt-2 text-xs font-semibold text-emerald-700">
                                Updating status…
                              </p>
                            ) : null}
                          </div>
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
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                All bookings
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Monitor bookings across all players, owners, and turfs.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
              <form
                onSubmit={submitBookingSearch}
                className="flex flex-1 gap-2"
                role="search"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-booking-search" className="sr-only">
                    Search bookings
                  </label>
                  <input
                    id="admin-booking-search"
                    type="search"
                    className="input-field h-11 pl-10"
                    placeholder="Search by turf, player, or location…"
                    value={bookingSearchInput}
                    onChange={(event) => setBookingSearchInput(event.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">
                  Search
                </button>
              </form>

              <div>
                <label htmlFor="admin-booking-status" className="sr-only">
                  Filter bookings by status
                </label>
                <select
                  id="admin-booking-status"
                  className="input-field h-11 w-full min-w-44 sm:w-auto"
                  value={bookingStatusFilter}
                  onChange={(event) => {
                    setBookingLoading(true);
                    setBookingError(null);
                    setBookingStatusFilter(event.target.value as BookingStatus | "");
                    setBookingPage(1);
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
              {bookingError ? (
                <ErrorBlock message={bookingError} onRetry={refresh} />
              ) : bookingLoading && bookings.length === 0 ? (
                <LoadingBlock label="Loading bookings…" />
              ) : bookings.length === 0 ? (
                <EmptyBlock
                  title="No bookings found"
                  description="No bookings match the current search and filters."
                  action={
                    bookingSearch || bookingStatusFilter ? (
                      <button
                        type="button"
                        className="btn-secondary px-4 py-2 text-xs"
                        onClick={() => {
                          setBookingLoading(true);
                          setBookingError(null);
                          setBookingSearchInput("");
                          setBookingSearch("");
                          setBookingStatusFilter("");
                          setBookingPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div
                  className={`space-y-4 ${bookingLoading ? "opacity-60" : ""}`}
                  aria-busy={bookingLoading}
                >
                  {bookings.map((booking) => {
                    const meta = bookingStatusMeta(booking.status);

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
                            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {booking.turf.location}
                            </p>
                            <p className="mt-2 text-sm text-slate-700">
                              Player:{" "}
                              <span className="font-semibold text-slate-900">
                                {booking.player.name}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                · {booking.player.email}
                              </span>
                            </p>
                            <p className="mt-0.5 text-sm text-slate-600">
                              Owner:{" "}
                              <span className="font-semibold text-slate-800">
                                {booking.owner.name}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                · {booking.owner.email}
                              </span>
                            </p>
                            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Session
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatDateTime(booking.startAt)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Created
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatDateTime(booking.createdAt)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Booking ID
                                </dt>
                                <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                                  {booking.id}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <div className="shrink-0 lg:text-right">
                            <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Total
                            </p>
                            <p className="mt-1 text-xl font-black tracking-tight text-slate-950">
                              {formatCurrency(booking.totalAmount)}
                            </p>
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

      {tab === "payments" ? (
        <section className="mt-6" role="tabpanel">
          <div className="card p-5 sm:p-7">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                Payment records
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search, filter, and inspect all payment attempts across the platform.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
              <form
                onSubmit={submitPaymentSearch}
                className="flex flex-1 gap-2"
                role="search"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-payment-search" className="sr-only">
                    Search payments
                  </label>
                  <input
                    id="admin-payment-search"
                    type="search"
                    className="input-field h-11 pl-10"
                    placeholder="Search by transaction ID, booking ID, player, or turf…"
                    value={paymentSearchInput}
                    onChange={(event) => setPaymentSearchInput(event.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">
                  Search
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                <div>
                  <label htmlFor="admin-payment-status" className="sr-only">
                    Filter payments by status
                  </label>
                  <select
                    id="admin-payment-status"
                    className="input-field h-11 w-full min-w-44 sm:w-auto"
                    value={paymentStatusFilter}
                    onChange={(event) => {
                      setPaymentLoading(true);
                      setPaymentError(null);
                      setPaymentStatusFilter(event.target.value as PaymentStatus | "");
                      setPaymentPage(1);
                    }}
                  >
                    <option value="">All statuses</option>
                    {PAYMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {paymentStatusMeta(status).label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-payment-sort" className="sr-only">
                    Sort payments
                  </label>
                  <select
                    id="admin-payment-sort"
                    className="input-field h-11 w-full min-w-44 sm:w-auto"
                    value={`${paymentSortBy}:${paymentSortOrder}`}
                    onChange={(event) => {
                      const [sortBy, sortOrder] = event.target.value.split(":") as [
                        NonNullable<AdminPaymentListQuery["sortBy"]>,
                        "asc" | "desc",
                      ];
                      setPaymentLoading(true);
                      setPaymentError(null);
                      setPaymentSortBy(sortBy);
                      setPaymentSortOrder(sortOrder);
                      setPaymentPage(1);
                    }}
                  >
                    <option value="createdAt:desc">Newest first</option>
                    <option value="createdAt:asc">Oldest first</option>
                    <option value="amount:desc">Highest amount</option>
                    <option value="amount:asc">Lowest amount</option>
                    <option value="verifiedAt:desc">Recently verified</option>
                    <option value="status:asc">Status (A–Z)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-5">
              {paymentError ? (
                <ErrorBlock message={paymentError} onRetry={refresh} />
              ) : paymentLoading && payments.length === 0 ? (
                <LoadingBlock label="Loading payments…" />
              ) : payments.length === 0 ? (
                <EmptyBlock
                  title="No payments found"
                  description="No payment records match the current search and filters."
                  action={
                    paymentSearch || paymentStatusFilter ? (
                      <button
                        type="button"
                        className="btn-secondary px-4 py-2 text-xs"
                        onClick={() => {
                          setPaymentLoading(true);
                          setPaymentError(null);
                          setPaymentSearchInput("");
                          setPaymentSearch("");
                          setPaymentStatusFilter("");
                          setPaymentPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div
                  className={`space-y-4 ${paymentLoading ? "opacity-60" : ""}`}
                  aria-busy={paymentLoading}
                >
                  {payments.map((payment) => {
                    const statusMeta = paymentStatusMeta(payment.status);
                    const bookingMeta = bookingStatusMeta(payment.booking.status);

                    return (
                      <article
                        key={payment.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge
                                label={statusMeta.label}
                                tone={statusMeta.tone}
                              />
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                                {payment.gateway}
                              </span>
                              <StatusBadge
                                label={`Booking · ${bookingMeta.label}`}
                                tone={bookingMeta.tone}
                              />
                            </div>

                            <p className="mt-2.5 text-sm text-slate-700">
                              Player:{" "}
                              <span className="font-semibold text-slate-900">
                                {payment.player.name}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                · {payment.player.email}
                              </span>
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                              Turf:{" "}
                              <span className="font-semibold text-slate-800">
                                {payment.booking.turf.name}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                · {payment.booking.turf.location}
                              </span>
                            </p>

                            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Transaction ID
                                </dt>
                                <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                                  {payment.transactionId ?? "—"}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Booking ID
                                </dt>
                                <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                                  {payment.bookingId}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Created
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatDateTime(payment.createdAt)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                                  Verified
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                  {formatDateTime(payment.verifiedAt)}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <div className="shrink-0 lg:text-right">
                            <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                              Amount
                            </p>
                            <p className="mt-1 text-xl font-black tracking-tight text-slate-950">
                              {formatCurrency(payment.amount)}
                            </p>
                            <p className="text-xs font-semibold text-slate-500">
                              {payment.currency}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              <PaginationControls
                meta={paymentMeta}
                onPageChange={changePaymentPage}
                disabled={paymentLoading}
              />
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
