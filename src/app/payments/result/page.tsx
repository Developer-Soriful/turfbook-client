import type { Metadata } from "next";
import { z } from "zod";
import {
  PaymentResultView,
  type PaymentOutcomeHint,
} from "@/components/payments/payment-result-view";

export const metadata: Metadata = {
  title: "Payment result",
  description:
    "Authoritative booking and payment status after returning from the payment gateway.",
};

const uuidSchema = z.uuid();

const ALLOWED_OUTCOMES = new Set<PaymentOutcomeHint>([
  "success",
  "failed",
  "cancelled",
  "pending",
  "unknown",
]);

function firstParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

function parseBookingId(value: string | string[] | undefined): string | null {
  const raw = firstParam(value);
  if (!raw) {
    return null;
  }
  const parsed = uuidSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function parseOutcomeHint(
  value: string | string[] | undefined,
): PaymentOutcomeHint {
  const raw = firstParam(value)?.toLowerCase() as PaymentOutcomeHint | undefined;
  return raw && ALLOWED_OUTCOMES.has(raw) ? raw : "unknown";
}

interface PaymentResultPageProps {
  searchParams: Promise<{
    bookingId?: string | string[];
    outcome?: string | string[];
  }>;
}

export default async function PaymentResultPage({
  searchParams,
}: PaymentResultPageProps) {
  const params = await searchParams;
  const bookingId = parseBookingId(params.bookingId);
  const outcomeHint = parseOutcomeHint(params.outcome);

  return (
    <PaymentResultView bookingId={bookingId} outcomeHint={outcomeHint} />
  );
}
