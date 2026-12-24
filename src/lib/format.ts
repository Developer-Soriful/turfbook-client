const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export function formatCurrency(amount: number): string {
  return `৳${new Intl.NumberFormat("en-US").format(amount)}`;
}

export function formatMinutes(totalMinutes: number): string {
  const normalized = totalMinutes % 1440;
  const hours24 = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatHourRange(
  opensAtMinute: number,
  closesAtMinute: number,
): string {
  if (closesAtMinute === 1440) {
    return `${formatMinutes(opensAtMinute)} – 12:00 AM`;
  }

  return `${formatMinutes(opensAtMinute)} – ${formatMinutes(closesAtMinute)}`;
}

export function dayName(dayOfWeek: number): string {
  return DAY_NAMES[dayOfWeek] ?? `Day ${dayOfWeek}`;
}

export function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function roleLabel(role: "PLAYER" | "OWNER" | "ADMIN"): string {
  switch (role) {
    case "PLAYER":
      return "Player";
    case "OWNER":
      return "Turf owner";
    case "ADMIN":
      return "Administrator";
  }
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
