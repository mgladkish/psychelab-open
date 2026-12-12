/**
 * Exact Better Auth paths that remain mounted for staff email authentication.
 * Everything else is rejected with 404 before the Better Auth router runs.
 */
export const staffAuthEnabledExactPaths = Object.freeze([
  "/sign-in/email",
  "/sign-out",
  "/get-session",
  "/ok",
  "/error",
  "/change-password",
  "/update-user",
  "/update-session",
  "/verify-password",
  "/request-password-reset",
  "/reset-password",
  "/send-verification-email",
  "/verify-email",
  "/list-sessions",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
] as const);

export type StaffAuthEnabledExactPath =
  (typeof staffAuthEnabledExactPaths)[number];

/** Dynamic path prefixes that remain allowed (token-bearing reset callback). */
export const staffAuthEnabledPathPrefixes = Object.freeze([
  "/reset-password/",
] as const);

export function isStaffAuthPathEnabled(pathname: string): boolean {
  if ((staffAuthEnabledExactPaths as readonly string[]).includes(pathname)) {
    return true;
  }
  return staffAuthEnabledPathPrefixes.some(
    (prefix) => pathname === prefix.slice(0, -1) || pathname.startsWith(prefix),
  );
}
