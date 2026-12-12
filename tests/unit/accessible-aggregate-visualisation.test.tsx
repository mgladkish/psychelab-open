import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AccessibleAggregateVisualisation } from "@/components/publication/accessible-aggregate-visualisation";
import {
  canonicalVisualisationDefinitionHash,
  type PublishedResultProjection,
  type VisualisationDefinition,
} from "@/domain/publication";

const digest = (character: string) => character.repeat(64);

function visualisation(
  renderer: VisualisationDefinition["renderer"] = {
    rendererKey: "aggregate_bar_v1",
    metricKey: "proportion",
    orientation: "horizontal",
    categoryOrder: "source",
    valueFormat: "percentage_0",
    palette: "accessible_categorical_v1",
    maximumCategories: 8,
    maximumSeries: 1,
  },
): VisualisationDefinition {
  return {
    schemaVersion: 1,
    dataContract: "reviewed_aggregate_cells_v1",
    renderer,
    contentPolicy: {
      scope: "labels_limitations_accessibility_only",
      claims: "none",
      links: "none",
    },
    labels: {
      title: {
        en: "Synthetic aggregate renderer fixture",
        el: "Συνθετικό παράδειγμα συγκεντρωτικής απεικόνισης",
      },
      category: { en: "Neutral category", el: "Ουδέτερη κατηγορία" },
      value: { en: "Synthetic proportion", el: "Συνθετική αναλογία" },
    },
    limitations: [
      {
        en: "These synthetic values test accessible rendering and support no scientific inference.",
        el: "Αυτές οι συνθετικές τιμές ελέγχουν την προσβάσιμη απεικόνιση και δεν στηρίζουν επιστημονικό συμπέρασμα.",
      },
    ],
    accessibility: {
      summary: {
        en: "Two neutral synthetic categories are represented with equal values and an equivalent table.",
        el: "Δύο ουδέτερες συνθετικές κατηγορίες εμφανίζονται με ίσες τιμές και ισοδύναμο πίνακα.",
      },
      dataTable: "required",
      colourOnlyEncoding: false,
      interaction: "none",
    },
  };
}

function projection(definition = visualisation()): PublishedResultProjection {
  return {
    publicSlug: "synthetic-renderer-fixture",
    studyVersionHash: digest("a"),
    studyKind: "synthetic_fixture",
    evidence: {
      inputSnapshotHash: digest("b"),
      withdrawalSnapshotHash: digest("c"),
      aggregateDataHash: digest("d"),
      visualisationDefinitionHash:
        canonicalVisualisationDefinitionHash(definition),
      publicationEvidenceHash: digest("e"),
    },
    disclosure: {
      minimumCellSize: 10,
      includedParticipantCount: 40,
    },
    aggregate: {
      cells: [
        {
          key: "neutral_a",
          label: { en: "Neutral A", el: "Ουδέτερη Α" },
          participantCount: 20,
          metrics: [
            { key: "participant_count", value: 20 },
            { key: "proportion", value: 0.5 },
          ],
        },
        {
          key: "neutral_b",
          label: { en: "Neutral B", el: "Ουδέτερη Β" },
          participantCount: 20,
          metrics: [
            { key: "participant_count", value: 20 },
            { key: "proportion", value: 0.5 },
          ],
        },
      ],
    },
    visualisation: definition,
    publishedAt: "2026-07-18T10:00:00.000Z",
  };
}

describe("accessible aggregate visualisation", () => {
  it("renders direct labels plus an equivalent data table", () => {
    const html = renderToStaticMarkup(
      <AccessibleAggregateVisualisation
        locale="en"
        projection={projection()}
      />,
    );

    expect(html).toContain("Synthetic aggregate renderer fixture");
    expect(html).toContain("Neutral A");
    expect(html).toContain("50%");
    expect(html).toContain("<table");
    expect(html).toContain("<caption>");
    expect(html).toContain("Minimum publishable cell size: 10");
    expect(html).not.toMatch(
      /organisationId|studyId|exportArtifactId|objectKey|downloadGrant/u,
    );
  });

  it("renders the complete Greek accessibility and limitation copy", () => {
    const html = renderToStaticMarkup(
      <AccessibleAggregateVisualisation
        locale="el"
        projection={projection()}
      />,
    );

    expect(html).toContain("Συνθετικό παράδειγμα");
    expect(html).toContain("Ουδέτερη Α");
    expect(html).toContain("Περιορισμοί");
    expect(html).toContain("ισοδύναμο πίνακα");
  });

  it("fails closed when the reviewed definition hash does not match", () => {
    const release = projection();
    expect(() =>
      renderToStaticMarkup(
        <AccessibleAggregateVisualisation
          locale="en"
          projection={{
            ...release,
            evidence: {
              ...release.evidence,
              visualisationDefinitionHash: digest("f"),
            },
          }}
        />,
      ),
    ).toThrow(/definition hash mismatch/u);
  });

  it("supports the bounded line renderer while retaining the table", () => {
    const definition = visualisation({
      rendererKey: "aggregate_line_v1",
      metricKey: "proportion",
      categoryOrder: "source",
      valueFormat: "percentage_1",
      palette: "accessible_categorical_v1",
      interpolation: "linear",
      pointMarkers: true,
      maximumPoints: 8,
      maximumSeries: 1,
    });
    const html = renderToStaticMarkup(
      <AccessibleAggregateVisualisation
        locale="en"
        projection={projection(definition)}
      />,
    );
    expect(html).toContain("<polyline");
    expect(html).toContain("<circle");
    expect(html).toContain("<table");
  });
});
