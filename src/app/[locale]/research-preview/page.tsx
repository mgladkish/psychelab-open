import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  SyntheticResearchPreview,
  type SyntheticResearchPreviewContent,
} from "@/components/research/synthetic-research-preview";
import {
  allocationAlgorithmVersion,
  createVersionedDocument,
  lockStudyVersion,
  syntheticFixtureDefinitionSchema,
} from "@/domain/research";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type ResearchPreviewPageProps = { params: Promise<{ locale: string }> };

async function buildLockedPreviewContent(
  locale: "en" | "el",
): Promise<SyntheticResearchPreviewContent> {
  const [en, el] = await Promise.all([
    getTranslations({ locale: "en", namespace: "ResearchPreview" }),
    getTranslations({ locale: "el", namespace: "ResearchPreview" }),
  ]);
  const acknowledgement = createVersionedDocument({
    artifactKind: "synthetic_preview_acknowledgement",
    versionId: "synthetic-routing-acknowledgement-v1",
    locales: {
      en: {
        title: en("acknowledgement.title"),
        body: en("acknowledgement.introduction"),
        mandatoryAffirmations: [
          { id: "adult-preview", label: en("acknowledgement.adult") },
          { id: "software-fixture", label: en("acknowledgement.workflow") },
          { id: "local-only", label: en("acknowledgement.localOnly") },
        ],
        optionalPurposes: [
          {
            id: "show-neutral-route",
            label: en("acknowledgement.optionalRoute"),
          },
        ],
      },
      el: {
        title: el("acknowledgement.title"),
        body: el("acknowledgement.introduction"),
        mandatoryAffirmations: [
          { id: "adult-preview", label: el("acknowledgement.adult") },
          { id: "software-fixture", label: el("acknowledgement.workflow") },
          { id: "local-only", label: el("acknowledgement.localOnly") },
        ],
        optionalPurposes: [
          {
            id: "show-neutral-route",
            label: el("acknowledgement.optionalRoute"),
          },
        ],
      },
    },
  });
  const debrief = createVersionedDocument({
    artifactKind: "debrief",
    versionId: "synthetic-routing-debrief-v1",
    locales: {
      en: {
        title: en("debrief.title"),
        body: en("debrief.body"),
        mandatoryAffirmations: [
          { id: "debrief-visible", label: en("debrief.summaryTitle") },
        ],
        optionalPurposes: [],
      },
      el: {
        title: el("debrief.title"),
        body: el("debrief.body"),
        mandatoryAffirmations: [
          { id: "debrief-visible", label: el("debrief.summaryTitle") },
        ],
        optionalPurposes: [],
      },
    },
  });
  const definition = syntheticFixtureDefinitionSchema.parse({
    schemaVersion: 1,
    kind: "synthetic_fixture",
    studyId: "synthetic-routing-preview",
    title: {
      en: en("information.title"),
      el: el("information.title"),
    },
    information: {
      en: en("information.introduction"),
      el: el("information.introduction"),
    },
    softwareWorkflowOnly: true,
    researchActivity: false,
    liveRecruitment: false,
    networkWrites: false,
    acknowledgement,
    debrief,
    allocation: {
      algorithmVersion: allocationAlgorithmVersion,
      conditions: [
        { key: "route_a", routeKey: "neutral_route_a", weight: 1 },
        { key: "route_b", routeKey: "neutral_route_b", weight: 1 },
      ],
    },
    dependencies: [],
  });
  const locked = lockStudyVersion({
    definition,
    versionNumber: 1,
    lockedAt: new Date("2026-07-18T00:00:00.000Z"),
  });
  if (!locked.ok) {
    throw new Error("Synthetic preview fixture failed technical validation");
  }
  const acknowledgementLocale = definition.acknowledgement.locales[locale];
  const debriefLocale = definition.debrief.locales[locale];
  return {
    studyVersionId: locked.version.id,
    studyVersionHash: locked.version.studyVersionHash,
    information: {
      title: definition.title[locale],
      body: definition.information[locale],
    },
    acknowledgement: {
      versionId: definition.acknowledgement.versionId,
      documentHash: definition.acknowledgement.documentHash,
      renderHash: acknowledgementLocale.renderHash,
      title: acknowledgementLocale.title,
      body: acknowledgementLocale.body,
      mandatoryAffirmations: acknowledgementLocale.mandatoryAffirmations,
      optionalPurposes: acknowledgementLocale.optionalPurposes,
    },
    debrief: {
      versionId: definition.debrief.versionId,
      documentHash: definition.debrief.documentHash,
      renderHash: debriefLocale.renderHash,
      title: debriefLocale.title,
      body: debriefLocale.body,
    },
  };
}

export async function generateMetadata({
  params,
}: ResearchPreviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({
    locale,
    namespace: "ResearchPreview.meta",
  });

  return {
    ...localizedMetadata({
      locale,
      path: "/research-preview",
      title: t("title"),
      description: t("description"),
    }),
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  };
}

export default async function ResearchPreviewPage({
  params,
}: ResearchPreviewPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const content = await buildLockedPreviewContent(locale);

  return <SyntheticResearchPreview content={content} />;
}
