import { z } from "zod";

export const moduleSlugs = [
  "colour-preference-demo",
  "reaction-time-demo",
  "visual-choice-demo",
] as const;
export type ModuleSlug = (typeof moduleSlugs)[number];

const localizedContentSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  purpose: z.string().trim().min(20).max(800),
  evidenceBasis: z.string().trim().min(20).max(800),
  limitations: z.string().trim().min(20).max(800),
  dataUse: z.string().trim().min(20).max(800),
  technicalDemoLabel: z.string().trim().min(10).max(240),
  nonDiagnosticLabel: z.string().trim().min(10).max(240),
});

export const moduleManifestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  slug: z.enum(moduleSlugs),
  version: z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+$/u),
  codeBundleId: z.string().regex(/^[a-z0-9][a-z0-9._-]{2,127}$/u),
  mode: z.literal("education"),
  classification: z.strictObject({
    synthetic: z.literal(true),
    technicalDemo: z.literal(true),
    diagnostic: z.literal(false),
  }),
  content: z.strictObject({
    en: localizedContentSchema,
    el: localizedContentSchema,
  }),
  authors: z
    .array(
      z.strictObject({
        displayName: z.strictObject({
          en: z.string().trim().min(1).max(120),
          el: z.string().trim().min(1).max(120),
        }),
        role: z.enum(["author", "technical_author"]),
      }),
    )
    .min(1),
  evidence: z.strictObject({
    status: z.literal("validated_as_technical_fixture"),
    basis: z.literal("platform_technical_specification"),
    references: z.array(z.literal("ARCHITECTURE.md#module-sdk")).min(1),
  }),
  aiPolicy: z.strictObject({
    allowed: z.literal(false),
    purpose: z.literal("none"),
  }),
  sharingPolicy: z.discriminatedUnion("allowed", [
    z.strictObject({
      allowed: z.literal(false),
      transport: z.literal("none"),
      payload: z.literal("none"),
      revocable: z.literal(false),
      serverGrantMaxAgeSeconds: z.null(),
    }),
    z.strictObject({
      allowed: z.literal(true),
      transport: z.literal("native_share_or_clipboard"),
      payload: z.literal("minimal_non_diagnostic_text"),
      revocable: z.literal(false),
      serverGrantMaxAgeSeconds: z.number().int().min(60).max(86_400),
    }),
  ]),
  dataPolicy: z.strictObject({
    defaultStorage: z.literal("browser_local"),
    serverPersistence: z.literal("explicit_opt_in"),
    essentialServerPersistence: z.literal(false),
    maxServerRetentionHours: z.number().int().min(1).max(72),
    piiAllowed: z.literal(false),
    freeTextAllowed: z.literal(false),
  }),
  activity: z.strictObject({
    key: z.string().regex(/^[a-z][a-z0-9-]{2,63}$/u),
    rendererKey: z.enum(["colour-choice", "reaction-time", "visual-choice"]),
    responseKind: z.enum(["colour_choice", "reaction_timing", "visual_choice"]),
  }),
  publication: z.strictObject({
    status: z.literal("published"),
    validationAuthority: z.literal(
      "automated_build_validation_not_scientific_review",
    ),
    validatedAt: z.iso.datetime({ offset: true }),
    publishedAt: z.iso.datetime({ offset: true }),
  }),
});

export type ModuleManifest = z.infer<typeof moduleManifestSchema>;

function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string")
    return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      throw new TypeError("Canonical JSON requires finite numbers");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`)
      .join(",")}}`;
  }
  throw new TypeError("Canonical JSON does not support this value");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** Stable SHA-256 of the validated, key-sorted manifest JSON. */
export async function canonicalManifestHash(input: unknown): Promise<string> {
  return sha256Hex(canonicalJson(moduleManifestSchema.parse(input)));
}

/** Stable SHA-256 of the bilingual content embedded in a validated manifest. */
export async function canonicalModuleContentHash(
  input: unknown,
): Promise<string> {
  return sha256Hex(canonicalJson(moduleManifestSchema.parse(input).content));
}

export type PublicationValidation =
  | { readonly ok: true; readonly manifest: ModuleManifest }
  | { readonly ok: false; readonly issues: readonly string[] };

export function validateManifestForPublication(
  input: unknown,
): PublicationValidation {
  const parsed = moduleManifestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      ),
    };
  }
  const manifest = parsed.data;
  const issues: string[] = [];
  if (
    Date.parse(manifest.publication.validatedAt) >
    Date.parse(manifest.publication.publishedAt)
  ) {
    issues.push("publication: build validation must precede publication");
  }
  return issues.length === 0 ? { ok: true, manifest } : { ok: false, issues };
}
