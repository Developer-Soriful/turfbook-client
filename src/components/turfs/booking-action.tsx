"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CalendarPlus, CheckCircle2, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiError, createBookingRequest } from "@/lib/api";
import { formatCurrency } from "@/lib/format";

interface BookingActionProps {
  turfId: string;
  turfName: string;
  hourlyRate: number;
}

export function BookingAction({ turfId, turfName, hourlyRate }: BookingActionProps) {
  const { user, status } = useAuth();
  const [startAt, setStartAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!startAt) {
      setError("Choose a preferred start time for your one-hour booking.");
      return;
    }

    const date = new Date(startAt);
    if (Number.isNaN(date.getTime())) {
      setError("Please choose a valid date and time.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await createBookingRequest(turfId, date.toISOString());
      setConfirmed(true);
      setStartAt("");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Unable to send your booking request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return <div className="h-24 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <div>
        <p className="text-sm leading-6 text-slate-600">
          Sign in with a player account to request a one-hour slot at {turfName}.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/turfs/${turfId}`)}`}
          className="btn-primary mt-4 w-full"
        >
          Sign in to book
        </Link>
        <p className="mt-3 text-center text-xs text-slate-500">
          New to TurfBook?{" "}
          <Link href="/register" className="font-bold text-emerald-800 hover:text-emerald-600">
            Create a player account
          </Link>
        </p>
      </div>
    );
  }

  if (user.role !== "PLAYER") {
    return (
      <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
        You are signed in as {user.name}. Only player accounts can request
        bookings. Use a player account to book this venue.
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <p className="text-sm font-extrabold text-emerald-950">
              Booking request sent
            </p>
            <p className="mt-1 text-sm leading-6 text-emerald-900/75">
              Your request is pending owner approval. Once approved, you can
              complete payment for {formatCurrency(hourlyRate)}.
            </p>
            <button
              type="button"
              onClick={() => setConfirmed(false)}
              className="mt-3 text-sm font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-600"
            >
              Request another time
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="booking-start" className="label-field">
          Preferred start time
        </label>
        <input
          id="booking-start"
          type="datetime-local"
          value={startAt}
          onChange={(event) => setStartAt(event.target.value)}
          disabled={submitting}
          className="input-field"
          aria-describedby="booking-time-help"
        />
        <p id="booking-time-help" className="mt-1.5 text-xs leading-5 text-slate-500">
          Sessions are one hour long. The owner confirms availability when
          reviewing your request.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        )}
        {submitting ? "Sending request…" : `Request for ${formatCurrency(hourlyRate)}`}
      </button>
    </form>
  );
}
