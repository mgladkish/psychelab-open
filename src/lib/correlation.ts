import { randomUUID } from "node:crypto";

const validCorrelationId = /^[a-zA-Z0-9_-]{12,128}$/;

export function correlationIdFromHeaders(headers: Headers): string {
  const candidate = headers.get("x-correlation-id");
  return candidate && validCorrelationId.test(candidate)
    ? candidate
    : randomUUID();
}
