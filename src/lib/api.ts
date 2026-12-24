import type {
  AdminBooking,
  AdminDashboard,
  AdminPayment,
  AdminPaymentListQuery,
  AdminTurf,
  AdminTurfListQuery,
  AdminUser,
  AuthUser,
  BookingListQuery,
  BookingStatus,
  InitiatePaymentResult,
  LoginInput,
  CreateNotificationInput,
  Notification,
  NotificationListQuery,
  NotificationReadInput,
  OperatingHourWrite,
  OwnerBooking,
  OwnerDashboard,
  OwnerTurf,
  OwnerTurfListQuery,
  PaginationMeta,
  PaymentStatus,
  PlayerBooking,
  PlayerDashboard,
  PlayerPayment,
  PlayerPaymentListQuery,
  PublicTurfDetail,
  PublicTurfList,
  PublicTurfQuery,
  RegisterInput,
  TurfImage,
  TurfImageWriteInput,
  TurfOperatingHour,
  TurfStatus,
  TurfWriteInput,
  UserListQuery,
  UserRole,
} from "@/types/api";

const FALLBACK_API_URL = "http://localhost:5000/api/v1";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? FALLBACK_API_URL
).replace(/\/+$/, "");

function getServerApiBaseUrl(): string {
  return (process.env.API_URL ?? API_BASE_URL).replace(/\/+$/, "");
}

interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: ApiErrorPayload;
  meta?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code = "UNKNOWN_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiSuccess<T> {
  data: T;
  meta?: Record<string, unknown>;
}

async function parseResponse<T>(response: Response): Promise<ApiSuccess<T>> {
  let payload: ApiEnvelope<T> | null = null;

  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new ApiError(
      payload?.error?.message ?? "The request could not be completed.",
      response.status,
      payload?.error?.code,
      payload?.error?.details,
    );
  }

  return { data: payload.data, meta: payload.meta };
}

export function getCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const match = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("turfbook_csrf="));

  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiSuccess<T>> {
  const headers = new Headers(init.headers);

  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "Unable to reach TurfBook right now. Please try again.",
      0,
      "NETWORK_ERROR",
    );
  }

  return parseResponse<T>(response);
}

