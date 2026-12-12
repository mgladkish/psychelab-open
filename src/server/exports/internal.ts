import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { canonicalExportJson } from "@/domain/exports";

export function freezeExportValue<T>(value: T): Readonly<T> {
  if (
    value !== null &&
    typeof value === "object" &&
    !ArrayBuffer.isView(value) &&
    !Object.isFrozen(value)
  ) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) {
      freezeExportValue(child);
    }
  }
  return value as Readonly<T>;
}

export function exportFingerprint(value: unknown): string {
  return createHash("sha256")
    .update(canonicalExportJson(value), "utf8")
    .digest("hex");
}

export function deriveGrantToken(
  signingKey: Uint8Array,
  grant: Readonly<{
    id: string;
    organisationId: string;
    artifactId: string;
    actorUserId: string;
    actorSessionId: string;
    issuedAt: string;
    expiresAt: string;
  }>,
): string {
  const payload = Buffer.from(
    canonicalExportJson({
      grantId: grant.id,
      organisationId: grant.organisationId,
      artifactId: grant.artifactId,
      actorUserId: grant.actorUserId,
      actorSessionId: grant.actorSessionId,
      issuedAt: grant.issuedAt,
      expiresAt: grant.expiresAt,
    }),
    "utf8",
  ).toString("base64url");
  const signature = createHmac("sha256", signingKey)
    .update(`psychelab-export-grant-v1\u0000${payload}`, "utf8")
    .digest("base64url");
  return `peg1.${payload}.${signature}`;
}

export function hashGrantToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function tokenHashesEqual(left: string, right: string): boolean {
  if (!/^[a-f0-9]{64}$/u.test(left) || !/^[a-f0-9]{64}$/u.test(right))
    return false;
  return timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
}
