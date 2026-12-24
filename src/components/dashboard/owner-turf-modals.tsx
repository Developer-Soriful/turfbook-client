"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { Modal, Notice } from "@/components/dashboard/dashboard-ui";
import {
  createOwnerTurf,
  createOwnerTurfImage,
  deleteOwnerTurfImage,
  ApiError,
  replaceOwnerTurfHours,
  updateOwnerTurf,
  updateOwnerTurfImage,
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
  TurfImage,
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

const STORAGE_KEY_PATTERN =
  /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/;

function sortImages(images: TurfImage[]): TurfImage[] {
  return [...images].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}

export function OwnerImagesModal({
  turf,
  onClose,
  onUpdated,
}: {
  turf: OwnerTurf;
  onClose: () => void;
  onUpdated: (images: TurfImage[]) => void;
}) {
  const [images, setImages] = useState<TurfImage[]>(() => sortImages(turf.images));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [altText, setAltText] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setStorageKey("");
    setSortOrder(String(images.length));
    setAltText("");
    setError(null);
  }

  function startEdit(image: TurfImage) {
    setEditingId(image.id);
    setStorageKey(image.storageKey);
    setSortOrder(String(image.sortOrder));
    setAltText(image.altText ?? "");
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedKey = storageKey.trim();
    const parsedOrder = Number(sortOrder);
    const trimmedAlt = altText.trim();

    if (!trimmedKey || !STORAGE_KEY_PATTERN.test(trimmedKey)) {
      setError(
        "Storage key must be a relative object key (e.g. turfs/field-1.jpg) without URLs or traversal.",
      );
      return;
    }

    if (!Number.isInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 100_000) {
      setError("Sort order must be an integer between 0 and 100,000.");
      return;
    }

    if (trimmedAlt.length > 200) {
      setError("Alt text cannot exceed 200 characters.");
      return;
    }

    setBusyKey(editingId ? `save:${editingId}` : "create");
    setError(null);

    try {
      let nextImages: TurfImage[];

      if (editingId) {
        const updated = await updateOwnerTurfImage(turf.id, editingId, {
          storageKey: trimmedKey,
          sortOrder: parsedOrder,
          altText: trimmedAlt.length > 0 ? trimmedAlt : null,
        });
        nextImages = sortImages(
          images.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await createOwnerTurfImage(turf.id, {
          storageKey: trimmedKey,
          sortOrder: parsedOrder,
          ...(trimmedAlt.length > 0 ? { altText: trimmedAlt } : {}),
        });
        nextImages = sortImages([...images, created]);
      }

      setImages(nextImages);
      onUpdated(nextImages);
      setEditingId(null);
      setStorageKey("");
      setSortOrder(String(nextImages.length));
      setAltText("");
    } catch (caughtError) {
      setError(errorMessage(caughtError));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(image: TurfImage) {
    if (
      !window.confirm(
        `Permanently delete image "${image.storageKey}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    setBusyKey(`delete:${image.id}`);
    setError(null);

    try {
      await deleteOwnerTurfImage(turf.id, image.id);
      const nextImages = images.filter((item) => item.id !== image.id);
      setImages(nextImages);
      onUpdated(nextImages);
      if (editingId === image.id) {
        setEditingId(null);
        setStorageKey("");
        setSortOrder(String(nextImages.length));
        setAltText("");
      }
    } catch (caughtError) {
      setError(errorMessage(caughtError));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <Modal
      open
      title={`Manage images · ${turf.name}`}
      description="Create, edit, and permanently delete image metadata for this turf."
      onClose={onClose}
      wide
      footer={
        <button
          type="button"
          className="btn-secondary px-5 py-2.5 text-sm"
          onClick={onClose}
          disabled={busyKey !== null}
        >
          Done
        </button>
      }
    >
      <div className="space-y-6">
        {error ? <Notice tone="error">{error}</Notice> : null}

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              {editingId ? "Edit image metadata" : "Add image metadata"}
            </h3>
            {editingId ? (
              <button
                type="button"
                className="text-xs font-bold text-slate-600 underline underline-offset-2 hover:text-slate-900"
                onClick={resetForm}
              >
                Cancel edit
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="turf-image-key" className="label-field">
                Storage key
              </label>
              <input
                id="turf-image-key"
                type="text"
                className="input-field"
                placeholder="turfs/arena-main.jpg"
                value={storageKey}
                onChange={(event) => setStorageKey(event.target.value)}
                disabled={busyKey !== null}
              />
            </div>
            <div>
              <label htmlFor="turf-image-order" className="label-field">
                Sort order
              </label>
              <input
                id="turf-image-order"
                type="number"
                min={0}
                max={100000}
                step={1}
                className="input-field"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                disabled={busyKey !== null}
              />
            </div>
          </div>

          <div>
            <label htmlFor="turf-image-alt" className="label-field">
              Alt text (optional)
            </label>
            <input
              id="turf-image-alt"
              type="text"
              maxLength={200}
              className="input-field"
              placeholder="Floodlit 7-a-side turf pitch at dusk"
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              disabled={busyKey !== null}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="btn-primary px-4 py-2 text-xs"
              disabled={busyKey !== null}
            >
              {busyKey === "create" || busyKey?.startsWith("save:") ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : editingId ? (
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {editingId ? "Save image" : "Add image"}
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Saved images ({images.length})
          </h3>
          {images.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
              No image metadata attached to this turf yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {images.map((image) => {
                const deleting = busyKey === `delete:${image.id}`;
                return (
                  <li
                    key={image.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold text-slate-900">
                        {image.storageKey}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Order: {image.sortOrder}
                        {image.altText ? ` · ${image.altText}` : " · No alt text"}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        className="btn-secondary px-3 py-1.5 text-xs"
                        onClick={() => startEdit(image)}
                        disabled={busyKey !== null}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        onClick={() => handleDelete(image)}
                        disabled={busyKey !== null}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {deleting ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}
