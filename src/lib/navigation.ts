import type { UserRole } from "@/types/api";

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case "PLAYER":
      return "/player";
    case "OWNER":
      return "/owner";
    case "ADMIN":
      return "/admin";
  }
}

export function resolvePostLoginPath(nextPath: string, role: UserRole): string {
  if (nextPath && nextPath !== "/") {
    return parseSafeNextPath(nextPath);
  }
  return roleHomePath(role);
}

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
