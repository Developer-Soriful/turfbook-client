import type {
  BookingDto,
  BookingStatus,
  PaymentDto,
  PaymentStatus,
  TurfStatus,
} from "@/types/api";

export type BadgeTone = "emerald" | "amber" | "rose" | "slate" | "sky" | "violet";

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function bookingStatusMeta(status: BookingStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PENDING":
      return { label: "Pending approval", tone: "amber" };
    case "APPROVED":
      return { label: "Approved · payment due", tone: "sky" };
    case "PAID":
      return { label: "Paid", tone: "emerald" };
    case "COMPLETED":
      return { label: "Completed", tone: "emerald" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "slate" };
    case "REJECTED":
      return { label: "Rejected", tone: "rose" };
    case "EXPIRED":
      return { label: "Expired", tone: "slate" };
  }
}

export function paymentStatusMeta(status: PaymentStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "INITIATED":
    case "PENDING":
      return { label: "Payment pending", tone: "amber" };
    case "SUCCESS":
      return { label: "Payment successful", tone: "emerald" };
    case "FAILED":
      return { label: "Payment failed", tone: "rose" };
    case "EXPIRED":
      return { label: "Payment expired", tone: "slate" };
    case "REFUNDED":
      return { label: "Refunded", tone: "violet" };
    case "INITIATION_UNKNOWN":
      return { label: "Payment status unknown", tone: "amber" };
  }
}

export function turfStatusMeta(status: TurfStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "DRAFT":
      return { label: "Draft", tone: "amber" };
    case "PUBLISHED":
      return { label: "Published", tone: "emerald" };
    case "INACTIVE":
      return { label: "Inactive", tone: "slate" };
  }
}

export function paymentStatusLabel(status: PaymentStatus): string {
  return paymentStatusMeta(status).label;
}

export function canCancelBooking(status: BookingStatus): boolean {
  return status === "PENDING" || status === "APPROVED";
}

export function canPayBooking(status: BookingStatus): boolean {
  return status === "APPROVED";
}

const ACTIVE_PAYMENT_ATTEMPT_STATUSES: readonly PaymentStatus[] = [
  "INITIATED",
  "PENDING",
  "INITIATION_UNKNOWN",
];

export function isActivePaymentAttempt(status: PaymentStatus): boolean {
  return ACTIVE_PAYMENT_ATTEMPT_STATUSES.includes(status);
}

export function derivePaymentDisplay(
  booking: BookingDto,
  localPayment?: PaymentDto | null,
  attemptInProgress = false,
): { label: string; tone: BadgeTone; note: string } {
  if (booking.status === "PAID" || booking.status === "COMPLETED") {
    return {
      label: "Paid",
      tone: "emerald",
      note: "Confirmed by booking status.",
    };
  }

  if (localPayment && isActivePaymentAttempt(localPayment.status)) {
    const meta = paymentStatusMeta(localPayment.status);
    return {
      label: meta.label,
      tone: meta.tone,
      note:
        localPayment.status === "INITIATION_UNKNOWN"
          ? "The gateway result is unresolved. Avoid paying again until the status is confirmed."
          : "Reported by this payment attempt. No payment lookup endpoint is available.",
    };
  }

  if (attemptInProgress) {
    return {
      label: "Payment pending",
      tone: "amber",
      note: "A payment attempt is already in progress for this booking. Wait for it to resolve before trying again.",
    };
  }

  if (localPayment) {
    const meta = paymentStatusMeta(localPayment.status);
    return {
      label: meta.label,
      tone: meta.tone,
      note: "Reported by this payment attempt. No payment lookup endpoint is available.",
    };
  }

  if (booking.status === "APPROVED") {
    return {
      label: "Payment due",
      tone: "amber",
      note: "Booking is approved and ready for payment.",
    };
  }

  if (booking.status === "PENDING") {
    return {
      label: "Not payable yet",
      tone: "slate",
      note: "Payment opens after the owner approves the request.",
    };
  }

  return {
    label: "Not paid",
    tone: "slate",
    note: "No successful payment is recorded for this booking.",
  };
}

export const TURF_STATUS_TRANSITIONS: Record<TurfStatus, TurfStatus[]> = {
  DRAFT: ["DRAFT", "PUBLISHED", "INACTIVE"],
  PUBLISHED: ["PUBLISHED", "DRAFT", "INACTIVE"],
  INACTIVE: ["INACTIVE", "DRAFT"],
};

export const BOOKING_STATUS_OPTIONS: BookingStatus[] = [
  "PENDING",
  "APPROVED",
  "PAID",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
];

export const TURF_STATUS_OPTIONS: TurfStatus[] = [
  "DRAFT",
  "PUBLISHED",
  "INACTIVE",
];
