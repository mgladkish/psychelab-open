import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import type {
  AIProviderKind,
  AIRequest,
  AIUsage,
  SandboxedPrompt,
} from "@/domain/ai";
import {
  AIError,
  assertPersonalOrRestrictedEgressDenied,
  assertResearchPermission,
} from "@/domain/ai";

export type AIAdapterRequest = Readonly<{
  request: AIRequest;
  prompt: SandboxedPrompt;
}>;

export type AIAdapterResponse = Readonly<{
  value: string;
  model: string;
  deployment: string | null;
  usage: AIUsage;
}>;

export interface AIProviderAdapter {
  readonly providerId: string;
  readonly kind: AIProviderKind;
  readonly contractVersion: string;
  generate(input: AIAdapterRequest): Promise<AIAdapterResponse>;
}

export class AIAdapterError extends Error {
  constructor(
    readonly code:
      "PROVIDER_UNAVAILABLE" | "PROVIDER_TIMEOUT" | "PROVIDER_RESPONSE_INVALID",
    readonly retryable: boolean,
  ) {
    super(code);
    this.name = "AIAdapterError";
  }
}

export const OPENAI_COMPATIBLE_ADAPTER_CONTRACT =
  "openai-compatible/v1" as const;
export const AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT =
  "azure-openai-deployment/v1" as const;

/** Default ceiling for decompressed provider response bodies before JSON parse. */
export const AI_PROVIDER_MAX_RESPONSE_BYTES = 262_144;

const BLOCKED_IPV4 = [
  /^0\./u,
  /^127\./u,
  /^10\./u,
  /^169\.254\./u,
  /^172\.(1[6-9]|2\d|3[0-1])\./u,
  /^192\.168\./u,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./u,
] as const;

function isBlockedIpv4(address: string): boolean {
  return BLOCKED_IPV4.some((pattern) => pattern.test(address));
}

function isBlockedIpv6(address: string): boolean {
  const normalized = address.toLowerCase();
  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80:") ||
    normalized.startsWith("::ffff:")
  );
}

export function assertAdapterEgressAllowed(request: AIRequest): void {
  assertPersonalOrRestrictedEgressDenied(request);
  try {
    assertResearchPermission(request);
  } catch (error) {
    if (error instanceof AIError && error.code === "RESEARCH_EGRESS_DENIED") {
      throw error;
    }
    throw new AIError("RESEARCH_EGRESS_DENIED");
  }
}

export function parseProviderHostAllowlist(
  value: string | undefined,
): readonly string[] {
  if (value === undefined || value.trim() === "") return [];
  return Object.freeze(
    value
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0),
  );
}

export type ValidatedProviderEndpointOptions = Readonly<{
  hostAllowlist?: readonly string[];
  allowedPorts?: readonly number[];
}>;

export function validatedProviderBaseUrl(
  value: string,
  options: ValidatedProviderEndpointOptions = {},
): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("AI provider endpoint must be an absolute HTTPS URL");
  }
  if (url.protocol !== "https:") {
    throw new TypeError("AI provider endpoint must use HTTPS");
  }
  if (
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new TypeError(
      "AI provider endpoint must not contain credentials, query, or fragment",
    );
  }
  const allowedPorts = options.allowedPorts ?? [443];
  const port = url.port === "" ? 443 : Number(url.port);
  if (!allowedPorts.includes(port)) {
    throw new TypeError("AI provider endpoint port is not allow-listed");
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || isIP(host) !== 0) {
    throw new TypeError("AI provider endpoint host must be a public hostname");
  }
  const allowlist = options.hostAllowlist ?? [];
  if (allowlist.length > 0 && !allowlist.includes(host)) {
    throw new TypeError("AI provider endpoint host is not allow-listed");
  }
  return url;
}

export async function assertProviderEndpointResolvedPublic(
  url: URL,
): Promise<void> {
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (addresses.length === 0) {
    throw new AIAdapterError("PROVIDER_UNAVAILABLE", true);
  }
  for (const entry of addresses) {
    if (entry.family === 4 && isBlockedIpv4(entry.address)) {
      throw new TypeError("AI provider endpoint resolves to a blocked address");
    }
    if (entry.family === 6 && isBlockedIpv6(entry.address)) {
      throw new TypeError("AI provider endpoint resolves to a blocked address");
    }
  }
}

export async function fetchWithTimeout(
  fetchImplementation: typeof fetch,
  url: URL,
  init: RequestInit,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal !== undefined) {
    if (signal.aborted) {
      throw new AIAdapterError("PROVIDER_TIMEOUT", true);
    }
    signal.addEventListener("abort", onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImplementation(url, {
      ...init,
      redirect: "error",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof TypeError && /redirect/iu.test(error.message)) {
      throw new AIAdapterError("PROVIDER_UNAVAILABLE", false);
    }
    if (controller.signal.aborted) {
      throw new AIAdapterError("PROVIDER_TIMEOUT", true);
    }
    throw new AIAdapterError("PROVIDER_UNAVAILABLE", true);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function readProviderJsonBody(
  response: Response,
  maxBytes = AI_PROVIDER_MAX_RESPONSE_BYTES,
): Promise<unknown> {
  const declared = response.headers.get("content-length");
  if (declared !== null) {
    const length = Number(declared);
    if (Number.isFinite(length) && length > maxBytes) {
      throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
    }
  }
  const reader = response.body?.getReader();
  if (reader === undefined) {
    throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof AIAdapterError) throw error;
    throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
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
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return JSON.parse(text) as unknown;
  } catch {
    throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
  }
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
