import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { routing } from "@/i18n/routing";
import {
  effectivePublicationPolicy,
  publicationResponseHeaders,
} from "@/server/routing";

const handleInternationalization = createMiddleware(routing);

function createContentSecurityPolicy(nonce: string) {
  const development = process.env.NODE_ENV === "development";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    `style-src 'self'${development ? " 'unsafe-inline'" : ` 'nonce-${nonce}'`}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${development ? " ws: wss:" : ""}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(development ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join("; ");
}

function addResponseSecurityHeaders(
  response: NextResponse,
  contentSecurityPolicy: string,
  publicationHeaders: Readonly<Record<string, string>>,
  removeDiscoveryHeaders: boolean,
) {
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("Origin-Agent-Cluster", "?1");
  response.headers.set(
    "Permissions-Policy",
    "accelerometer=(), autoplay=(), browsing-topics=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), interest-cohort=(), magnetometer=(), microphone=(), payment=(), publickey-credentials-get=(), screen-wake-lock=(), usb=()",
  );
  Object.entries(publicationHeaders).forEach(([name, value]) =>
    response.headers.set(name, value),
  );
  if (removeDiscoveryHeaders) {
    response.headers.delete("Link");
  }

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const contentSecurityPolicy = createContentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  const pathnameLocale = request.nextUrl.pathname.split("/")[1];
  const locale =
    routing.locales.find((candidate) => candidate === pathnameLocale) ??
    routing.defaultLocale;

  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);
  requestHeaders.set("x-next-intl-locale", locale);

  const securedRequest = new NextRequest(request, { headers: requestHeaders });
  const apiLike = /^\/(?:api|trpc)(?:\/|$)/u.test(request.nextUrl.pathname);
  const response = apiLike
    ? NextResponse.next({ request: { headers: requestHeaders } })
    : handleInternationalization(securedRequest);

  if (!apiLike) {
    // Forward the nonce-bearing request headers through next-intl's rewrite.
    const forwardingResponse = NextResponse.next({
      request: { headers: requestHeaders },
    });
    for (const [name, value] of forwardingResponse.headers) {
      if (
        name === "x-middleware-override-headers" ||
        name.startsWith("x-middleware-request-")
      ) {
        response.headers.set(name, value);
      }
    }
  }

  const publicationPolicy = effectivePublicationPolicy(
    request.nextUrl.pathname,
    {
      method: request.method,
      hasAuthorization: request.headers.has("authorization"),
      hasCookie: request.headers.has("cookie"),
      hasSearchParameters: request.nextUrl.search !== "",
    },
  );
  addResponseSecurityHeaders(
    response,
    contentSecurityPolicy,
    publicationResponseHeaders(publicationPolicy),
    // cacheAudience is cache/discovery policy only — not HTTP authorization.
    publicationPolicy.cacheAudience === "non_shared",
  );
  return response;
}

export const config = {
  matcher: [
    {
      // Keep this literal so Next.js can statically analyze the matcher.
      source:
        "/((?!_next|_vercel|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml).*)",
    },
  ],
};
