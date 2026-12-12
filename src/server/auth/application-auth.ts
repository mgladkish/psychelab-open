import { getConfig } from "../../config/env";
import { getDatabase } from "../../db/client";
import { createLazyStaffAuth } from "./staff-auth";

/**
 * Application singleton. Importing this module reads no environment variables
 * and opens no database connection; both happen on the first auth request.
 */
const applicationStaffAuth = createLazyStaffAuth(() => {
  const config = getConfig();
  if (config.APP_ENV === "public-demo") {
    throw new Error("Staff authentication is disabled in public-demo mode");
  }
  return {
    baseURL: config.BETTER_AUTH_URL,
    database: getDatabase(),
    secret: config.BETTER_AUTH_SECRET,
    ipRateLimitEnabled: config.AUTH_IP_RATE_LIMIT_ENABLED,
    secureCookies:
      config.APP_ENV === "staging" || config.APP_ENV === "production",
    trustedOrigins: [config.NEXT_PUBLIC_APP_URL],
    ...(config.AUTH_CLIENT_IP_HEADER === undefined ||
    config.AUTH_TRUSTED_PROXY_CIDRS === undefined
      ? {}
      : {
          clientIp: {
            header: config.AUTH_CLIENT_IP_HEADER,
            trustedProxyCidrs: config.AUTH_TRUSTED_PROXY_CIDRS,
          },
        }),
  };
});

export const getApplicationStaffAuth = applicationStaffAuth.get;
export const handleApplicationStaffAuthRequest = applicationStaffAuth.handler;
