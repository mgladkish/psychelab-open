import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

const ARGON2_VERSION = 19;
const ARGON2_MEMORY_KIB = 65_536;
const ARGON2_PASSES = 3;
const ARGON2_PARALLELISM = 2;
const ARGON2_SALT_LENGTH = 16;
const ARGON2_TAG_LENGTH = 32;

const MAX_VERIFY_MEMORY_KIB = 262_144;
const MAX_VERIFY_PASSES = 10;
const MAX_VERIFY_PARALLELISM = 16;
const MAX_VERIFY_TAG_LENGTH = 128;

interface ParsedArgon2Hash {
  readonly hash: Buffer;
  readonly memory: number;
  readonly parallelism: number;
  readonly passes: number;
  readonly salt: Buffer;
}

function encodePhcBase64(value: Buffer): string {
  return value.toString("base64").replace(/=+$/u, "");
}

function decodePhcBase64(value: string): Buffer | null {
  if (!/^[A-Za-z0-9+/]+$/u.test(value)) {
    return null;
  }
  const decoded = Buffer.from(value, "base64");
  return encodePhcBase64(decoded) === value ? decoded : null;
}

function parsePositiveInteger(value: string): number | null {
  if (!/^[1-9][0-9]*$/u.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseArgon2Hash(encoded: string): ParsedArgon2Hash | null {
  const match =
    /^\$argon2id\$v=([0-9]+)\$m=([0-9]+),t=([0-9]+),p=([0-9]+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/u.exec(
      encoded,
    );
  if (match === null) {
    return null;
  }

  const version = parsePositiveInteger(match[1] ?? "");
  const memory = parsePositiveInteger(match[2] ?? "");
  const passes = parsePositiveInteger(match[3] ?? "");
  const parallelism = parsePositiveInteger(match[4] ?? "");
  const salt = decodePhcBase64(match[5] ?? "");
  const hash = decodePhcBase64(match[6] ?? "");

  if (
    version !== ARGON2_VERSION ||
    memory === null ||
    memory < 8 * (parallelism ?? Number.POSITIVE_INFINITY) ||
    memory > MAX_VERIFY_MEMORY_KIB ||
    passes === null ||
    passes > MAX_VERIFY_PASSES ||
    parallelism === null ||
    parallelism > MAX_VERIFY_PARALLELISM ||
    salt === null ||
    salt.length < 16 ||
    hash === null ||
    hash.length < 16 ||
    hash.length > MAX_VERIFY_TAG_LENGTH
  ) {
    return null;
  }

  return { hash, memory, parallelism, passes, salt };
}

function deriveArgon2id(
  password: string,
  salt: Buffer,
  parameters: Readonly<{
    memory: number;
    parallelism: number;
    passes: number;
    tagLength: number;
  }>,
): Promise<Buffer> {
  const message = Buffer.from(password, "utf8");
  return new Promise((resolve, reject) => {
    argon2(
      "argon2id",
      {
        memory: parameters.memory,
        message,
        nonce: salt,
        parallelism: parameters.parallelism,
        passes: parameters.passes,
        tagLength: parameters.tagLength,
      },
      (error, derivedKey) => {
        message.fill(0);
        if (error !== null) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

/** Node 24's built-in Argon2id, serialized in the interoperable PHC string format. */
export async function hashStaffPassword(password: string): Promise<string> {
  if (password.length === 0) {
    throw new TypeError("Password must not be empty");
  }

  const salt = randomBytes(ARGON2_SALT_LENGTH);
  const hash = await deriveArgon2id(password, salt, {
    memory: ARGON2_MEMORY_KIB,
    parallelism: ARGON2_PARALLELISM,
    passes: ARGON2_PASSES,
    tagLength: ARGON2_TAG_LENGTH,
  });

  try {
    return `$argon2id$v=${ARGON2_VERSION}$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${encodePhcBase64(salt)}$${encodePhcBase64(hash)}`;
  } finally {
    hash.fill(0);
  }
}

export async function verifyStaffPassword(
  input: Readonly<{ hash: string; password: string }>,
): Promise<boolean> {
  const parsed = parseArgon2Hash(input.hash);
  if (parsed === null) {
    return false;
  }

  try {
    const derived = await deriveArgon2id(input.password, parsed.salt, {
      memory: parsed.memory,
      parallelism: parsed.parallelism,
      passes: parsed.passes,
      tagLength: parsed.hash.length,
    });
    try {
      return timingSafeEqual(derived, parsed.hash);
    } finally {
      derived.fill(0);
    }
  } catch {
    return false;
  }
}
