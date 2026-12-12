const localApplicationUrl = "http://localhost:3000";

type PublicApplicationEnvironment =
  | NodeJS.ProcessEnv
  | Partial<
      Record<
        "NEXT_PUBLIC_APP_URL" | "VERCEL_PROJECT_PRODUCTION_URL" | "VERCEL_URL",
        string
      >
    >;

function vercelUrl(value: string): string {
  return value.includes("://") ? value : `https://${value}`;
}

/**
 * Resolves the canonical public origin used by metadata, discovery files, and
 * structured data. An explicit application URL wins; Vercel's stable
 * production hostname is preferred over its deployment-specific hostname.
 */
export function publicApplicationOrigin(
  environment: PublicApplicationEnvironment = process.env,
): string {
  const configured = environment.NEXT_PUBLIC_APP_URL;
  const vercelProductionUrl = environment.VERCEL_PROJECT_PRODUCTION_URL;
  const vercelDeploymentUrl = environment.VERCEL_URL;
  const candidate =
    configured ??
    (vercelProductionUrl === undefined
      ? vercelDeploymentUrl === undefined
        ? localApplicationUrl
        : vercelUrl(vercelDeploymentUrl)
      : vercelUrl(vercelProductionUrl));
  const url = new URL(candidate);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TypeError("Public application URL must use HTTP or HTTPS");
  }

  return url.origin;
}
