import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth/minimal";
import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import type * as databaseSchema from "../../db/schema";
import { betterAuthSchema, staffSession, staffUser } from "../../db/schema";
import { isStaffAuthPathEnabled } from "./endpoint-inventory";
import { hashStaffPassword, verifyStaffPassword } from "./password";
import {
  sanitiseClientIpRequest,
  type ClientIpConfiguration,
} from "./client-ip";
import { createHashedRateLimitStorage } from "./rate-limit-storage";
import {
  clampStaffSessionExpiresAt,
  minimiseStaffSessionMetadata,
  STAFF_SESSION_MAX_AGE_SECONDS,
} from "./session-metadata";

export type StaffDatabase = NodePgDatabase<typeof databaseSchema>;

/** Installed Better Auth version this configuration is validated against. */
export const BETTER_AUTH_INSTALLED_VERSION = "1.6.23" as const;

export interface StaffAuthRuntimeOptions {
  readonly baseURL: string;
  readonly database: StaffDatabase;
  readonly secret: string;
  readonly secureCookies?: boolean;
  readonly trustedOrigins?: readonly string[];
  readonly clientIp?: ClientIpConfiguration;
  readonly ipRateLimitEnabled?: boolean;
}

function validatedOrigin(value: string, field: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError(`${field} must be an absolute URL`);
  }

  const isLocal =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "[::1]";
  if (url.protocol !== "https:" && !(isLocal && url.protocol === "http:")) {
    throw new TypeError(`${field} must use HTTPS outside local development`);
  }
  if (
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new TypeError(
      `${field} must be an origin without credentials, query, or fragment`,
    );
  }
  if (url.pathname !== "/") {
    throw new TypeError(`${field} must not contain a path`);
  }

  return url.origin;
}

function validateOptions(options: StaffAuthRuntimeOptions): Readonly<{
  baseURL: string;
  secureCookies: boolean;
  trustedOrigins: readonly string[];
}> {
  if (Buffer.byteLength(options.secret, "utf8") < 32) {
    throw new TypeError("Better Auth secret must contain at least 32 bytes");
  }

  const baseURL = validatedOrigin(options.baseURL, "baseURL");
  const trustedOrigins = new Set([baseURL]);
  for (const [index, origin] of (options.trustedOrigins ?? []).entries()) {
    trustedOrigins.add(validatedOrigin(origin, `trustedOrigins[${index}]`));
  }

  return Object.freeze({
    baseURL,
    secureCookies: options.secureCookies ?? baseURL.startsWith("https://"),
    trustedOrigins: Object.freeze([...trustedOrigins]),
  });
}

function authPathname(request: Request, baseURL: string): string {
  const basePath = new URL(baseURL).pathname.replace(/\/+$/u, "") || "/";
  const requestPath = new URL(request.url).pathname;
  if (basePath === "/") return requestPath;
  if (requestPath === basePath) return "/";
  if (requestPath.startsWith(`${basePath}/`)) {
    return requestPath.slice(basePath.length);
  }
  return requestPath;
}

/**
 * Creates the Better Auth instance only after validated runtime configuration and
 * a database have been supplied. Public sign-up is disabled: identities are staff-only.
 *
 * Session tokens: Better Auth 1.6.23 stores the opaque session token as plaintext in
 * `platform.session.token`. Cookie signing and database isolation are mitigations;
 * tokens are not hashed at rest.
 */
