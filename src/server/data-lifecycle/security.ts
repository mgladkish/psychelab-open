import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import {
  isStructurallyValidParticipantCode,
  participantCodeRandomBytes,
  type BackupTombstoneTokenIssuer,
  type ParticipantCodeVerifier,
  type ParticipantSubjectReference,
} from "@/domain/data-lifecycle";
import { deepFreeze } from "@/domain/research/canonical";

const minimumSecretBytes = 32;
const fixedInvalidCode = "_".repeat(43);

function assertSecret(secret: string | Uint8Array, label: string): Buffer {
  const bytes = Buffer.from(secret);
  if (bytes.byteLength < minimumSecretBytes) {
    throw new TypeError(`${label} must contain at least 256 bits`);
  }
  return bytes;
}

function codeDigest(
  secret: Buffer,
  organisationId: string,
  studyId: string,
  code: string,
): Buffer {
  return createHmac("sha256", secret)
    .update("psychelab/participant-code-verifier/v1\n", "utf8")
    .update(organisationId, "utf8")
    .update("\n", "utf8")
    .update(studyId, "utf8")
    .update("\n", "utf8")
    .update(code, "utf8")
    .digest();
}

export function generateHighEntropyParticipantCode(): string {
  return randomBytes(participantCodeRandomBytes).toString("base64url");
}

type VerifierRegistration = Readonly<{
  digest: Buffer;
  subject: ParticipantSubjectReference;
}>;

/**
 * Reference verifier for tests and single-process development. It stores only
 * HMAC digests and scans every registration with constant-time digest compares.
 * Production deployments should provide an equivalent secret-manager-backed
 * adapter with rate limiting at the public route.
 */
export class InMemoryHmacParticipantCodeVerifier implements ParticipantCodeVerifier {
  public readonly securityProfile = Object.freeze({
    minimumGeneratedBits: 256 as const,
    plaintextCodeStorage: "forbidden" as const,
    comparison: "constant_time_digest" as const,
  });

  private readonly secret: Buffer;
  private readonly registrations: VerifierRegistration[] = [];

  public constructor(secret: string | Uint8Array) {
    this.secret = assertSecret(secret, "Participant-code verifier secret");
  }

  public register(
    participantCode: string,
    subject: ParticipantSubjectReference,
  ): void {
    if (!isStructurallyValidParticipantCode(participantCode)) {
      throw new TypeError(
        "Participant codes must be CSPRNG-generated 256-bit base64url values",
      );
    }
    const digest = codeDigest(
      this.secret,
      subject.organisationId,
      subject.studyId,
      participantCode,
    );
    if (
      this.registrations.some(({ digest: existing }) =>
        timingSafeEqual(existing, digest),
      )
    ) {
      throw new TypeError("Participant code registration already exists");
    }
    this.registrations.push({
      digest,
      subject: deepFreeze({ ...subject }),
    });
  }

  public async verify(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      participantCode: string;
    }>,
  ): Promise<ParticipantSubjectReference | null> {
    const validShape = isStructurallyValidParticipantCode(
      input.participantCode,
    );
    const boundedCode = validShape ? input.participantCode : fixedInvalidCode;
    const candidate = codeDigest(
      this.secret,
      input.organisationId,
      input.studyId,
      boundedCode,
    );
    let match: ParticipantSubjectReference | null = null;
    for (const registration of this.registrations) {
      if (timingSafeEqual(candidate, registration.digest)) {
        match = registration.subject;
      }
    }
    if (!validShape || match === null) return null;
    if (
      match.organisationId !== input.organisationId ||
      match.studyId !== input.studyId
    ) {
      return null;
    }
    return match;
  }

  public storedDigestCount(): number {
    return this.registrations.length;
  }

  public async revoke(subjectId: string): Promise<void> {
    for (let index = this.registrations.length - 1; index >= 0; index -= 1) {
      if (this.registrations[index]?.subject.subjectId === subjectId) {
        this.registrations.splice(index, 1);
      }
    }
  }
}

export class HmacBackupTombstoneTokenIssuer implements BackupTombstoneTokenIssuer {
  private readonly secret: Buffer;

  public constructor(secret: string | Uint8Array) {
    this.secret = assertSecret(secret, "Backup-tombstone secret");
  }

  public issueSubjectScopeDigest(subjectId: string): string {
    return createHmac("sha256", this.secret)
      .update("psychelab/backup-deletion-tombstone/v1\n", "utf8")
      .update(subjectId, "utf8")
      .digest("hex");
  }
}
