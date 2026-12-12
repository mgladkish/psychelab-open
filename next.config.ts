import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,
  serverExternalPackages: ["pg", "pino"],
  experimental: {
    typedEnv: true,
    // The dev-only React debug channel (Next 16.3+) misreads Playwright's
    // WebKit navigation timing (responseStart = 0 on a fresh load) as a
    // Safari cache restore and forces location.reload() right after load,
    // which steals focus mid-test. Browser tests run the dev server under
    // APP_ENV=test, so switch the channel off there only.
    ...(process.env["APP_ENV"] === "test" ? { reactDebugChannel: false } : {}),
  },
  images: {
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default withNextIntl(nextConfig);
