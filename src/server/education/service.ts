import { createHmac } from "node:crypto";
import { z } from "zod";

import {
  canonicalManifestHash,
  canonicalModuleContentHash,
  educationResponseSchema,
  getModuleBySlug,
  moduleSlugs,
} from "../../modules";
import type {
  EducationEvent,
  EducationRepository,
  EducationResponse,
  EducationResult,
  EducationShareCard,
} from "./repository";

const responseSchema = educationResponseSchema;
const eventSchema = z.discriminatedUnion("name", [
  z.strictObject({
    name: z.enum([
      "session_started",
      "response_recorded",
      "result_viewed",
      "share_created",
    ]),
  }),
  z.strictObject({
    name: z.literal("focus_changed"),
    state: z.enum(["focused", "blurred"]),
  }),
  z.strictObject({
    name: z.literal("visibility_changed"),
    state: z.enum(["visible", "hidden"]),
  }),
]);
const resultSchema = z.strictObject({
  kind: z.literal("interaction_summary"),
  summaryKey: z.enum([
    "choice_recorded",
    "timing_recorded",
    "visual_choice_recorded",
  ]),
  nonDiagnostic: z.literal(true),
});
const createSchema = z.strictObject({
  moduleSlug: z.enum(moduleSlugs),
  locale: z.enum(["en", "el"]),
  storageMode: z.enum(["essential", "explicit_opt_in"]),
  analyticsConsent: z.boolean(),
  idempotencyKey: z.string().min(16).max(200),
});
const idempotencyKeySchema = z.string().min(16).max(200);

