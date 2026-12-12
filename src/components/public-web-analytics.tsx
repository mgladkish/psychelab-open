"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";

import { publicationPolicyForPathname } from "@/domain/publication-policy";

const URL_PARSE_BASE = "https://psychelab.invalid";

export function isPublicAnalyticsPathname(pathname: string): boolean {
  return publicationPolicyForPathname(pathname).cacheAudience === "shared";
}

/**
 * Keep aggregate traffic telemetry on the reviewed public route inventory.
 * Custom events and protected, participant, staff, API, or unknown routes fail
 * closed and never reach Vercel Web Analytics.
 */
export function publicPageviewOnly(
  event: BeforeSendEvent,
): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;

  try {
    const url = new URL(event.url, URL_PARSE_BASE);
    if (!isPublicAnalyticsPathname(url.pathname)) return null;
    url.search = "";
    url.hash = "";
    return { ...event, url: url.toString() };
  } catch {
    return null;
  }
}

export function PublicWebAnalytics() {
  const pathname = usePathname();

  if (!isPublicAnalyticsPathname(pathname)) return null;
  return <Analytics beforeSend={publicPageviewOnly} />;
}
