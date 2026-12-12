import type { AppLocale } from "@/i18n/routing";

export function safeWorkspaceReturnPath(
  locale: AppLocale,
  value: string | undefined,
): string {
  const fallback = `/${locale}/workspace`;
  if (value === undefined || value.length > 512 || !value.startsWith("/")) {
    return fallback;
  }

  const rawPath = value.split(/[?#]/u, 1)[0]!;
  if (rawPath.includes("\\")) return fallback;
  try {
    if (
      rawPath
        .split("/")
        .some((segment) => [".", ".."].includes(decodeURIComponent(segment)))
    ) {
      return fallback;
    }
  } catch {
    return fallback;
  }

  let candidate: URL;
  try {
    candidate = new URL(value, "https://workspace.invalid");
  } catch {
    return fallback;
  }

  if (
    candidate.origin !== "https://workspace.invalid" ||
    candidate.hash !== "" ||
    candidate.username !== "" ||
    candidate.password !== ""
  ) {
    return fallback;
  }

  const pathPattern = new RegExp(
    `^/${locale}/(?:workspace|admin)(?:/[a-z0-9]+(?:-[a-z0-9]+)*)?$`,
    "u",
  );
  if (!pathPattern.test(candidate.pathname)) return fallback;

  if (
    [...candidate.searchParams.keys()].some((key) => key !== "organisation")
  ) {
    return fallback;
  }
  const organisations = candidate.searchParams.getAll("organisation");
  if (
    organisations.length > 1 ||
    (organisations.length === 1 &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(
        organisations[0]!,
      ))
  ) {
    return fallback;
  }

  return `${candidate.pathname}${candidate.search}`;
}