export class EducationService {
  readonly #repository: EducationRepository;
  readonly #secret: string;
  readonly #clock: () => Date;
  constructor(
    repository: EducationRepository,
    secret: string,
    clock: () => Date = () => new Date(),
  ) {
    if (Buffer.byteLength(secret) < 32)
      throw new TypeError(
        "Education token secret must contain at least 32 bytes",
      );
    this.#repository = repository;
    this.#secret = secret;
    this.#clock = clock;
  }
  #token(purpose: string, value: string): string {
    return createHmac("sha256", this.#secret)
      .update(`${purpose}\0${value}`)
      .digest("base64url");
  }
  async createSession(input: unknown) {
    const parsed = createSchema.parse(input);
    const manifest = getModuleBySlug(parsed.moduleSlug);
    const now = this.#clock();
    if (
      parsed.storageMode === "essential" &&
      !manifest.dataPolicy.essentialServerPersistence
    )
      throw new Error(
        "This module requires explicit opt-in for server persistence",
      );
    const deletionToken = this.#token("delete", parsed.idempotencyKey);
    const [contentHash, manifestHash] = await Promise.all([
      canonicalModuleContentHash(manifest),
      canonicalManifestHash(manifest),
    ]);
    const session = await this.#repository.createSession({
      moduleSlug: parsed.moduleSlug,
      moduleVersion: manifest.version,
      codeBundleId: manifest.codeBundleId,
      contentHash,
      manifestHash,
      activityKey: manifest.activity.key,
      rendererKey: manifest.activity.rendererKey,
      technicalDemo: true,
      locale: parsed.locale,
      storageMode: parsed.storageMode,
      analyticsConsent: parsed.analyticsConsent,
      analyticsConsentVersion: parsed.analyticsConsent
        ? "education-analytics-v1"
        : null,
      analyticsConsentAt: parsed.analyticsConsent ? now : null,
      idempotencyKeyHash: this.#token("idempotency", parsed.idempotencyKey),
      deletionTokenHash: this.#token("deletion-hash", deletionToken),
      createdAt: now,
      expiresAt: new Date(
        now.getTime() + manifest.dataPolicy.maxServerRetentionHours * 3_600_000,
      ),
    });
    return { session, deletionToken } as const;
  }
  async #active(id: string) {
    const session = await this.#repository.getSession(id);
    if (!session || session.expiresAt <= this.#clock())
      throw new Error("Education session unavailable");
    const manifest = getModuleBySlug(session.moduleSlug);
    const [contentHash, manifestHash] = await Promise.all([
      canonicalModuleContentHash(manifest),
      canonicalManifestHash(manifest),
    ]);
    if (
      session.moduleVersion !== manifest.version ||
      session.codeBundleId !== manifest.codeBundleId ||
      session.contentHash !== contentHash ||
      session.manifestHash !== manifestHash ||
      session.activityKey !== manifest.activity.key ||
      session.rendererKey !== manifest.activity.rendererKey ||
      !session.technicalDemo
    )
      throw new Error("Education module identity mismatch");
    return session;
  }
  async recordResponse(
    sessionId: string,
    input: unknown,
    idempotencyKey: string,
  ): Promise<void> {
    const session = await this.#active(sessionId);
    const response = responseSchema.parse(input) as EducationResponse;
    const key = idempotencyKeySchema.parse(idempotencyKey);
    if (
      getModuleBySlug(session.moduleSlug).activity.responseKind !==
      response.kind
    )
      throw new Error("Response kind is not allowed for this module");
    await this.#repository.recordResponse(
      sessionId,
      response,
      this.#token("response", key),
    );
  }
  async recordEvent(
    sessionId: string,
    input: unknown,
    idempotencyKey: string,
  ): Promise<void> {
    const session = await this.#active(sessionId);
    const event = eventSchema.parse(input) as EducationEvent;
    const key = idempotencyKeySchema.parse(idempotencyKey);
    if (
      event.name !== "session_started" &&
      (!session.analyticsConsent ||
        session.analyticsConsentVersion !== "education-analytics-v1" ||
        !session.analyticsConsentAt)
    )
      throw new Error("Optional analytics consent is required");
    await this.#repository.recordEvent(
      sessionId,
      event,
      this.#token("event", key),
    );
  }
  async saveResult(
    sessionId: string,
    input: unknown,
    rendererVersion: string,
    idempotencyKey: string,
  ): Promise<void> {
    const session = await this.#active(sessionId);
    const result = resultSchema.parse(input) as EducationResult;
    const key = idempotencyKeySchema.parse(idempotencyKey);
    if (!/^[0-9]+\.[0-9]+\.[0-9]+$/u.test(rendererVersion))
      throw new TypeError("Invalid renderer version");
    const expectedSummary = {
      "colour-preference-demo": "choice_recorded",
      "reaction-time-demo": "timing_recorded",
      "visual-choice-demo": "visual_choice_recorded",
    } as const;
    if (result.summaryKey !== expectedSummary[session.moduleSlug])
      throw new Error("Result summary is not allowed for this module");
    await this.#repository.saveResult(
      sessionId,
      result,
      rendererVersion,
      session.expiresAt,
      this.#token("result", key),
    );
  }
  async createShare(sessionId: string, idempotencyKey: string) {
    const session = await this.#active(sessionId);
    const key = idempotencyKeySchema.parse(idempotencyKey);
    const manifest = getModuleBySlug(session.moduleSlug);
    if (!manifest.sharingPolicy.allowed)
      throw new Error("Sharing is disabled for this module");
    const result = await this.#repository.getResult(sessionId);
    if (!result) throw new Error("Education result not found");
    const token = this.#token("share", `${sessionId}:${key}`);
    const proposedExpiry = new Date(
      Math.min(
        session.expiresAt.getTime(),
        this.#clock().getTime() +
          manifest.sharingPolicy.serverGrantMaxAgeSeconds * 1000,
      ),
    );
    const card: EducationShareCard = {
      moduleSlug: session.moduleSlug,
      locale: session.locale,
      summaryKey: result.summaryKey,
      technicalDemo: true,
      nonDiagnostic: true,
    };
    const expiresAt = await this.#repository.createShare(
      sessionId,
      this.#token("share-hash", token),
      card,
      proposedExpiry,
    );
    return { token, expiresAt } as const;
  }
  async deleteSession(
    sessionId: string,
    deletionToken: string,
  ): Promise<boolean> {
    return this.#repository.deleteSession(
      sessionId,
      this.#token("deletion-hash", deletionToken),
      this.#clock(),
    );
  }

  async purgeExpired() {
    return this.#repository.purgeExpired(this.#clock());
  }
}
