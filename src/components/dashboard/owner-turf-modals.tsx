"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { Modal, Notice } from "@/components/dashboard/dashboard-ui";
import {
  createOwnerTurf,
  ApiError,
  replaceOwnerTurfHours,
  updateOwnerTurf,
} from "@/lib/api";
import {
  formatMinuteForInput,
  parseTimeToMinute,
  TIME_ZONE_OPTIONS,
  turfFormSchema,
  type TurfFormInput,
  type TurfFormValues,
} from "@/lib/dashboard-schemas";
import { dayName, formatHourRange } from "@/lib/format";
import type {
  OperatingHourWrite,
  OwnerTurf,
  TurfOperatingHour,
} from "@/types/api";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export function OwnerTurfFormModal({
  turf,
  onClose,
  onSaved,
}: {
  turf: OwnerTurf | null;
  onClose: () => void;
  onSaved: (turf: OwnerTurf) => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TurfFormInput, unknown, TurfFormValues>({
    resolver: zodResolver(turfFormSchema),
    defaultValues: turf
      ? {
          name: turf.name,
          description: turf.description,
          location: turf.location,
          hourlyRate: turf.hourlyRate,
          timeZone: turf.timeZone,
        }
      : {
          name: "",
          description: "",
          location: "",
          hourlyRate: 1000,
          timeZone: "Asia/Dhaka",
        },
  });

  async function onSubmit(values: TurfFormValues) {
    setServerError(null);

    try {
      const saved = turf
        ? await updateOwnerTurf(turf.id, values)
        : await createOwnerTurf(values);
      onSaved(saved);
    } catch (error) {
      setServerError(errorMessage(error));
    }
  }

  return (
    <Modal
      open
      title={turf ? "Edit turf details" : "Add a new turf"}
      description={
        turf
          ? "Update the public details for this venue."
          : "New turfs start as drafts. Publish when the details are ready."
      }
      onClose={onClose}
      wide
      footer={
        <>
          <button
            type="button"
            className="btn-secondary px-5 py-2.5 text-sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="owner-turf-form"
            className="btn-primary px-5 py-2.5 text-sm"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {isSubmitting ? "Saving…" : turf ? "Save changes" : "Create draft"}
          </button>
        </>
      }
    >
      <form id="owner-turf-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError ? <Notice tone="error">{serverError}</Notice> : null}
        <div>
          <label htmlFor="turf-name" className="label-field">
            Turf name
          </label>
          <input
            id="turf-name"
            className="input-field"
            placeholder="e.g. Green Field Arena"
            aria-invalid={errors.name ? "true" : undefined}
            {...register("name")}
          />
          {errors.name ? <p className="field-error">{errors.name.message}</p> : null}
        </div>
        <div>
          <label htmlFor="turf-location" className="label-field">
            Location
          </label>
          <input
            id="turf-location"
            className="input-field"
            placeholder="Area, city"
            aria-invalid={errors.location ? "true" : undefined}
            {...register("location")}
          />
          {errors.location ? (
            <p className="field-error">{errors.location.message}</p>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="turf-hourly-rate" className="label-field">
              Hourly rate (BDT)
            </label>
            <input
              id="turf-hourly-rate"
              type="number"
              min={1}
              step={1}
              className="input-field"
              aria-invalid={errors.hourlyRate ? "true" : undefined}
              {...register("hourlyRate", { valueAsNumber: true })}
            />
            {errors.hourlyRate ? (
              <p className="field-error">{errors.hourlyRate.message}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="turf-timezone" className="label-field">
              Time zone
            </label>
            <input
              id="turf-timezone"
              list="turf-timezone-options"
              className="input-field"
              placeholder="Asia/Dhaka"
              aria-invalid={errors.timeZone ? "true" : undefined}
              {...register("timeZone")}
            />
            <datalist id="turf-timezone-options">
              {TIME_ZONE_OPTIONS.map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
            {errors.timeZone ? (
              <p className="field-error">{errors.timeZone.message}</p>
            ) : null}
          </div>
        </div>
        <div>
          <label htmlFor="turf-description" className="label-field">
            Description
          </label>
          <textarea
            id="turf-description"
            rows={4}
            className="input-field h-auto min-h-28 py-3"
            placeholder="Surface, facilities, parking, changing rooms…"
            aria-invalid={errors.description ? "true" : undefined}
            {...register("description")}
          />
          {errors.description ? (
            <p className="field-error">{errors.description.message}</p>
          ) : null}
        </div>
        <p className="text-xs leading-5 text-slate-500">
          Cover photos are not managed here because the API currently exposes only image
          storage keys, not public image URLs or an upload flow.
        </p>
      </form>
    </Modal>
  );
}

interface HourRow {
  dayOfWeek: number;
  isClosed: boolean;
  opens: string;
  closes: string;
}

function buildRows(turf: OwnerTurf): HourRow[] {
  return Array.from({ length: 7 }, (_, dayOfWeek) => {
    const existing = turf.operatingHours.find((hour) => hour.dayOfWeek === dayOfWeek);

    if (!existing || existing.isClosed) {
      return {
        dayOfWeek,
        isClosed: true,
        opens: "09:00",
        closes: "17:00",
      };
    }

    return {
      dayOfWeek,
      isClosed: false,
      opens: formatMinuteForInput(existing.opensAtMinute),
      closes: formatMinuteForInput(existing.closesAtMinute),
    };
  });
}

export function OwnerHoursModal({
  turf,
  onClose,
  onSaved,
}: {
  turf: OwnerTurf;
  onClose: () => void;
  onSaved: (hours: TurfOperatingHour[]) => void;
}) {
  const [rows, setRows] = useState<HourRow[]>(() => buildRows(turf));
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function updateRow(dayOfWeek: number, patch: Partial<HourRow>) {
    setRows((current) =>
      current.map((row) => (row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row)),
    );
  }

  async function handleSave() {
    setServerError(null);
    const nextErrors: Record<number, string> = {};
    const payload: OperatingHourWrite[] = [];

    for (const row of rows) {
      if (row.isClosed) {
        payload.push({
          dayOfWeek: row.dayOfWeek,
          opensAtMinute: 0,
          closesAtMinute: 0,
          isClosed: true,
        });
        continue;
      }

      const opens = parseTimeToMinute(row.opens);
      const closes = parseTimeToMinute(row.closes);

      if (opens === null || opens >= 1440) {
        nextErrors[row.dayOfWeek] = "Enter an opening time as HH:MM (00:00–23:59).";
        continue;
      }

      if (closes === null) {
        nextErrors[row.dayOfWeek] = "Enter a closing time as HH:MM (up to 24:00).";
        continue;
      }

      if (closes <= opens) {
        nextErrors[row.dayOfWeek] = "Closing time must be after opening time.";
        continue;
      }

      payload.push({
        dayOfWeek: row.dayOfWeek,
        opensAtMinute: opens,
        closesAtMinute: closes,
        isClosed: false,
      });
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const hours = await replaceOwnerTurfHours(turf.id, payload);
      onSaved(hours);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title="Weekly opening hours"
      description={`${turf.name} · ${turf.timeZone}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button
            type="button"
            className="btn-secondary px-5 py-2.5 text-sm"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary px-5 py-2.5 text-sm"
            onClick={handleSave}
            disabled={saving || rows.length !== 7}
          >
            {saving ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {saving ? "Saving hours…" : "Save hours"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {serverError ? <Notice tone="error">{serverError}</Notice> : null}
        <p className="text-sm leading-6 text-slate-600">
          Use 24-hour HH:MM times. Closing time may be 24:00 for midnight. A day is saved as
          open only when “Closed” is unchecked.
        </p>
        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row.dayOfWeek}
              className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="w-24 text-sm font-extrabold text-slate-900">
                  {dayName(row.dayOfWeek)}
                </p>
                <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-600">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-emerald-700"
                      checked={row.isClosed}
                      onChange={(event) =>
                        updateRow(row.dayOfWeek, { isClosed: event.target.checked })
                      }
                    />
                    Closed
                  </label>
                  <label className="sr-only" htmlFor={`opens-${row.dayOfWeek}`}>
                    {dayName(row.dayOfWeek)} opening time
                  </label>
                  <input
                    id={`opens-${row.dayOfWeek}`}
                    type="text"
                    inputMode="numeric"
                    placeholder="09:00"
                    value={row.opens}
                    disabled={row.isClosed}
                    onChange={(event) =>
                      updateRow(row.dayOfWeek, { opens: event.target.value })
                    }
                    className="input-field h-10 w-24 px-3 text-center text-sm"
                    aria-label={`${dayName(row.dayOfWeek)} opening time`}
                  />
                  <span className="text-xs font-bold text-slate-400">to</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="17:00"
                    value={row.closes}
                    disabled={row.isClosed}
                    onChange={(event) =>
                      updateRow(row.dayOfWeek, { closes: event.target.value })
                    }
                    className="input-field h-10 w-24 px-3 text-center text-sm"
                    aria-label={`${dayName(row.dayOfWeek)} closing time`}
                  />
                </div>
              </div>
              {!row.isClosed ? (
                <p className="mt-2 text-xs text-slate-500 sm:text-right">
                  Preview:{" "}
                  {parseTimeToMinute(row.opens) !== null &&
                  parseTimeToMinute(row.closes) !== null &&
                  (parseTimeToMinute(row.closes) ?? 0) >
                    (parseTimeToMinute(row.opens) ?? 0)
                    ? formatHourRange(
                        parseTimeToMinute(row.opens) ?? 0,
                        parseTimeToMinute(row.closes) ?? 0,
                      )
                    : "Enter a valid time range"}
                </p>
              ) : null}
              {errors[row.dayOfWeek] ? (
                <p className="field-error sm:text-right">{errors[row.dayOfWeek]}</p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