export async function apiMutate<T>(
  path: string,
  options: { method?: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<ApiSuccess<T>> {
  const method = options.method ?? "POST";
  const headers = new Headers();
  const csrfToken = getCsrfToken();

  if (csrfToken) {
    headers.set("x-csrf-token", csrfToken);
  }

  return apiFetch<T>(path, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

async function serverFetch<T>(path: string): Promise<ApiSuccess<T>> {
  let response: Response;

  try {
    response = await fetch(`${getServerApiBaseUrl()}${path}`, {
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the TurfBook API. Please make sure the server is running.",
      0,
      "NETWORK_ERROR",
    );
  }

  return parseResponse<T>(response);
}

function toQueryString(query: object): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

function toMeta(
  meta: Record<string, unknown> | undefined,
  fallback: { page?: number; limit?: number; total?: number },
): PaginationMeta {
  return {
    page: typeof meta?.page === "number" ? meta.page : (fallback.page ?? 1),
    limit: typeof meta?.limit === "number" ? meta.limit : (fallback.limit ?? 20),
    total: typeof meta?.total === "number" ? meta.total : (fallback.total ?? 0),
    totalPages: typeof meta?.totalPages === "number" ? meta.totalPages : 1,
  };
}

async function apiList<T, K extends string>(
  path: string,
  key: K,
  query: Record<string, unknown>,
): Promise<{ items: T[]; meta: PaginationMeta }> {
  const response = await apiFetch<Record<K, T[]>>(
    `${path}${toQueryString(query)}`,
  );
  const rawMeta = response.meta ?? {};
  const items = response.data[key] ?? [];
  return {
    items,
    meta: toMeta(rawMeta, {
      page: typeof query.page === "number" ? query.page : 1,
      limit: typeof query.limit === "number" ? query.limit : 20,
      total: typeof rawMeta.total === "number" ? rawMeta.total : items.length,
    }),
  };
}

function withoutEmptyStrings<T extends object>(query: T): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== ""),
  );
}

export async function getPublicTurfs(
  query: PublicTurfQuery = {},
): Promise<PublicTurfList> {
  const response = await serverFetch<{ turfs: PublicTurfList["turfs"] }>(
    `/turfs${toQueryString(query)}`,
  );
  const meta = response.meta ?? {};

  return {
    turfs: response.data.turfs,
    meta: {
      page: typeof meta.page === "number" ? meta.page : (query.page ?? 1),
      limit: typeof meta.limit === "number" ? meta.limit : (query.limit ?? 20),
      total: typeof meta.total === "number" ? meta.total : response.data.turfs.length,
      totalPages: typeof meta.totalPages === "number" ? meta.totalPages : 1,
    },
  };
}

export async function getPublicTurf(
  turfId: string,
): Promise<PublicTurfDetail> {
  const response = await serverFetch<{ turf: PublicTurfDetail }>(
    `/turfs/${encodeURIComponent(turfId)}`,
  );

  return response.data.turf;
}

export async function loginRequest(
  input: LoginInput,
): Promise<{ user: AuthUser }> {
  const response = await apiMutate<{ user: AuthUser }>("/auth/login", {
    body: input,
  });
  return response.data;
}

export async function registerRequest(
  input: RegisterInput,
): Promise<{ user: AuthUser }> {
  const response = await apiMutate<{ user: AuthUser }>("/auth/register", {
    body: input,
  });
  return response.data;
}

export async function googleLoginRequest(
  idToken: string,
): Promise<{ user: AuthUser }> {
  const response = await apiMutate<{ user: AuthUser }>("/auth/google", {
    body: { idToken },
  });
  return response.data;
}

export async function getCurrentUserRequest(): Promise<{ user: AuthUser }> {
  const response = await apiFetch<{ user: AuthUser }>("/auth/me");
  return response.data;
}

export async function logoutRequest(): Promise<void> {
  await apiMutate<{ message: string }>("/auth/logout");
}

export interface CreatedBooking {
  id: string;
  status: string;
  startAt: string;
  endAt: string;
  totalAmount: number;
}

export async function createBookingRequest(
  turfId: string,
  startAt: string,
): Promise<CreatedBooking> {
  const response = await apiMutate<{ booking: CreatedBooking }>("/bookings", {
    body: { turfId, startAt },
  });
  return response.data.booking;
}

export async function getPlayerDashboard(): Promise<PlayerDashboard> {
  const response = await apiFetch<PlayerDashboard>("/dashboard/player");
  return response.data;
}

export async function getOwnerDashboard(): Promise<OwnerDashboard> {
  const response = await apiFetch<OwnerDashboard>("/dashboard/owner");
  return response.data;
}

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const response = await apiFetch<AdminDashboard>("/dashboard/admin");
  return response.data;
}

export async function listPlayerBookings(
  query: BookingListQuery = {},
): Promise<{ bookings: PlayerBooking[]; meta: PaginationMeta }> {
  const result = await apiList<PlayerBooking, "bookings">("/bookings", "bookings", {
    limit: 10,
    ...withoutEmptyStrings(query),
  });
  return { bookings: result.items, meta: result.meta };
}

export async function getPlayerBooking(
  bookingId: string,
): Promise<PlayerBooking> {
  const response = await apiFetch<{ booking: PlayerBooking }>(
    `/bookings/${encodeURIComponent(bookingId)}`,
  );
  return response.data.booking;
}

export async function cancelBookingRequest(
  bookingId: string,
): Promise<PlayerBooking> {
  const response = await apiMutate<{ booking: PlayerBooking }>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
  );
  return response.data.booking;
}

export async function initiatePaymentRequest(
  bookingId: string,
  idempotencyKey: string,
): Promise<InitiatePaymentResult> {
  const response = await apiMutate<InitiatePaymentResult>("/payments/initiate", {
    body: { bookingId, idempotencyKey },
  });
  return response.data;
}

