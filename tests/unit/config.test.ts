import { describe, expect, it } from "vitest";
import { isAIAvailable } from "@/config/features";
import { parseEnvironment } from "@/config/env";
import { foundationServicePrincipals } from "@/db/principals";

const serviceUrls = Object.fromEntries(
  foundationServicePrincipals.map((principal) => [
    principal,
    `postgresql://${principal}:x@127.0.0.1:5432/psychelab`,
  ]),
);

const stagingDb = {
  DATABASE_PRINCIPAL_MODE: "separate_credentials",
  DATABASE_URL: "postgresql://web:x@127.0.0.1:5432/psychelab",
  DATABASE_MIGRATION_URL: "postgresql://migrator:x@127.0.0.1:5432/psychelab",
  DATABASE_SERVICE_URLS_JSON: JSON.stringify(serviceUrls),
  AUTH_CLIENT_IP_HEADER: "x-psychelab-client-ip",
  AUTH_TRUSTED_PROXY_CIDRS: "198.51.100.0/24",
} as const;

describe("environment configuration", () => {
  it.each([undefined, "development", "test"])(
    "rejects a production runtime with APP_ENV=%s",
    (APP_ENV) => {
      expect(() =>
        parseEnvironment({ NODE_ENV: "production", APP_ENV }),
      ).toThrow(/APP_ENV must explicitly/);
    },
  );

  it("also rejects a deployed preview whose NODE_ENV was omitted", () => {
    expect(() => parseEnvironment({ VERCEL_ENV: "preview" })).toThrow(
      /APP_ENV must explicitly/,
    );
  });

  it("supports explicit public-only deployments with AI disabled", () => {
    expect(
      parseEnvironment({ NODE_ENV: "production", APP_ENV: "public-demo" })
        .APP_ENV,
    ).toBe("public-demo");
    expect(() =>
      parseEnvironment({ APP_ENV: "public-demo", AI_ENABLED: "true" }),
    ).toThrow(/public-demo disables/);
  });

  it("requires a complete, protected shared DOI quota configuration", () => {
    expect(() =>
      parseEnvironment({
        APP_ENV: "test",
        DOI_RATE_LIMIT_REDIS_URL: "https://redis.example",
      }),
    ).toThrow(/both Redis/);
    expect(() =>
      parseEnvironment({
        APP_ENV: "test",
        DOI_RATE_LIMIT_REDIS_URL: "https://redis.example",
        DOI_RATE_LIMIT_REDIS_TOKEN: "secret",
      }),
    ).toThrow(/trusted edge/);
  });
  it("keeps AI and analytics disabled by default", () => {
    const config = parseEnvironment({ APP_ENV: "test" });
    expect(config.AI_ENABLED).toBe(false);
    expect(config.AI_GLOBAL_KILL_SWITCH).toBe(true);
    expect(config.PUBLIC_ANALYTICS_ENABLED).toBe(false);
    expect(isAIAvailable(config)).toBe(false);
  });

  it("fails closed for production defaults and non-HTTPS origins", () => {
    expect(() => parseEnvironment({ APP_ENV: "production" })).toThrow(
      /BETTER_AUTH_SECRET|HTTPS|separate_credentials|DATABASE_MIGRATION_URL/,
    );
  });

  it("validates enabled provider configuration outside production", () => {
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        ...stagingDb,
        AI_ENABLED: "true",
        AI_GLOBAL_KILL_SWITCH: "false",
        AI_DAILY_COST_CAP_USD: "0",
      }),
    ).toThrow(/positive hard daily cost cap/);
    expect(() =>
      parseEnvironment({ APP_ENV: "test", AZURE_AI_ENABLED: "true" }),
    ).toThrow(/Azure AI requires endpoint, key and deployment/);
    expect(() =>
      parseEnvironment({
        APP_ENV: "development",
        OPENAI_COMPATIBLE_ENABLED: "true",
      }),
    ).toThrow(/OpenAI-compatible provider requires base URL, key and model/);
  });

  it("gives a global kill switch deny precedence", () => {
    const config = parseEnvironment({
      APP_ENV: "test",
      AI_ENABLED: "true",
      AI_GLOBAL_KILL_SWITCH: "true",
      AI_DAILY_COST_CAP_USD: "20",
    });
    expect(
      isAIAvailable(config, { organisationEnabled: true, moduleEnabled: true }),
    ).toBe(false);
  });

  it("requires separate credentials and distinct migration URL in staging/production", () => {
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        DATABASE_PRINCIPAL_MODE: "local_set_role",
      }),
    ).toThrow(/separate_credentials/);
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        DATABASE_PRINCIPAL_MODE: "separate_credentials",
        DATABASE_URL: "postgresql://web:x@127.0.0.1:5432/psychelab",
      }),
    ).toThrow(/DATABASE_MIGRATION_URL/);
    const staging = parseEnvironment({
      APP_ENV: "staging",
      ...stagingDb,
    });
    expect(staging.DATABASE_PRINCIPAL_MODE).toBe("separate_credentials");
    expect(staging.DATABASE_MIGRATION_URL).not.toBe(staging.DATABASE_URL);
  });

  it("fails closed when production IP limiting lacks an explicit trusted edge", () => {
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        DATABASE_PRINCIPAL_MODE: "separate_credentials",
        DATABASE_URL: stagingDb.DATABASE_URL,
        DATABASE_MIGRATION_URL: stagingDb.DATABASE_MIGRATION_URL,
        DATABASE_SERVICE_URLS_JSON: stagingDb.DATABASE_SERVICE_URLS_JSON,
      }),
    ).toThrow(/AUTH_CLIENT_IP_HEADER/);
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        ...stagingDb,
        AUTH_TRUSTED_PROXY_CIDRS: "not-a-cidr",
      }),
    ).toThrow(/AUTH_TRUSTED_PROXY_CIDRS/);

    const configuration = parseEnvironment({
      APP_ENV: "staging",
      ...stagingDb,
    });
    expect(configuration.AUTH_CLIENT_IP_HEADER).toBe("x-psychelab-client-ip");
    expect(configuration.AUTH_TRUSTED_PROXY_CIDRS).toEqual(["198.51.100.0/24"]);
  });

  it("rejects service URLs whose authenticated identity differs from the RLS principal", () => {
    const wrongIdentityUrls = {
      ...serviceUrls,
      audit_writer_service:
        "postgresql://audit_writer_service_login:x@127.0.0.1:5432/psychelab",
    };
    expect(() =>
      parseEnvironment({
        APP_ENV: "staging",
        ...stagingDb,
        DATABASE_SERVICE_URLS_JSON: JSON.stringify(wrongIdentityUrls),
      }),
    ).toThrow(/authenticate as audit_writer_service/);
  });

  it("defaults local/CI to local_set_role principal mode", () => {
    const config = parseEnvironment({ APP_ENV: "test" });
    expect(config.DATABASE_PRINCIPAL_MODE).toBe("local_set_role");
  });
});
