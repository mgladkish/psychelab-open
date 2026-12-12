import type { ParticipantSubjectReference } from "./types";

/** A generated participant code carries at least 256 random bits. */
export const participantCodeRandomBytes = 32;
export const minimumParticipantCodeCharacters = 43;
export const maximumParticipantCodeCharacters = 128;

const participantCodePattern = /^[A-Za-z0-9_-]+$/u;

/**
 * Validates the transport shape and minimum capacity of a participant code.
 * Randomness must be supplied by a CSPRNG at issuance; it cannot be inferred
 * from a received string.
 */
export function isStructurallyValidParticipantCode(value: string): boolean {
  return (
    value.length >= minimumParticipantCodeCharacters &&
    value.length <= maximumParticipantCodeCharacters &&
    participantCodePattern.test(value)
  );
}

export type ParticipantCodeVerifierSecurityProfile = Readonly<{
  minimumGeneratedBits: 256;
  plaintextCodeStorage: "forbidden";
  comparison: "constant_time_digest";
}>;

export interface ParticipantCodeVerifier {
  readonly securityProfile: ParticipantCodeVerifierSecurityProfile;
  verify(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      participantCode: string;
    }>,
  ): Promise<ParticipantSubjectReference | null>;
  /** Irreversibly removes the verifier-to-subject mapping after deletion. */
  revoke(subjectId: string): Promise<void>;
}
