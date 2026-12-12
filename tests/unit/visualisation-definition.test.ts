import { describe, expect, it } from "vitest";

import {
  canonicalVisualisationDefinitionHash,
  parseVisualisationDefinition,
  type VisualisationDefinition,
  visualisationDefinitionSchema,
  visualisationRendererKeys,
} from "@/domain/publication/visualisation";

function buildSyntheticVisualisationDefinition(): VisualisationDefinition {
  return {
    schemaVersion: 1,
    dataContract: "reviewed_aggregate_cells_v1",
    renderer: {
      rendererKey: "aggregate_bar_v1",
      metricKey: "participant_count",
      orientation: "horizontal",
      categoryOrder: "source",
      valueFormat: "integer",
      palette: "accessible_categorical_v1",
      maximumCategories: 12,
      maximumSeries: 1,
    },
    contentPolicy: {
      scope: "labels_limitations_accessibility_only",
      claims: "none",
      links: "none",
    },
    labels: {
      title: {
        en: "Synthetic values by category",
        el: "Συνθετικές τιμές ανά κατηγορία",
      },
      category: { en: "Category", el: "Κατηγορία" },
      value: { en: "Synthetic value", el: "Συνθετική τιμή" },
    },
    limitations: [
      {
        en: "The values are synthetic and are shown only to test the renderer.",
        el: "Οι τιμές είναι συνθετικές και εμφανίζονται μόνο για δοκιμή της απεικόνισης.",
      },
    ],
    accessibility: {
      summary: {
        en: "A horizontal bar chart compares synthetic values across neutral categories.",
        el: "Ένα οριζόντιο ραβδόγραμμα συγκρίνει συνθετικές τιμές σε ουδέτερες κατηγορίες.",
      },
      dataTable: "required",
      colourOnlyEncoding: false,
      interaction: "none",
    },
  };
}

describe("public visualisation definition", () => {
  it("parses a bounded bilingual and non-claiming synthetic fixture", () => {
    const parsed = parseVisualisationDefinition(
      buildSyntheticVisualisationDefinition(),
    );

    expect(parsed.contentPolicy).toEqual({
      scope: "labels_limitations_accessibility_only",
      claims: "none",
      links: "none",
    });
    expect(parsed.labels.title.en).toBe("Synthetic values by category");
    expect(parsed.labels.title.el).toBe("Συνθετικές τιμές ανά κατηγορία");
    expect(parsed.accessibility).toMatchObject({
      dataTable: "required",
      colourOnlyEncoding: false,
      interaction: "none",
    });
  });

  it("accepts exactly the allowlisted renderer contracts", () => {
    const source = buildSyntheticVisualisationDefinition();
    const renderers: VisualisationDefinition["renderer"][] = [
      source.renderer,
      {
        rendererKey: "aggregate_line_v1",
        metricKey: "arithmetic_mean",
        categoryOrder: "source",
        valueFormat: "decimal_1",
        palette: "accessible_categorical_v1",
        interpolation: "linear",
        pointMarkers: true,
        maximumPoints: 24,
        maximumSeries: 2,
      },
      {
        rendererKey: "aggregate_table_v1",
        metricKey: "proportion",
        rowOrder: "label_ascending",
        valueFormat: "percentage_1",
        maximumRows: 40,
      },
    ];

    expect(renderers.map(({ rendererKey }) => rendererKey)).toEqual(
      visualisationRendererKeys,
    );
    for (const renderer of renderers) {
      expect(
        visualisationDefinitionSchema.safeParse({ ...source, renderer })
          .success,
      ).toBe(true);
    }

    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        renderer: { rendererKey: "custom_renderer", code: "render(input)" },
      }).success,
    ).toBe(false);
  });

  it("rejects renderer escape hatches and unbounded configuration", () => {
    const source = buildSyntheticVisualisationDefinition();

    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        renderer: {
          ...source.renderer,
          formatter: "(value) => value",
        },
      }).success,
    ).toBe(false);

    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        renderer: { ...source.renderer, maximumCategories: 51 },
      }).success,
    ).toBe(false);

    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        limitations: Array.from({ length: 9 }, () => source.limitations[0]),
      }).success,
    ).toBe(false);

    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        renderer: {
          ...source.renderer,
          metricKey: "proportion",
          valueFormat: "integer",
        },
      }).success,
    ).toBe(false);
  });

  it("requires English and Greek labels, limitations, and accessibility summaries", () => {
    const missingGreek = structuredClone(
      buildSyntheticVisualisationDefinition(),
    ) as unknown as {
      labels: { title: Record<string, string> };
    };
    delete missingGreek.labels.title["el"];
    expect(visualisationDefinitionSchema.safeParse(missingGreek).success).toBe(
      false,
    );

    const missingEnglishLimitation = structuredClone(
      buildSyntheticVisualisationDefinition(),
    ) as unknown as {
      limitations: Record<string, string>[];
    };
    delete missingEnglishLimitation.limitations[0]?.["en"];
    expect(
      visualisationDefinitionSchema.safeParse(missingEnglishLimitation).success,
    ).toBe(false);

    const missingGreekSummary = structuredClone(
      buildSyntheticVisualisationDefinition(),
    ) as unknown as {
      accessibility: { summary: Record<string, string> };
    };
    delete missingGreekSummary.accessibility.summary["el"];
    expect(
      visualisationDefinitionSchema.safeParse(missingGreekSummary).success,
    ).toBe(false);
  });

  it.each([
    ["HTML", "<strong>Synthetic values</strong>"],
    ["JavaScript URL", "javascript:alert(1)"],
    ["web URL", "See https://example.invalid for synthetic values"],
    ["code fence", "Use `value` to render the synthetic result"],
  ])("rejects %s in display copy", (_kind, unsafeText) => {
    const source = buildSyntheticVisualisationDefinition();
    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        labels: {
          ...source.labels,
          title: { ...source.labels.title, en: unsafeText },
        },
      }).success,
    ).toBe(false);
  });

  it.each([
    "rawExportId",
    "exportArtifactId",
    "objectKey",
    "downloadGrant",
    "grantToken",
    "claim",
    "interpretation",
  ])("structurally rejects prohibited field %s", (field) => {
    const source = buildSyntheticVisualisationDefinition();
    expect(
      visualisationDefinitionSchema.safeParse({
        ...source,
        [field]: "not-part-of-a-public-visualisation-definition",
      }).success,
    ).toBe(false);
  });

  it("produces stable and content-sensitive canonical hashes", () => {
    const source = buildSyntheticVisualisationDefinition();
    const hash = canonicalVisualisationDefinitionHash(source);

    expect(hash).toMatch(/^[a-f0-9]{64}$/u);
    expect(
      canonicalVisualisationDefinitionHash({
        accessibility: source.accessibility,
        limitations: source.limitations,
        labels: source.labels,
        contentPolicy: source.contentPolicy,
        renderer: source.renderer,
        dataContract: source.dataContract,
        schemaVersion: source.schemaVersion,
      }),
    ).toBe(hash);
    expect(
      canonicalVisualisationDefinitionHash({
        ...source,
        labels: {
          ...source.labels,
          title: {
            ...source.labels.title,
            en: "Changed synthetic title",
          },
        },
      }),
    ).not.toBe(hash);
  });
});
