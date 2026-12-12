import { describe, expect, it } from "vitest";

import { ResearchError } from "@/domain/research";
import { InMemoryResearchRepository, ResearchService } from "@/server/research";
import { buildSyntheticStudyDefinition } from "@tests/fixtures/synthetic-study";

import {
  buildAcknowledgementSubmission,
  buildFormalStudyDefinition,
} from "./research-test-helpers";

const secret = "research-service-secret-with-at-least-32-bytes";

function createHarness(realRecruitment = false) {
  const repository = new InMemoryResearchRepository();
  let sequence = 0;
  const service = new ResearchService(repository, {
    allocationSecret: secret,
    allocationKeyVersion: "test-key-v1",
    deploymentPolicy: {
      allowRealRecruitment: () => realRecruitment,
    },
    clock: () => new Date("2026-07-18T10:00:00.000Z"),
    idFactory: (kind) => `${kind}-${++sequence}`,
  });
  return { repository, service };
}

async function createLockedSynthetic() {
  const harness = createHarness();
  const created = await harness.service.create(buildSyntheticStudyDefinition());
  const submitted = await harness.service.submit(created.id, created.revision);
  const locked = await harness.service.lock(submitted.id, submitted.revision);
  return { ...harness, created, submitted, locked };
}

describe("in-memory research service", () => {
  it("creates, saves, submits, locks, retries the same lock, and rejects conflicts", async () => {
    const { service } = createHarness();
    const created = await service.create(buildSyntheticStudyDefinition());
    const draft = buildSyntheticStudyDefinition();
    draft.title.en = "Updated supplied fixture title";
    const saved = await service.saveDraft(created.id, draft, created.revision);
    const submitted = await service.submit(saved.id, saved.revision);
    const locked = await service.lock(submitted.id, submitted.revision);
    const retry = await service.lock(submitted.id, submitted.revision);
    expect(retry.lockedVersion).toBe(locked.lockedVersion);
    await expect(
      service.lock(locked.id, locked.revision),
    ).rejects.toMatchObject({
      code: "REVISION_CONFLICT",
    });
    await expect(
      service.saveDraft(
        locked.id,
        buildSyntheticStudyDefinition(),
        locked.revision,
      ),
    ).rejects.toMatchObject({ code: "ILLEGAL_STATE_TRANSITION" });
  });

  it("keeps preview GET and decline read-only", async () => {
    const { repository, service, locked } = await createLockedSynthetic();
    expect(repository.counts()).toMatchObject({
      sessions: 0,
      acknowledgements: 0,
    });
    const descriptor = await service.loadSyntheticPreview(locked.id);
    expect(descriptor.information.en).toMatch(/software workflow only/i);
    service.declineSyntheticPreview();
    expect(repository.counts()).toEqual({
      studies: 1,
      sessions: 0,
      acknowledgements: 0,
      allocations: 0,
      idempotencyResults: 0,
    });
  });

  it("atomically creates one idempotent session, acknowledgement, and allocation", async () => {
    const { repository, service, locked } = await createLockedSynthetic();
    const version = locked.lockedVersion;
    expect(version).not.toBeNull();
    if (!version) return;
    const input = buildAcknowledgementSubmission(version);
    const [first, retry] = await Promise.all([
      service.simulateAcknowledgementAndAllocation(locked.id, input),
      service.simulateAcknowledgementAndAllocation(locked.id, input),
    ]);
    expect(retry).toEqual(first);
    expect(first.acknowledgement).toMatchObject({
      syntheticAcknowledgement: true,
      researchConsent: false,
      studyVersionHash: version.studyVersionHash,
    });
    expect(first.allocation.decisionHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(repository.counts()).toEqual({
      studies: 1,
      sessions: 1,
      acknowledgements: 1,
      allocations: 1,
      idempotencyResults: 1,
    });
    await expect(
      service.simulateAcknowledgementAndAllocation(locked.id, {
        ...input,
        optionalPurposes: { "show-neutral-route": true },
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    expect(repository.counts().sessions).toBe(1);
    await expect(service.loadDebrief(first.session.id)).resolves.toMatchObject({
      locale: "en",
      document: { documentHash: version.debriefHash },
    });
  });

  it("rolls back the whole transaction when acknowledgement validation fails", async () => {
    const { repository, service, locked } = await createLockedSynthetic();
    const version = locked.lockedVersion;
    if (!version) return;
    await expect(
      service.simulateAcknowledgementAndAllocation(locked.id, {
        ...buildAcknowledgementSubmission(version),
        mandatoryAffirmations: {},
      }),
    ).rejects.toBeInstanceOf(ResearchError);
    expect(repository.counts()).toMatchObject({
      sessions: 0,
      acknowledgements: 0,
      allocations: 0,
    });
  });

  it("keeps real recruitment disabled by default and gates pause/resume via policy", async () => {
    const denied = createHarness();
    const created = await denied.service.create(buildFormalStudyDefinition());
    const submitted = await denied.service.submit(created.id, created.revision);
    const locked = await denied.service.lock(submitted.id, submitted.revision);
    await expect(
      denied.service.startRecruitment(locked.id, locked.revision),
    ).rejects.toMatchObject({ code: "REAL_RECRUITMENT_DISABLED" });

    const allowed = createHarness(true);
    const formal = await allowed.service.create(buildFormalStudyDefinition());
    const reviewed = await allowed.service.submit(formal.id, formal.revision);
    const approved = await allowed.service.lock(reviewed.id, reviewed.revision);
    const recruiting = await allowed.service.startRecruitment(
      approved.id,
      approved.revision,
    );
    const paused = await allowed.service.pause(
      recruiting.id,
      recruiting.revision,
    );
    const resumed = await allowed.service.resume(paused.id, paused.revision);
    const closed = await allowed.service.close(resumed.id, resumed.revision);
    const archived = await allowed.service.archive(closed.id, closed.revision);
    expect(archived.state).toBe("archived");
  });

  it("creates an immutable successor instead of editing a locked version", async () => {
    const { service } = createHarness();
    const created = await service.create(buildSyntheticStudyDefinition());
    const submitted = await service.submit(created.id, created.revision);
    const first = await service.lock(submitted.id, submitted.revision);
    const firstVersion = first.lockedVersion;
    if (!firstVersion) return;
    const firstBundle = await service.simulateAcknowledgementAndAllocation(
      first.id,
      buildAcknowledgementSubmission(firstVersion),
    );
    const closed = await service.close(first.id, first.revision);
    const amendment = await service.beginAmendment(closed.id, closed.revision);
    const definition = buildSyntheticStudyDefinition();
    definition.title.en = "Successor synthetic fixture";
    const saved = await service.saveDraft(
      amendment.id,
      definition,
      amendment.revision,
    );
    const reviewed = await service.submit(saved.id, saved.revision);
    const second = await service.lock(reviewed.id, reviewed.revision);

    expect(second.lockedVersion?.versionNumber).toBe(2);
    expect(second.lockedVersions).toHaveLength(2);
    expect(second.lockedVersions[0]).toBe(firstVersion);
    expect(firstVersion.versionNumber).toBe(1);
    expect(firstVersion.definition.title.en).not.toBe(
      second.lockedVersion?.definition.title.en,
    );
    await expect(
      service.loadDebrief(firstBundle.session.id),
    ).resolves.toMatchObject({
      document: { documentHash: firstVersion.debriefHash },
    });
  });
});
