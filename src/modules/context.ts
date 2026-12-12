import type { ModuleSlug } from "./manifest";

export type ModuleLocale = "en" | "el";
export type EducationLocale = ModuleLocale;
export type ResearchLocale = ModuleLocale;

export interface EducationModuleContext {
  readonly mode: "education";
  readonly moduleSlug: ModuleSlug;
  readonly locale: EducationLocale;
  readonly session: {
    readonly recordResponse: (
      payload: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
    readonly recordEvent: (
      event: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
    readonly delete: (deletionToken: string) => Promise<void>;
  };
  readonly result: {
    readonly saveSnapshot: (
      result: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
  };
  readonly sharing: {
    readonly createGrant: (
      idempotencyKey: string,
    ) => Promise<{ readonly token: string; readonly expiresAt: string }>;
  } | null;
}

export interface ResearchTaskContext {
  readonly mode: "research";
  readonly locale: ResearchLocale;
  readonly organisationId: string;
  readonly studyId: string;
  readonly studyVersionId: string;
  readonly studyVersionHash: string;
  readonly executionPlanHash: string;
  readonly participantSessionId: string;
  readonly conditionKey: string;
  readonly task: {
    readonly taskId: string;
    readonly taskVersionId: string;
    readonly taskVersionHash: string;
    readonly recordResponse: (
      payload: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
    readonly recordBehaviouralEvent: (
      event: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
    readonly recordTimingEvent: (
      event: unknown,
      idempotencyKey: string,
    ) => Promise<void>;
  };
}
