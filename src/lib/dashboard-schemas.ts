import { z } from "zod";

export const turfFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Turf name must contain at least 2 characters.")
    .max(100, "Turf name cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(2000, "Description cannot exceed 2000 characters."),
  location: z
    .string()
    .trim()
    .min(2, "Location must contain at least 2 characters.")
    .max(200, "Location cannot exceed 200 characters."),
  hourlyRate: z.coerce
    .number()
    .int("Hourly rate must be a whole number.")
    .positive("Hourly rate must be greater than 0.")
    .max(2_000_000_000, "Hourly rate is too large."),
  timeZone: z
    .string()
    .trim()
    .min(1, "Time zone is required.")
    .max(64, "Time zone cannot exceed 64 characters.")
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Time zone must be a valid IANA time zone."),
});

export type TurfFormInput = z.input<typeof turfFormSchema>;
export type TurfFormValues = z.output<typeof turfFormSchema>;

export const TIME_ZONE_OPTIONS = [
  "Asia/Dhaka",
  "Asia/Kolkata",
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
] as const;

export function parseTimeToMinute(value: string): number | null {
  const trimmed = value.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);

  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || minutes > 59) {
    return null;
  }

  if (hours === 24 && minutes === 0) {
    return 1440;
  }

  if (hours < 0 || hours > 23) {
    return null;
  }

  return hours * 60 + minutes;
}

export function formatMinuteForInput(minute: number): string {
  const hours = Math.floor(minute / 60);
  const minutes = minute % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
