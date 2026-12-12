import { normalizeDoi } from "@/domain/open-access-finder";
import type {
  OpenAccessFinderProvider,
  OpenAccessProvider,
  ProviderLocation,
  ProviderOutcome,
  ProviderUnavailableReason,
  ProviderWork,
} from "@/domain/open-access-finder";

export const OPENALEX_HOST = "api.openalex.org" as const;
export const CROSSREF_HOST = "api.crossref.org" as const;
export const OPEN_ACCESS_PROVIDER_TIMEOUT_MS = 2_500;
export const OPEN_ACCESS_PROVIDER_MAX_RESPONSE_BYTES = 196_608;

type ProviderOptions = Readonly<{
  fetchImplementation?: typeof fetch;
  timeoutMs?: number;
}>;

type JsonRequestOutcome =
  | Readonly<{ kind: "ok"; value: unknown }>
  | Readonly<{ kind: "not-found" }>
  | Readonly<{
      kind: "unavailable";
      reason: ProviderUnavailableReason;
    }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maximumLength
    ? trimmed
    : undefined;
}

function safeHttpUrl(value: unknown): string | undefined {
  const candidate = readString(value, 2_048);
  if (candidate === undefined) return undefined;
  try {
    const url = new URL(candidate);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.hostname === "" ||
      url.username !== "" ||
      url.password !== ""
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function hostName(value: string): string {
  try {
    return new URL(value).hostname;
  } catch {
    return "Unknown host";
  }
}

function versionFromProvider(value: unknown): ProviderLocation["version"] {
  const normalized = readString(value, 120)?.toLowerCase() ?? "";
  if (normalized.includes("submitted")) return "submitted";
  if (normalized.includes("accepted")) return "accepted";
  if (normalized.includes("published")) return "published";
  return "unknown";
}

function licenceFromProvider(value: unknown): string | undefined {
  const licence = readString(value, 200);
  return licence;
}

function parseLocation(
  value: unknown,
  defaultOpenAccess: boolean,
): ProviderLocation | null | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isRecord(value)) return null;
  const landingPageUrl = safeHttpUrl(value["landing_page_url"] ?? value["url"]);
  if (landingPageUrl === undefined) return null;

  const source = isRecord(value["source"]) ? value["source"] : undefined;
  const sourceName =
    readString(source?.["display_name"], 200) ??
    readString(source?.["host_organization_name"], 200) ??
    readString(source?.["host_organization"], 200) ??
    hostName(landingPageUrl);
  const directPdfUrl = safeHttpUrl(value["url_for_pdf"] ?? value["pdf_url"]);
  const licence = licenceFromProvider(value["license"]);

  return {
    version: versionFromProvider(value["version"]),
    host: sourceName,
    landingPageUrl,
    ...(directPdfUrl === undefined ? {} : { directPdfUrl }),
    ...(licence === undefined ? {} : { licence }),
    isOpenAccess:
      defaultOpenAccess ||
      value["is_oa"] === true ||
      value["is_open_access"] === true,
  };
}

function yearFromProvider(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value >= 1_000 && value <= 3_000 ? value : undefined;
  }
  return undefined;
}

function parseOpenAlexResponse(
  value: unknown,
  doi: string,
): ProviderWork | null {
  if (!isRecord(value)) return null;
  const returnedDoi = readString(value["doi"], 512);
  const normalizedReturnedDoi =
    returnedDoi === undefined ? null : normalizeDoi(returnedDoi);
  if (
    normalizedReturnedDoi === null ||
    !normalizedReturnedDoi.ok ||
    normalizedReturnedDoi.doi !== doi
  ) {
    return null;
  }

  const openAccess = isRecord(value["open_access"])
    ? value["open_access"]
    : undefined;
  const oaStatus = readString(openAccess?.["oa_status"], 80);
  const bestOaLocation = parseLocation(value["best_oa_location"], true);
  const primaryLocation = parseLocation(value["primary_location"], false);
  if (bestOaLocation === null || primaryLocation === null) return null;
  const publisherUrl = primaryLocation?.landingPageUrl;
  const title = readString(value["title"], 500);
  const publicationYear = yearFromProvider(value["publication_year"]);

  return {
    doi,
    ...(title === undefined ? {} : { title }),
    ...(publicationYear === undefined ? {} : { publicationYear }),
    ...(oaStatus === undefined ? {} : { oaStatus }),
    ...(bestOaLocation === undefined ? {} : { bestOaLocation }),
    ...(primaryLocation === undefined ? {} : { primaryLocation }),
    ...(publisherUrl === undefined ? {} : { publisherUrl }),
    ...(value["is_retracted"] === true ? { retracted: true as const } : {}),
  };
}

function firstYear(value: unknown): number | undefined {
  if (!isRecord(value)) return undefined;
  const dateParts = value["date-parts"];
  if (!Array.isArray(dateParts)) return undefined;
  const first = dateParts[0];
  return Array.isArray(first) ? yearFromProvider(first[0]) : undefined;
}