export function createStaffAuth(options: StaffAuthRuntimeOptions) {
  const runtime = validateOptions(options);
  const rateLimitStorage = createHashedRateLimitStorage(
    options.secret,
    options.database,
  );

  const auth = betterAuth({
    account: {
      accountLinking: {
        enabled: false,
      },
      encryptOAuthTokens: true,
      storeStateStrategy: "database",
    },
    advanced: {
      crossSubDomainCookies: {
        enabled: false,
      },
      database: {
        generateId: false,
      },
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: runtime.secureCookies,
      },
      disableCSRFCheck: false,
      disableOriginCheck: false,
      ipAddress: {
        // Session rows still store ipAddress=null via minimiseStaffSessionMetadata;
        // rate-limit keys are HMAC'd before persistence.
        disableIpTracking: options.ipRateLimitEnabled === false,
        ...(options.ipRateLimitEnabled === false ||
        options.clientIp === undefined
          ? {}
          : {
              // The ingress strips and reissues this dedicated single-value
              // header. Do not make Better Auth reinterpret it as an XFF chain.
              ipAddressHeaders: [options.clientIp.header],
            }),
      },
      useSecureCookies: runtime.secureCookies,
    },
    baseURL: runtime.baseURL,
    database: drizzleAdapter(options.database, {
      provider: "pg",
      schema: betterAuthSchema,
      transaction: true,
    }),
    databaseHooks: {
      session: {
        create: {
          after: async (session) => {
            await options.database
              .update(staffUser)
              .set({ lastLoginAt: new Date() })
              .where(eq(staffUser.id, session.userId));
          },
          before: async (session) => {
            const [user] = await options.database
              .select({ status: staffUser.status })
              .from(staffUser)
              .where(eq(staffUser.id, session.userId))
              .limit(1);
            if (user?.status !== "active") {
              return false;
            }
            const createdAt =
              session.createdAt instanceof Date
                ? session.createdAt
                : new Date();
            const expiresAt =
              session.expiresAt instanceof Date
                ? clampStaffSessionExpiresAt(session.expiresAt, createdAt)
                : clampStaffSessionExpiresAt(
                    new Date(
                      createdAt.getTime() +
                        STAFF_SESSION_MAX_AGE_SECONDS * 1_000,
                    ),
                    createdAt,
                  );
            return {
              data: {
                ...session,
                expiresAt,
                ...minimiseStaffSessionMetadata(options.secret, session),
              },
            };
          },
        },
      },
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              email: user.email.trim().toLowerCase(),
            },
          }),
        },
        update: {
          before: async (user) => ({
            data: {
              ...user,
              ...(user.email === undefined
                ? {}
                : { email: user.email.trim().toLowerCase() }),
            },
          }),
        },
      },
    },
    emailAndPassword: {
      autoSignIn: false,
      disableSignUp: true,
      enabled: true,
      maxPasswordLength: 128,
      minPasswordLength: 14,
      password: {
        hash: hashStaffPassword,
        verify: verifyStaffPassword,
      },
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
    },
    rateLimit: {
      customRules: {
        "/request-password-reset": { max: 3, window: 60 },
        "/sign-in/email": { max: 10, window: 60 },
      },
      customStorage: rateLimitStorage,
      enabled: options.ipRateLimitEnabled ?? true,
      max: 100,
      window: 60,
    },
    secret: options.secret,
    session: {
      cookieCache: {
        enabled: false,
      },
      expiresIn: STAFF_SESSION_MAX_AGE_SECONDS,
      updateAge: 15 * 60,
    },
    telemetry: {
      enabled: false,
    },
    trustedOrigins: [...runtime.trustedOrigins],
    user: {
      additionalFields: {
        lastLoginAt: {
          input: false,
          required: false,
          returned: true,
          type: "date",
        },
        mfaReady: {
          defaultValue: false,
          input: false,
          required: true,
          returned: true,
          type: "boolean",
        },
        preferredLocale: {
          defaultValue: "en",
          input: true,
          required: true,
          returned: true,
          type: ["en", "el"],
        },
        profileSlug: {
          input: false,
          required: false,
          returned: true,
          type: "string",
        },
        status: {
          defaultValue: "invited",
          input: false,
          required: true,
          returned: true,
          type: ["invited", "active", "suspended", "disabled"],
        },
      },
      changeEmail: {
        enabled: false,
      },
      deleteUser: {
        enabled: false,
      },
    },
    verification: {
      storeIdentifier: "hashed",
    },
  });

  const guardedHandler = async (request: Request): Promise<Response> => {
    const pathname = authPathname(request, "/api/auth");
    if (!isStaffAuthPathEnabled(pathname)) {
      return new Response("Not Found", { status: 404 });
    }

    const sanitisedRequest =
      options.clientIp === undefined || options.ipRateLimitEnabled === false
        ? request
        : sanitiseClientIpRequest(request, options.clientIp);
    const session = await auth.api.getSession({
      headers: sanitisedRequest.headers,
      query: { disableCookieCache: true },
    });
    if (session !== null && session.user.status !== "active") {
      // Admin status mutation routes are launch-blocked, but this still closes
      // already-issued sessions if an inactive account reaches an auth route.
      await options.database
        .delete(staffSession)
        .where(eq(staffSession.userId, session.user.id));
      return new Response("Unauthorized", { status: 401 });
    }
    return auth.handler(sanitisedRequest);
  };

  return Object.assign(auth, { handler: guardedHandler });
}

export type StaffAuth = ReturnType<typeof createStaffAuth>;

export interface LazyStaffAuth {
  readonly get: () => Promise<StaffAuth>;
  readonly handler: (request: Request) => Promise<Response>;
}

/** Rejections are not cached, allowing a corrected runtime configuration to retry. */
export function createLazyStaffAuth(
  loadOptions: () => StaffAuthRuntimeOptions | Promise<StaffAuthRuntimeOptions>,
): LazyStaffAuth {
  let pending: Promise<StaffAuth> | undefined;

  const get = (): Promise<StaffAuth> => {
    if (pending !== undefined) {
      return pending;
    }

    const attempt = Promise.resolve().then(loadOptions).then(createStaffAuth);
    pending = attempt;
    void attempt.catch(() => {
      if (pending === attempt) {
        pending = undefined;
      }
    });
    return attempt;
  };

  return Object.freeze({
    get,
    handler: async (request: Request): Promise<Response> =>
      (await get()).handler(request),
  });
}

export {
  clampStaffSessionExpiresAt,
  minimiseStaffSessionMetadata,
  STAFF_SESSION_MAX_AGE_SECONDS,
} from "./session-metadata";
