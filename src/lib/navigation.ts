export function parseSafeNextPath(
  value: string | string[] | undefined,
): string {
  const raw = Array.isArray(value) ? value[0] : value;

  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.startsWith("/\\") ||
    raw.startsWith("/login") ||
    raw.startsWith("/register")
  ) {
    return "/";
  }

  return raw;
}
