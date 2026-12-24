export type UserRole = "PLAYER" | "OWNER" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface TurfOperatingHour {
  id: string;
  dayOfWeek: number;
  opensAtMinute: number;
  closesAtMinute: number;
  isClosed: boolean;
}

export interface TurfImage {
  id: string;
  storageKey: string;
  sortOrder: number;
  altText: string | null;
}

export interface PublicTurf {
  id: string;
  name: string;
  description: string;
  location: string;
  hourlyRate: number;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTurfDetail extends PublicTurf {
  operatingHours: TurfOperatingHour[];
  images: TurfImage[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PublicTurfList {
  turfs: PublicTurf[];
  meta: PaginationMeta;
}

export type PublicTurfSortBy = "createdAt" | "updatedAt" | "name" | "hourlyRate";
export type SortOrder = "asc" | "desc";

export interface PublicTurfQuery {
  page?: number;
  limit?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: PublicTurfSortBy;
  sortOrder?: SortOrder;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type BookingStatus =
  | "PENDING"
  | "APPROVED"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED"
  | "EXPIRED";

export type PaymentStatus =
  | "INITIATED"
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "EXPIRED"
  | "REFUNDED"
  | "INITIATION_UNKNOWN";

export type TurfStatus = "DRAFT" | "PUBLISHED" | "INACTIVE";

export type NotificationType =
  | "BOOKING_CREATED"
  | "BOOKING_APPROVED"
  | "BOOKING_REJECTED"
  | "BOOKING_CANCELLED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "BOOKING_COMPLETED";

export interface BookingUserSummary {
  id: string;
  name: string;
  email: string;
}

export interface BookingTurfSummary {
  id: string;
  name: string;
  location: string;
  timeZone: string;
}

export interface BookingDto {
  id: string;
  playerId: string;
  turfId: string;
  status: BookingStatus;
  startAt: string;
  endAt: string;
  hourlyRateSnapshot: number;
  totalAmount: number;
  expiresAt: string;
  approvedAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  rejectedAt: string | null;
  expiredAt: string | null;
  cancelledById: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  turf: BookingTurfSummary;
}

export type PlayerBooking = BookingDto;
export interface OwnerBooking extends BookingDto {
  player: BookingUserSummary;
}
export interface AdminBooking extends OwnerBooking {
  owner: BookingUserSummary;
}

export interface PaymentDto {
  id: string;
  bookingId: string;
  transactionId: string;
  idempotencyKey: string;
  gateway: "SSLCOMMERZ";
  amount: number;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InitiatePaymentResult {
  payment: PaymentDto;
  redirectUrl: string | null;
}

export interface DashboardBookingStatusCounts {
  PENDING: number;
  APPROVED: number;
  PAID: number;
  COMPLETED: number;
  CANCELLED: number;
  REJECTED: number;
  EXPIRED: number;
}

export interface PlayerDashboard {
  totalBookings: number;
  bookingsByStatus: DashboardBookingStatusCounts;
  paymentsByStatus: Record<PaymentStatus, number>;
  recentBookings: PlayerBooking[];
}

export interface OwnerDashboard {
  ownedTurfCount: number;
  totalBookings: number;
  bookingsByStatus: DashboardBookingStatusCounts;
  revenue: number;
  recentBookings: OwnerBooking[];
}

export interface BookingActivity {
  type: "BOOKING";
  id: string;
  status: BookingStatus;
  totalAmount: number;
  createdAt: string;
}

export interface PaymentActivity {
  type: "PAYMENT";
  id: string;
  bookingId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  createdAt: string;
}

export type DashboardActivity = BookingActivity | PaymentActivity;

export interface AdminDashboard {
  totalUsers: number;
  usersByRole: Record<UserRole, number>;
  blockedUsers: number;
  totalTurfs: number;
  turfsByStatus: Record<TurfStatus, number>;
  totalBookings: number;
  bookingsByStatus: DashboardBookingStatusCounts;
  successfulPayments: { count: number; totalAmount: number };
  recentActivity: DashboardActivity[];
}

export interface OwnerTurf extends PublicTurf {
  ownerId: string;
  status: TurfStatus;
  operatingHours: TurfOperatingHour[];
  images: TurfImage[];
}

export interface AdminTurf extends OwnerTurf {
  owner: BookingUserSummary;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TurfWriteInput {
  name: string;
  description: string;
  location: string;
  hourlyRate: number;
  timeZone: string;
}

export interface OperatingHourWrite {
  dayOfWeek: number;
  opensAtMinute: number;
  closesAtMinute: number;
  isClosed: boolean;
}

export interface BookingListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: BookingStatus;
  sortBy?: "createdAt" | "updatedAt" | "startAt" | "expiresAt" | "status" | "totalAmount";
  sortOrder?: SortOrder;
}

export interface OwnerTurfListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: TurfStatus;
  sortBy?: "createdAt" | "updatedAt" | "name" | "hourlyRate" | "status";
  sortOrder?: SortOrder;
}

export interface AdminTurfListQuery extends OwnerTurfListQuery {
  ownerId?: string;
}

export interface TurfImageWriteInput {
  storageKey: string;
  sortOrder?: number;
  altText?: string | null;
}

export interface PlayerPayment {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  booking: {
    id: string;
    status: BookingStatus;
    startAt: string;
    endAt: string;
    turf: {
      id: string;
      name: string;
      location: string;
    };
  };
}

export interface PlayerPaymentListQuery {
  page?: number;
  limit?: number;
  status?: PaymentStatus;
  sortBy?: "createdAt" | "updatedAt" | "amount" | "status";
  sortOrder?: SortOrder;
}

export interface AdminPayment extends PlayerPayment {
  transactionId: string;
  gateway: "SSLCOMMERZ";
  player: BookingUserSummary;
}

export interface AdminPaymentListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: PaymentStatus;
  gateway?: "SSLCOMMERZ";
  sortBy?: "createdAt" | "updatedAt" | "amount" | "status" | "verifiedAt";
  sortOrder?: SortOrder;
}

export interface UserListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isBlocked?: "true" | "false";
  sortBy?: "createdAt" | "updatedAt" | "name" | "email" | "role" | "isBlocked";
  sortOrder?: SortOrder;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListQuery {
  page?: number;
  limit?: number;
  unread?: boolean;
  sortBy?: "createdAt" | "readAt";
  sortOrder?: "asc" | "desc";
}

export interface NotificationReadInput {
  read: boolean;
}

export interface CreateNotificationInput {
  type: NotificationType;
  message: string;
}
