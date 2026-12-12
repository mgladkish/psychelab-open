import { constantTimeEqual, hmacSha256, randomToken } from "./crypto";

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export type MutationVerification =
  Readonly<{ ok: true }> | Readonly<{ ok: false; status: 403; reason: string }>;

export function verifyMutationRequest(
  request: Request,
  allowedOrigins: readonly string[],
): MutationVerification {
  if (!unsafeMethods.has(request.method.toUpperCase())) return { ok: true };

  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins.includes(origin)) {
    return { ok: false, status: 403, reason: "origin_not_allowed" };
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  if (
    fetchSite &&
    fetchSite !== "same-origin" &&
    fetchSite !== "same-site" &&
    fetchSite !== "none"
  ) {
    return { ok: false, status: 403, reason: "cross_site_request" };
  }
  return { ok: true };
}

export function issueCsrfToken(sessionBinding: string, secret: string): string {
  const nonce = randomToken(24);
  return `${nonce}.${hmacSha256(`${sessionBinding}.${nonce}`, secret)}`;
}

export function verifyCsrfToken(
  token: string,
  sessionBinding: string,
  secret: string,
): boolean {
  const separator = token.indexOf(".");
  if (separator < 1) return false;
  const nonce = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = hmacSha256(`${sessionBinding}.${nonce}`, secret);
  return constantTimeEqual(signature, expected);
}

export async function readJsonBody<T>(
  request: Pick<Request, "headers" | "body">,
  maximumBytes: number,
): Promise<T> {
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 1)
    throw new Error("Invalid body limit");
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maximumBytes) {
    await request.body?.cancel().catch(() => undefined);
    throw new HttpBodyError(413, "request_too_large");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new HttpBodyError(400, "invalid_json");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximumBytes) {
        await reader.cancel().catch(() => undefined);
        throw new HttpBodyError(413, "request_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ) as T;
  } catch {
    throw new HttpBodyError(400, "invalid_json");
  }
}

export class HttpBodyError extends Error {
  constructor(
    readonly status: 400 | 413,
    readonly code: "invalid_json" | "request_too_large",
  ) {
    super(code);
    this.name = "HttpBodyError";
  }
}