export async function listOwnerBookings(
  query: BookingListQuery = {},
): Promise<{ bookings: OwnerBooking[]; meta: PaginationMeta }> {
  const result = await apiList<OwnerBooking, "bookings">(
    "/owner/bookings",
    "bookings",
    { limit: 10, ...withoutEmptyStrings(query) },
  );
  return { bookings: result.items, meta: result.meta };
}

export async function approveOwnerBooking(
  bookingId: string,
): Promise<OwnerBooking> {
  const response = await apiMutate<{ booking: OwnerBooking }>(
    `/owner/bookings/${encodeURIComponent(bookingId)}/approve`,
  );
  return response.data.booking;
}

export async function rejectOwnerBooking(
  bookingId: string,
  reason?: string,
): Promise<OwnerBooking> {
  const response = await apiMutate<{ booking: OwnerBooking }>(
    `/owner/bookings/${encodeURIComponent(bookingId)}/reject`,
    { body: reason ? { reason } : {} },
  );
  return response.data.booking;
}

export async function listOwnerTurfs(
  query: OwnerTurfListQuery = {},
): Promise<{ turfs: OwnerTurf[]; meta: PaginationMeta }> {
  const result = await apiList<OwnerTurf, "turfs">("/owner/turfs", "turfs", {
    limit: 12,
    ...withoutEmptyStrings(query),
  });
  return { turfs: result.items, meta: result.meta };
}

export async function createOwnerTurf(input: TurfWriteInput): Promise<OwnerTurf> {
  const response = await apiMutate<{ turf: OwnerTurf }>("/owner/turfs", {
    body: input,
  });
  return response.data.turf;
}

export async function updateOwnerTurf(
  turfId: string,
  input: Partial<TurfWriteInput>,
): Promise<OwnerTurf> {
  const response = await apiMutate<{ turf: OwnerTurf }>(
    `/owner/turfs/${encodeURIComponent(turfId)}`,
    { method: "PATCH", body: input },
  );
  return response.data.turf;
}

export async function publishOwnerTurf(turfId: string): Promise<OwnerTurf> {
  const response = await apiMutate<{ turf: OwnerTurf }>(
    `/owner/turfs/${encodeURIComponent(turfId)}/publish`,
  );
  return response.data.turf;
}

export async function archiveOwnerTurf(turfId: string): Promise<OwnerTurf> {
  const response = await apiMutate<{ turf: OwnerTurf }>(
    `/owner/turfs/${encodeURIComponent(turfId)}`,
    { method: "DELETE" },
  );
  return response.data.turf;
}

export async function replaceOwnerTurfHours(
  turfId: string,
  hours: OperatingHourWrite[],
): Promise<TurfOperatingHour[]> {
  const response = await apiMutate<{ hours: TurfOperatingHour[] }>(
    `/owner/turfs/${encodeURIComponent(turfId)}/hours`,
    { method: "PUT", body: { hours } },
  );
  return response.data.hours;
}

export async function createOwnerTurfImage(
  turfId: string,
  input: TurfImageWriteInput,
): Promise<TurfImage> {
  const response = await apiMutate<{ image: TurfImage }>(
    `/owner/turfs/${encodeURIComponent(turfId)}/images`,
    { body: input },
  );
  return response.data.image;
}

export async function updateOwnerTurfImage(
  turfId: string,
  imageId: string,
  input: Partial<TurfImageWriteInput>,
): Promise<TurfImage> {
  const response = await apiMutate<{ image: TurfImage }>(
    `/owner/turfs/${encodeURIComponent(turfId)}/images/${encodeURIComponent(imageId)}`,
    { method: "PATCH", body: input },
  );
  return response.data.image;
}

export async function deleteOwnerTurfImage(
  turfId: string,
  imageId: string,
): Promise<void> {
  await apiMutate<{ message: string }>(
    `/owner/turfs/${encodeURIComponent(turfId)}/images/${encodeURIComponent(imageId)}`,
    { method: "DELETE" },
  );
}

export async function listPlayerPayments(
  query: PlayerPaymentListQuery = {},
): Promise<{ payments: PlayerPayment[]; meta: PaginationMeta }> {
  const result = await apiList<PlayerPayment, "payments">(
    "/payments",
    "payments",
    { limit: 10, ...withoutEmptyStrings(query) },
  );
  return { payments: result.items, meta: result.meta };
}

