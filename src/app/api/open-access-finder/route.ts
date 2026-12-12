import { NextResponse } from "next/server";

import {
  invalidDoiResponse,
  type OpenAccessFinderApiResponse,
} from "@/domain/open-access-finder";
import { getConfig } from "@/config/env";
import { hmacSha256 } from "@/lib/crypto";
import { correlationIdFromHeaders } from "@/lib/correlation";
import {
  HttpBodyError,
  readJsonBody,
  verifyMutationRequest,
} from "@/lib/http-security";
import { logger } from "@/lib/logger";
import type { RateLimitResult } from "@/lib/rate-limit";
import { openAccessRateLimiter } from "@/server/open-access-finder/rate-limit";
import { resolveTrustedClientIp } from "@/server/auth/client-ip";
import {
  CrossrefProvider,
  lookupOpenAccess,
  OpenAlexProvider,
} from "@/server/open-access-finder";

const MAX_REQUEST_BYTES = 2_048;
const LOOKUP_RATE_LIMIT = Object.freeze({
  limit: 20,
  windowMs: 60_000,
  failureMode: "closed" as const,
});

function json(
  body: OpenAccessFinderApiResponse,
  status = 200,
  headers: Readonly<Record<string, string>> = {},
): NextResponse<OpenAccessFinderApiResponse> {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet, noimageindex",
      ...headers,
    },
  });
}

function clientRateLimitKey(
  request: Request,
  secret: string,
  clientIpHeader: string | undefined,
): string {
  const ip =
    clientIpHeader === undefined
      ? null
      : resolveTrustedClientIp(request.headers, {
          header: clientIpHeader,
          trustedProxyCidrs: [],
        });
  return ip === null
    ? "open-access-finder:anonymous"
    : `open-access-finder:${hmacSha256(ip, secret)}`;
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  const correlationId = correlationIdFromHeaders(request.headers);
  const config = getConfig();
  const requestOrigin = new URL(request.url).origin;
  const configuredOrigin = new URL(config.NEXT_PUBLIC_APP_URL).origin;
  const originCheck = verifyMutationRequest(request, [
    ...new Set([configuredOrigin, requestOrigin]),
  ]);
  if (!originCheck.ok) {
    return json({ state: "provider-unavailable" }, originCheck.status, {
      "X-Correlation-Id": correlationId,
    });
  }

  let rate: RateLimitResult;
  try {
    const key = clientRateLimitKey(
      request,
      config.BETTER_AUTH_SECRET,
      config.AUTH_CLIENT_IP_HEADER,
    );
    // An absent/malformed edge-owned value must not put all deployed visitors
    // into one shared anonymous bucket or trust a spoofable forwarding chain.
    if (
      config.APP_ENV !== "development" &&
      config.APP_ENV !== "test" &&
      key === "open-access-finder:anonymous"
    )
      throw new Error("Trusted client key unavailable");
    rate = await openAccessRateLimiter(config).consume(
      clientRateLimitKey(
        request,
        config.BETTER_AUTH_SECRET,
        config.AUTH_CLIENT_IP_HEADER,
      ),
      LOOKUP_RATE_LIMIT,
    );
  } catch {
    return json(
      { state: "provider-unavailable", errorCode: "rate-limit-unavailable" },
      503,
      { "X-Correlation-Id": correlationId },
    );
  }
  if (!rate.allowed) {
    return json(
      {
        state: "provider-unavailable",
        errorCode: "rate-limited",
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      429,
      {
        "Retry-After": String(rate.retryAfterSeconds),
        "X-Correlation-Id": correlationId,
      },
    );
  }

  let body: { doi?: unknown };
  try {
    body = await readJsonBody<{ doi?: unknown }>(request, MAX_REQUEST_BYTES);
  } catch (error) {
    const status = error instanceof HttpBodyError ? error.status : 400;
    return json({ state: "invalid-doi", errorCode: "invalid-doi" }, status, {
      "X-Correlation-Id": correlationId,
    });
  }

  const providers = [
    new OpenAlexProvider(config.OPENALEX_API_KEY),
    new CrossrefProvider(config.CROSSREF_MAILTO),
  ] as const;
  const lookup = await lookupOpenAccess(body.doi, providers);
  const response =
    lookup.kind === "invalid-doi"
      ? json(invalidDoiResponse(), 400, {
          "X-Correlation-Id": correlationId,
        })
      : json(
          { state: lookup.result.state, result: lookup.result },
          lookup.result.state === "provider-unavailable" ? 503 : 200,
          {
            "X-Correlation-Id": correlationId,
          },
        );

  logger.info(
    {
      correlationId,
      outcome:
        lookup.kind === "invalid-doi" ? "invalid-doi" : lookup.result.state,
      durationMs: Math.round(performance.now() - startedAt),
    },
    "open_access_finder_lookup",
  );
  return response;
}

export async function GET(): Promise<Response> {
  return new Response(null, {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}
