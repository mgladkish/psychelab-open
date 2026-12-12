import { describe, expect, it } from "vitest";

import {
  localizedMetadata,
  privateMetadata,
  robotsMetadataForPathname,
} from "@/i18n/metadata";

describe("localized metadata policy", () => {
  it("builds canonical language alternates and truthful social hooks", () => {
    const metadata = localizedMetadata({
      locale: "el",
      path: "/about",
      title: "About title",
      description: "About description",
    });

    expect(metadata.alternates).toEqual({
      canonical: "/el/about",
      languages: {
        en: "/en/about",
        el: "/el/about",
        "x-default": "/en/about",
      },
    });
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      title: "About title",
      description: "About description",
      url: "/el/about",
      locale: "el_GR",
      alternateLocale: ["en_GB"],
      siteName: "PsycheLab Open",
    });
    expect(metadata.twitter).toEqual({
      card: "summary_large_image",
      title: "About title",
      description: "About description",
    });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata).not.toHaveProperty("authors");
    expect(metadata.openGraph).not.toHaveProperty("images");
  });

  it("marks technical fixtures and unreviewed result releases noindex", () => {
    const moduleMetadata = localizedMetadata({
      locale: "en",
      path: "/modules/reaction-time-demo",
      title: "Technical fixture",
      description: "A synthetic technical fixture.",
    });
    expect(moduleMetadata.robots).toMatchObject({
      index: false,
      follow: false,
      nocache: true,
      noarchive: true,
      nosnippet: true,
      googleBot: {
        index: false,
        follow: false,
        noarchive: true,
        nosnippet: true,
        noimageindex: true,
      },
    });
    expect(
      robotsMetadataForPathname("/el/results/draft-release"),
    ).toMatchObject({ index: false, follow: false });
    const draftResultMetadata = localizedMetadata({
      locale: "el",
      path: "/results/draft-release",
      title: "Draft result",
      description: "Not independently reviewed.",
    });
    expect(draftResultMetadata).not.toHaveProperty("alternates");
    expect(draftResultMetadata).not.toHaveProperty("openGraph");

    const evidenceLadderMetadata = localizedMetadata({
      locale: "en",
      path: "/learn/evidence-ladder",
      title: "Evidence Ladder",
      description: "An educational inference guide.",
    });
    expect(evidenceLadderMetadata.robots).toMatchObject({
      index: false,
      follow: false,
      nocache: true,
    });
    expect(evidenceLadderMetadata.alternates).toMatchObject({
      canonical: "/en/learn/evidence-ladder",
      languages: {
        en: "/en/learn/evidence-ladder",
        el: "/el/learn/evidence-ladder",
      },
    });
  });

  it("does not expose canonical or social-discovery hooks for private views", () => {
    const metadata = privateMetadata({
      title: "Workspace",
      description: "Private workspace",
    });
    expect(metadata.robots).toMatchObject({
      index: false,
      follow: false,
      nocache: true,
    });
    expect(metadata).not.toHaveProperty("alternates");
    expect(metadata).not.toHaveProperty("openGraph");
    expect(metadata).not.toHaveProperty("twitter");
  });

  it("keeps unknown descendants of public directories fail-closed", () => {
    for (const path of [
      "/changelog/draft",
      "/evidence/unreviewed",
      "/people/unpublished",
      "/results/draft-release",
    ]) {
      expect(robotsMetadataForPathname(path)).toMatchObject({
        index: false,
        follow: false,
        nocache: true,
      });
    }
  });
});