export async function listAdminBookings(
  query: BookingListQuery = {},
): Promise<{ bookings: AdminBooking[]; meta: PaginationMeta }> {
  const result = await apiList<AdminBooking, "bookings">(
    "/admin/bookings",
    "bookings",
    { limit: 10, ...withoutEmptyStrings(query) },
  );
  return { bookings: result.items, meta: result.meta };
}

export async function listUsers(
  query: UserListQuery = {},
): Promise<{ users: AdminUser[]; meta: PaginationMeta }> {
  const result = await apiList<AdminUser, "users">("/users", "users", {
    limit: 10,
    ...withoutEmptyStrings(query),
  });
  return { users: result.items, meta: result.meta };
}

export async function updateUserRole(
  userId: string,
  role: UserRole,
): Promise<AdminUser> {
  const response = await apiMutate<{ user: AdminUser }>(
    `/users/${encodeURIComponent(userId)}/role`,
    { method: "PATCH", body: { role } },
  );
  return response.data.user;
}

export async function updateUserStatus(
  userId: string,
  isBlocked: boolean,
): Promise<AdminUser> {
  const response = await apiMutate<{ user: AdminUser }>(
    `/users/${encodeURIComponent(userId)}/status`,
    { method: "PATCH", body: { isBlocked } },
  );
  return response.data.user;
}

export async function listAdminTurfs(
  query: AdminTurfListQuery = {},
): Promise<{ turfs: AdminTurf[]; meta: PaginationMeta }> {
  const result = await apiList<AdminTurf, "turfs">("/admin/turfs", "turfs", {
    limit: 10,
    ...withoutEmptyStrings(query),
  });
  return { turfs: result.items, meta: result.meta };
}

export async function listAdminPayments(
  query: AdminPaymentListQuery = {},
): Promise<{ payments: AdminPayment[]; meta: PaginationMeta }> {
  const result = await apiList<AdminPayment, "payments">(
    "/admin/payments",
    "payments",
    { limit: 10, ...withoutEmptyStrings(query) },
  );
  return { payments: result.items, meta: result.meta };
}

export async function updateAdminTurfStatus(
  turfId: string,
  status: TurfStatus,
): Promise<AdminTurf> {
  const response = await apiMutate<{ turf: AdminTurf }>(
    `/admin/turfs/${encodeURIComponent(turfId)}/status`,
    { method: "PATCH", body: { status } },
  );
  return response.data.turf;
}

export async function listNotifications(
  query: NotificationListQuery = {},
): Promise<{ notifications: Notification[]; meta: PaginationMeta }> {
  const result = await apiList<Notification, "notifications">(
    "/notifications",
    "notifications",
    { limit: 10, ...withoutEmptyStrings(query) },
  );
  return { notifications: result.items, meta: result.meta };
}

export async function createNotification(
  input: CreateNotificationInput,
): Promise<Notification> {
  const response = await apiMutate<{ notification: Notification }>("/notifications", {
    body: input,
  });
  return response.data.notification;
}

export async function getNotification(
  notificationId: string,
): Promise<Notification> {
  const response = await apiFetch<{ notification: Notification }>(
    `/notifications/${encodeURIComponent(notificationId)}`,
  );
  return response.data.notification;
}

export async function markNotificationRead(
  notificationId: string,
  input: NotificationReadInput,
): Promise<Notification> {
  const response = await apiMutate<{ notification: Notification }>(
    `/notifications/${encodeURIComponent(notificationId)}`,
    { method: "PATCH", body: input },
  );
  return response.data.notification;
}

export async function deleteNotification(
  notificationId: string,
): Promise<void> {
  await apiMutate<{ message: string }>(
    `/notifications/${encodeURIComponent(notificationId)}`,
    { method: "DELETE" },
  );
}

export const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "APPROVED",
  "PAID",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "INITIATED",
  "PENDING",
  "SUCCESS",
  "FAILED",
  "EXPIRED",
  "REFUNDED",
  "INITIATION_UNKNOWN",
];