function parseCrossrefResponse(
  value: unknown,
  doi: string,
): ProviderWork | null {
  if (!isRecord(value) || !isRecord(value["message"])) return null;
  const message = value["message"];
  const returnedDoi = readString(message["DOI"], 512);
  const normalizedReturnedDoi =
    returnedDoi === undefined ? null : normalizeDoi(returnedDoi);
  if (
    normalizedReturnedDoi === null ||
    !normalizedReturnedDoi.ok ||
    normalizedReturnedDoi.doi !== doi
  ) {
    return null;
  }

  const titleValue = message["title"];
  const title = Array.isArray(titleValue)
    ? readString(titleValue[0], 500)
    : undefined;
  const publicationYear =
    firstYear(message["published"]) ?? firstYear(message["issued"]);
  const publisherUrl = safeHttpUrl(message["URL"]);

  return {
    doi,
    ...(title === undefined ? {} : { title }),
    ...(publicationYear === undefined ? {} : { publicationYear }),
    ...(publisherUrl === undefined ? {} : { publisherUrl }),
  };
}

async function readBoundedJson(
  response: Response,
): Promise<unknown | undefined> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null) {
    const length = Number(declaredLength);
    if (
      Number.isFinite(length) &&
      length > OPEN_ACCESS_PROVIDER_MAX_RESPONSE_BYTES
    ) {
      await response.body?.cancel().catch(() => undefined);
      return undefined;
    }
  }
  const reader = response.body?.getReader();
  if (reader === undefined) return undefined;
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > OPEN_ACCESS_PROVIDER_MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        return undefined;
      }
      chunks.push(value);
    }
  } catch {
    return undefined;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ) as unknown;
  } catch {
    return undefined;
  }
}

async function requestJson(
  fetchImplementation: typeof fetch,
  url: URL,
  timeoutMs: number,
  headers: Readonly<Record<string, string>>,
): Promise<JsonRequestOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImplementation(url, {
      method: "GET",
      headers,
      redirect: "error",
      signal: controller.signal,
    });
    if (response.status === 404) return { kind: "not-found" };
    if (response.status === 429)
      return { kind: "unavailable", reason: "rate-limited" };
    if (response.status === 401 || response.status === 403)
      return { kind: "unavailable", reason: "authentication" };
    if (!response.ok) return { kind: "unavailable", reason: "response" };
    const value = await readBoundedJson(response);
    return value === undefined
      ? { kind: "unavailable", reason: "response" }
      : { kind: "ok", value };
  } catch (error) {
    return controller.signal.aborted
      ? { kind: "unavailable", reason: "timeout" }
      : error instanceof TypeError
        ? { kind: "unavailable", reason: "network" }
        : { kind: "unavailable", reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}

function unavailable(reason: ProviderUnavailableReason): ProviderOutcome {
  return { kind: "unavailable", reason };
}

export class OpenAlexProvider implements OpenAccessProvider {
  readonly id: OpenAccessFinderProvider = "openalex";
  private readonly fetchImplementation: typeof fetch;
  private readonly timeoutMs: number;
  private readonly apiKey: string | undefined;

  constructor(apiKey: string | undefined, options: ProviderOptions = {}) {
    this.apiKey = apiKey?.trim() || undefined;
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.timeoutMs = options.timeoutMs ?? OPEN_ACCESS_PROVIDER_TIMEOUT_MS;
  }

  async lookup(doi: string): Promise<ProviderOutcome> {
    if (this.apiKey === undefined) return unavailable("not-configured");
    const url = new URL(
      `https://${OPENALEX_HOST}/works/${encodeURIComponent(`https://doi.org/${doi}`)}`,
    );
    url.searchParams.set(
      "select",
      "doi,title,publication_year,open_access,best_oa_location,primary_location,is_retracted",
    );
    // OpenAlex requires the key for the configured API tier. It never leaves
    // this server response; the browser only receives normalized metadata.
    url.searchParams.set("api_key", this.apiKey);
    const response = await requestJson(
      this.fetchImplementation,
      url,
      this.timeoutMs,
      {
        accept: "application/json",
      },
    );
    if (response.kind !== "ok") {
      return response.kind === "not-found"
        ? response
        : unavailable(response.reason);
    }
    const work = parseOpenAlexResponse(response.value, doi);
    return work === null ? unavailable("response") : { kind: "found", work };
  }
}

export class CrossrefProvider implements OpenAccessProvider {
  readonly id: OpenAccessFinderProvider = "crossref";
  private readonly fetchImplementation: typeof fetch;
  private readonly timeoutMs: number;
  private readonly mailto: string | undefined;

  constructor(mailto: string | undefined, options: ProviderOptions = {}) {
    this.mailto = mailto?.trim() || undefined;
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.timeoutMs = options.timeoutMs ?? OPEN_ACCESS_PROVIDER_TIMEOUT_MS;
  }

  async lookup(doi: string): Promise<ProviderOutcome> {
    const url = new URL(
      `https://${CROSSREF_HOST}/works/${encodeURIComponent(doi)}`,
    );
    // Crossref's singleton /works/{doi} endpoint rejects `select` with HTTP 400.
    // Read its bounded response and expose only the explicitly parsed metadata.
    if (this.mailto !== undefined) url.searchParams.set("mailto", this.mailto);
    const response = await requestJson(
      this.fetchImplementation,
      url,
      this.timeoutMs,
      {
        accept: "application/json",
      },
    );
    if (response.kind !== "ok") {
      return response.kind === "not-found"
        ? response
        : unavailable(response.reason);
    }
    const work = parseCrossrefResponse(response.value, doi);
    return work === null ? unavailable("response") : { kind: "found", work };
  }
}
