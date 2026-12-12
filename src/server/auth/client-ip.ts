import { isIP } from "node:net";

export interface ClientIpConfiguration {
  readonly header: string;
  readonly trustedProxyCidrs: readonly string[];
}

const headerName = /^[!#$%&'*+.^_`|~0-9a-z-]+$/u;

export function parseTrustedProxyCidrs(value: string): readonly string[] {
  const cidrs = value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (cidrs.length === 0 || !cidrs.every(isValidCidr)) {
    throw new TypeError(
      "AUTH_TRUSTED_PROXY_CIDRS must contain one or more valid IP/CIDR entries",
    );
  }

  return Object.freeze([...new Set(cidrs)]);
}

export function validateClientIpHeader(value: string): string {
  const header = value.trim().toLowerCase();
  if (!headerName.test(header)) {
    throw new TypeError(
      "AUTH_CLIENT_IP_HEADER must be a valid HTTP header name",
    );
  }
  if (header === "x-forwarded-for" || header === "forwarded") {
    throw new TypeError(
      "AUTH_CLIENT_IP_HEADER must be a dedicated edge-owned header, not a forwarding chain",
    );
  }
  return header;
}

/**
 * The edge owns this single-value header after stripping client-supplied copies.
 * A comma-delimited forwarding chain is deliberately never accepted here.
 */
export function resolveTrustedClientIp(
  headers: Headers,
  configuration: ClientIpConfiguration,
): string | null {
  const value = headers.get(configuration.header);
  if (value === null || value.includes(",")) return null;

  const candidate = value.trim();
  return isIP(candidate) === 0 ? null : candidate;
}

/**
 * Removes malformed client-IP values before Better Auth makes a rate-limit key.
 * The reverse proxy contract, validated at startup, is responsible for ensuring
 * only a trusted edge can supply the configured header to the application.
 */
export function sanitiseClientIpRequest(
  request: Request,
  configuration: ClientIpConfiguration,
): Request {
  const headers = new Headers(request.headers);
  headers.delete(configuration.header);

  const ip = resolveTrustedClientIp(request.headers, configuration);
  if (ip !== null) {
    headers.set(configuration.header, ip);
  }

  return new Request(request, { headers });
}

function isValidCidr(entry: string): boolean {
  const separator = entry.lastIndexOf("/");
  if (separator <= 0 || separator === entry.length - 1) return false;

  const address = entry.slice(0, separator);
  const prefix = Number(entry.slice(separator + 1));
  const version = isIP(address);
  return (
    (version === 4 || version === 6) &&
    Number.isInteger(prefix) &&
    prefix >= 0 &&
    prefix <= (version === 4 ? 32 : 128)
  );
}
