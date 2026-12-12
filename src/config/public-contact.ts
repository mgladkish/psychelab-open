type PublicContactEnvironment =
  NodeJS.ProcessEnv | Partial<Record<"NEXT_PUBLIC_CONTACT_EMAIL", string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Owner-chosen published address (18 September 2026). */
const DEFAULT_CONTACT_EMAIL = "m.gladkov@acg.edu";

/**
 * The published corrections/privacy contact for this public prototype.
 *
 * `NEXT_PUBLIC_CONTACT_EMAIL` overrides the default; set it to `none` to
 * publish no address, in which case the interface says so instead of
 * inventing one. The value is presentation-only and never used for research
 * or participant correspondence.
 */
export function publicContactEmail(
  environment: PublicContactEnvironment = process.env,
): string | undefined {
  const raw = environment.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (raw === "none") return undefined;
  const value = raw === undefined || raw === "" ? DEFAULT_CONTACT_EMAIL : raw;
  return emailPattern.test(value) ? value : undefined;
}
