import { z } from "zod";

import {
  parseTrustedProxyCidrs,
  validateClientIpHeader,
} from "@/server/auth/client-ip";
import { foundationServicePrincipals } from "@/db/principals";

const booleanFromString = (defaultValue: boolean) =>
  z
    .enum(["true", "false"])
    .default(defaultValue ? "true" : "false")
    .transform((value) => value === "true");

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.url().optional(),
);

const optionalConnectionString = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.string().min(1).optional(),
);

const optionalEmail = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.string().email().optional(),
);

const databasePrincipalMode = z
  .enum(["local_set_role", "separate_credentials"])
  .default("local_set_role");

const environmentSchema = z
  .object({
    APP_ENV: z
      .enum(["development", "test", "public-demo", "staging", "production"])
      .default("development"),
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
    /** Published corrections/privacy contact for the public prototype; presentation only. */
    NEXT_PUBLIC_CONTACT_EMAIL: optionalEmail,
    DATABASE_URL: z
      .string()
      .min(1)
      .default("postgresql://psychelab:psychelab@127.0.0.1:5432/psychelab"),
    /** Distinct migration identity; falls back to DATABASE_URL only outside production. */
    DATABASE_MIGRATION_URL: optionalConnectionString,
    DATABASE_PRINCIPAL_MODE: databasePrincipalMode,
    /**
     * JSON map of foundation service principal → connection string.
     * Required for each sensitive principal when DATABASE_PRINCIPAL_MODE=separate_credentials.
     */
    DATABASE_SERVICE_URLS_JSON: z.string().optional(),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
    AUTH_IP_RATE_LIMIT_ENABLED: booleanFromString(true),
    AUTH_CLIENT_IP_HEADER: optionalConnectionString,
    AUTH_TRUSTED_PROXY_CIDRS: optionalConnectionString,
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    BETTER_AUTH_SECRET: z
      .string()
      .default("development-only-auth-secret-change-me"),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    PUBLIC_ANALYTICS_ENABLED: booleanFromString(false),
    AI_ENABLED: booleanFromString(false),
    AI_GLOBAL_KILL_SWITCH: booleanFromString(true),
    AI_DAILY_COST_CAP_USD: z.coerce.number().min(0).max(1_000_000).default(0),
    AZURE_AI_ENABLED: booleanFromString(false),
    AZURE_AI_ENDPOINT: optionalUrl,
    AZURE_AI_API_KEY: z.string().optional(),
    AZURE_AI_DEPLOYMENT: z.string().optional(),
    OPENAI_COMPATIBLE_ENABLED: booleanFromString(false),
    OPENAI_COMPATIBLE_BASE_URL: optionalUrl,
    OPENAI_COMPATIBLE_API_KEY: z.string().optional(),
    OPENAI_COMPATIBLE_MODEL: z.string().optional(),
    /** Optional server-only credentials for the public DOI lookup tool. */
    OPENALEX_API_KEY: z.string().optional(),
    CROSSREF_MAILTO: optionalEmail,
    /** Shared Redis REST quota store; only hashed client keys and expiring counters. */
    DOI_RATE_LIMIT_REDIS_URL: optionalUrl,
    DOI_RATE_LIMIT_REDIS_TOKEN: optionalConnectionString,
    PARTICIPANT_CODE_PEPPER: z
      .string()
      .default("development-participant-pepper"),
    RANDOMISATION_SECRET: z
      .string()
      .default("development-randomisation-secret"),
    EXPORT_ENCRYPTION_KEY: z
      .string()
      .default("development-export-key-change-me"),
    AI_BUDGET_HMAC_SECRET: z
      .string()
      .default("development-ai-budget-hmac-secret-change-me"),
    AI_BUDGET_HMAC_KEY_VERSION: z.string().default("v1"),
    AI_PROVIDER_HOST_ALLOWLIST: z.string().optional(),
  })
  .transform((value) => {
    let serviceUrls: Readonly<Record<string, string>> = Object.freeze({});
    if (value.DATABASE_SERVICE_URLS_JSON) {
      const parsed: unknown = JSON.parse(value.DATABASE_SERVICE_URLS_JSON);
      if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("DATABASE_SERVICE_URLS_JSON must be a JSON object");
      }
      const entries: Record<string, string> = {};
      for (const [key, url] of Object.entries(parsed)) {
        if (typeof url !== "string" || url.length === 0) {
          throw new Error(
            `DATABASE_SERVICE_URLS_JSON entry ${key} must be a non-empty string`,
          );
        }
        entries[key] = url;
      }
      serviceUrls = Object.freeze(entries);
    }
    return {
      ...value,
      DATABASE_SERVICE_URLS: serviceUrls,
      DATABASE_MIGRATION_URL:
        value.DATABASE_MIGRATION_URL ?? value.DATABASE_URL,
      AUTH_CLIENT_IP_HEADER:
        value.AUTH_CLIENT_IP_HEADER === undefined
          ? undefined
          : validateClientIpHeader(value.AUTH_CLIENT_IP_HEADER),
      AUTH_TRUSTED_PROXY_CIDRS:
        value.AUTH_TRUSTED_PROXY_CIDRS === undefined
          ? undefined
          : parseTrustedProxyCidrs(value.AUTH_TRUSTED_PROXY_CIDRS),
    };
  })
  .superRefine((value, context) => {
    if (
      Boolean(value.DOI_RATE_LIMIT_REDIS_URL) !==
      Boolean(value.DOI_RATE_LIMIT_REDIS_TOKEN)
    ) {
      context.addIssue({
        code: "custom",
        path: ["DOI_RATE_LIMIT_REDIS_URL"],
        message: "DOI shared limiting requires both Redis REST URL and token",
      });
    }
    if (value.DOI_RATE_LIMIT_REDIS_URL) {
      const url = new URL(value.DOI_RATE_LIMIT_REDIS_URL);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      ) {
        context.addIssue({
          code: "custom",
          path: ["DOI_RATE_LIMIT_REDIS_URL"],
          message:
            "Redis REST URL must use HTTPS without credentials, query or fragment",
        });
      }
      if (
        value.BETTER_AUTH_SECRET.length < 32 ||
        value.BETTER_AUTH_SECRET.startsWith("development") ||
        !value.AUTH_CLIENT_IP_HEADER ||
        !value.AUTH_TRUSTED_PROXY_CIDRS?.length
      ) {
        context.addIssue({
          code: "custom",
          path: ["DOI_RATE_LIMIT_REDIS_URL"],
          message:
            "Shared DOI limiting requires a non-default 32-character BETTER_AUTH_SECRET and a configured trusted edge client IP header",
        });
      }
    }
    if (
      value.APP_ENV === "public-demo" &&
      (value.AI_ENABLED ||
        value.AZURE_AI_ENABLED ||
        value.OPENAI_COMPATIBLE_ENABLED ||
        !value.AI_GLOBAL_KILL_SWITCH)
    ) {
      context.addIssue({
        code: "custom",
        path: ["APP_ENV"],
        message:
          "public-demo disables all AI services and requires the global kill switch",
      });
    }
    if (
      value.AI_ENABLED &&
      !value.AI_GLOBAL_KILL_SWITCH &&
      value.AI_DAILY_COST_CAP_USD <= 0
    ) {
      context.addIssue({
        code: "custom",
        path: ["AI_DAILY_COST_CAP_USD"],
        message: "Enabled AI requires a positive hard daily cost cap",
      });
    }
    if (
      value.AZURE_AI_ENABLED &&
      (!value.AZURE_AI_ENDPOINT ||
        !value.AZURE_AI_API_KEY ||
        !value.AZURE_AI_DEPLOYMENT)
    ) {
      context.addIssue({
        code: "custom",
        path: ["AZURE_AI_ENABLED"],
        message: "Azure AI requires endpoint, key and deployment",
      });
    }
    if (
      value.OPENAI_COMPATIBLE_ENABLED &&
      (!value.OPENAI_COMPATIBLE_BASE_URL ||
        !value.OPENAI_COMPATIBLE_API_KEY ||
        !value.OPENAI_COMPATIBLE_MODEL)
    ) {
      context.addIssue({
        code: "custom",
        path: ["OPENAI_COMPATIBLE_ENABLED"],
        message: "OpenAI-compatible provider requires base URL, key and model",
      });
    }

    if (value.APP_ENV === "staging" || value.APP_ENV === "production") {
      if (value.DATABASE_PRINCIPAL_MODE !== "separate_credentials") {
        context.addIssue({
          code: "custom",
          path: ["DATABASE_PRINCIPAL_MODE"],
          message:
            "Staging and production must use separate_credentials database principal mode",
        });
      }
      if (
        !value.DATABASE_MIGRATION_URL ||
        value.DATABASE_MIGRATION_URL === value.DATABASE_URL
      ) {
        context.addIssue({
          code: "custom",
          path: ["DATABASE_MIGRATION_URL"],
          message:
            "Staging and production require a distinct DATABASE_MIGRATION_URL",
        });
      }
      for (const principal of foundationServicePrincipals) {
        const serviceUrl = value.DATABASE_SERVICE_URLS[principal];
        if (!serviceUrl) {
          context.addIssue({
            code: "custom",
            path: ["DATABASE_SERVICE_URLS_JSON"],
            message: `Staging and production require a direct credential for ${principal}`,
          });
          continue;
        }
        try {
          if (decodeURIComponent(new URL(serviceUrl).username) !== principal) {
            context.addIssue({
              code: "custom",
              path: ["DATABASE_SERVICE_URLS_JSON"],
              message: `Service credential for ${principal} must authenticate as ${principal}`,
            });
          }
        } catch {
          context.addIssue({
            code: "custom",
            path: ["DATABASE_SERVICE_URLS_JSON"],
            message: `Service credential for ${principal} must be a PostgreSQL connection URL`,
          });
        }
      }
    }

    if (
      value.AUTH_IP_RATE_LIMIT_ENABLED &&
      (value.APP_ENV === "staging" || value.APP_ENV === "production") &&
      (!value.AUTH_CLIENT_IP_HEADER ||
        !value.AUTH_TRUSTED_PROXY_CIDRS ||
        value.AUTH_TRUSTED_PROXY_CIDRS.length === 0)
    ) {
      context.addIssue({
        code: "custom",
        path: ["AUTH_CLIENT_IP_HEADER"],
        message:
          "IP-based authentication limiting in staging/production requires AUTH_CLIENT_IP_HEADER and AUTH_TRUSTED_PROXY_CIDRS",
      });
    }

    if (value.APP_ENV !== "production") return;

    const requireLength = (
      field:
        | "BETTER_AUTH_SECRET"
        | "PARTICIPANT_CODE_PEPPER"
        | "RANDOMISATION_SECRET"
        | "EXPORT_ENCRYPTION_KEY"
        | "AI_BUDGET_HMAC_SECRET",
    ) => {
      if (value[field].length < 32 || value[field].startsWith("development")) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: `${field} must contain at least 32 non-default characters in production`,
        });
      }
    };

    requireLength("BETTER_AUTH_SECRET");
    requireLength("PARTICIPANT_CODE_PEPPER");
    requireLength("RANDOMISATION_SECRET");
    requireLength("EXPORT_ENCRYPTION_KEY");
    requireLength("AI_BUDGET_HMAC_SECRET");

    if (!value.NEXT_PUBLIC_APP_URL.startsWith("https://")) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_APP_URL"],
        message: "Production URL must use HTTPS",
      });
    }
    if (!value.BETTER_AUTH_URL.startsWith("https://")) {
      context.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_URL"],
        message: "Auth URL must use HTTPS",
      });
    }
  });

export type AppConfig = z.infer<typeof environmentSchema>;

let cachedConfig: AppConfig | undefined;

export function parseEnvironment(
  source: NodeJS.ProcessEnv | Record<string, string | undefined>,
): AppConfig {
  if (
    (source["NODE_ENV"] === "production" ||
      source["VERCEL_ENV"] === "production" ||
      source["VERCEL_ENV"] === "preview") &&
    !["public-demo", "staging", "production"].includes(source["APP_ENV"] ?? "")
  ) {
    throw new Error(
      "Invalid application configuration: APP_ENV must explicitly be public-demo, staging or production in a deployed/production runtime",
    );
  }
  const parsed = environmentSchema.safeParse(source);
  if (!parsed.success) {
    const fields = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid application configuration: ${fields}`);
  }
  return parsed.data;
}

export function getConfig(): AppConfig {
  cachedConfig ??= parseEnvironment(process.env);
  return cachedConfig;
}

export function resetConfigForTests(): void {
  if (process.env.NODE_ENV !== "test" && process.env["APP_ENV"] !== "test") {
    throw new Error("Configuration cache can only be reset in tests");
  }
  cachedConfig = undefined;
}
