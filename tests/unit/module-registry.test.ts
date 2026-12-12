import { describe, expect, it } from "vitest";

import {
  canonicalManifestHash,
  canonicalModuleContentHash,
  moduleRegistry,
  moduleSlugs,
  publicLearningToolRegistry,
  validateManifestForPublication,
  type EducationModuleContext,
  type ResearchTaskContext,
} from "@/modules";

describe("education module publication registry", () => {
  it("keeps education and research task capabilities structurally separate", () => {
    type EducationKeys = keyof EducationModuleContext;
    type ResearchKeys = keyof ResearchTaskContext;
    type EducationHasResearchTask = "task" extends EducationKeys ? true : false;
    type ResearchHasEducationSession = "session" extends ResearchKeys
      ? true
      : false;
    type ResearchHasSharing = "sharing" extends ResearchKeys ? true : false;

    const educationHasResearchTask: EducationHasResearchTask = false;
    const researchHasEducationSession: ResearchHasEducationSession = false;
    const researchHasSharing: ResearchHasSharing = false;
    expect({
      educationHasResearchTask,
      researchHasEducationSession,
      researchHasSharing,
    }).toEqual({
      educationHasResearchTask: false,
      researchHasEducationSession: false,
      researchHasSharing: false,
    });
  });

  it("publishes exactly the three approved technical demonstrations", () => {
    expect(moduleRegistry.map(({ slug }) => slug)).toEqual(moduleSlugs);
    expect(moduleRegistry).toHaveLength(3);
  });

  it("registers the active bilingual local-only protocol difference mapper", () => {
    expect(publicLearningToolRegistry).toContainEqual({
      slug: "protocol-difference-mapper",
      locales: ["en", "el"],
      route: "/tools/protocol-difference-mapper",
      status: "active",
      indexability: "noindex",
      persistence: "none",
    });
  });

  it("registers the active bilingual local-only study budget planner", () => {
    expect(publicLearningToolRegistry).toContainEqual({
      slug: "study-budget-planner",
      locales: ["en", "el"],
      route: "/tools/study-budget-planner",
      status: "active",
      indexability: "noindex",
      persistence: "none",
    });
  });

  it("registers the active bilingual local-only specification-curve builder", () => {
    expect(publicLearningToolRegistry).toContainEqual({
      slug: "specification-curve-builder",
      locales: ["en", "el"],
      route: "/tools/specification-curve-builder",
      status: "active",
      indexability: "noindex",
      persistence: "none",
    });
  });

  it("requires bilingual manifests and build validation before publication", () => {
    const source = moduleRegistry[0];
    expect(source).toBeDefined();
    if (!source) return;

    const missingGreek = {
      ...source,
      content: { en: source.content.en },
    };
    expect(validateManifestForPublication(missingGreek).ok).toBe(false);

    const validationAfterPublication = {
      ...source,
      publication: {
        ...source.publication,
        validatedAt: "2026-07-19T00:00:00.000Z",
      },
    };
    expect(
      validateManifestForPublication(validationAfterPublication),
    ).toMatchObject({ ok: false });
  });

  it("hard-codes non-diagnostic, non-AI, browser-local defaults", () => {
    for (const manifest of moduleRegistry) {
      expect(manifest.classification).toEqual({
        synthetic: true,
        technicalDemo: true,
        diagnostic: false,
      });
      expect(manifest.aiPolicy).toEqual({ allowed: false, purpose: "none" });
      expect(manifest.dataPolicy).toMatchObject({
        defaultStorage: "browser_local",
        serverPersistence: "explicit_opt_in",
        essentialServerPersistence: false,
        piiAllowed: false,
        freeTextAllowed: false,
      });
      expect(manifest.content.en.nonDiagnosticLabel).toMatch(
        /not an assessment/i,
      );
      expect(manifest.content.el.nonDiagnosticLabel.length).toBeGreaterThan(10);
      expect(manifest.authors[0]?.displayName.en.length).toBeGreaterThan(0);
      expect(manifest.authors[0]?.displayName.el.length).toBeGreaterThan(0);
    }
  });

  it("distinguishes irrevocable native text from expiring server grants", () => {
    const shareable = moduleRegistry.filter(
      ({ sharingPolicy }) => sharingPolicy.allowed,
    );
    expect(shareable).toHaveLength(2);
    for (const manifest of shareable) {
      expect(manifest.sharingPolicy).toEqual({
        allowed: true,
        transport: "native_share_or_clipboard",
        payload: "minimal_non_diagnostic_text",
        revocable: false,
        serverGrantMaxAgeSeconds: 3600,
      });
    }
  });

  it("produces deterministic, content-sensitive canonical hashes", async () => {
    const source = moduleRegistry[0];
    expect(source).toBeDefined();
    if (!source) return;
    const manifestHash = await canonicalManifestHash(source);
    const contentHash = await canonicalModuleContentHash(source);
    expect(manifestHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(contentHash).toMatch(/^[a-f0-9]{64}$/u);
    await expect(canonicalManifestHash({ ...source })).resolves.toBe(
      manifestHash,
    );
    await expect(
      canonicalModuleContentHash({
        ...source,
        content: {
          ...source.content,
          en: {
            ...source.content.en,
            purpose: `${source.content.en.purpose} This changes the content.`,
          },
        },
      }),
    ).resolves.not.toBe(contentHash);
  });
});
