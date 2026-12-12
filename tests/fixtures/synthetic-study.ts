import {
  allocationAlgorithmVersion,
  createVersionedDocument,
  syntheticFixtureDefinitionSchema,
  type SyntheticFixtureDefinition,
} from "@/domain/research";

const acknowledgement = createVersionedDocument({
  artifactKind: "synthetic_preview_acknowledgement",
  versionId: "synthetic-acknowledgement-v1",
  locales: {
    en: {
      title: "Synthetic workflow acknowledgement",
      body: [
        "This is a local software workflow preview, not a research study.",
        "It does not request research consent, recruit participants, make network writes, or infer anything about you.",
        "Any route shown is a neutral technical fixture with no psychological meaning.",
      ].join(" "),
      mandatoryAffirmations: [
        { id: "adult-preview", label: "I am 18 or older." },
        {
          id: "software-fixture",
          label: "I understand this is only a synthetic software fixture.",
        },
        {
          id: "not-research",
          label:
            "I understand this is not research and does not request research consent.",
        },
      ],
      optionalPurposes: [
        {
          id: "show-neutral-route",
          label: "Show the neutral technical route in this local preview.",
        },
      ],
    },
    el: {
      title: "Επιβεβαίωση συνθετικής ροής",
      body: [
        "Αυτή είναι μια τοπική προεπισκόπηση ροής λογισμικού και όχι ερευνητική μελέτη.",
        "Δεν ζητά συγκατάθεση για έρευνα, δεν στρατολογεί συμμετέχοντες, δεν πραγματοποιεί εγγραφές δικτύου και δεν εξάγει συμπεράσματα για εσάς.",
        "Κάθε διαδρομή είναι ουδέτερο τεχνικό δείγμα χωρίς ψυχολογική σημασία.",
      ].join(" "),
      mandatoryAffirmations: [
        { id: "adult-preview", label: "Είμαι 18 ετών ή μεγαλύτερος/η." },
        {
          id: "software-fixture",
          label: "Κατανοώ ότι πρόκειται μόνο για συνθετικό δείγμα λογισμικού.",
        },
        {
          id: "not-research",
          label:
            "Κατανοώ ότι δεν πρόκειται για έρευνα και δεν ζητείται συγκατάθεση για έρευνα.",
        },
      ],
      optionalPurposes: [
        {
          id: "show-neutral-route",
          label:
            "Εμφάνιση της ουδέτερης τεχνικής διαδρομής σε αυτή την τοπική προεπισκόπηση.",
        },
      ],
    },
  },
});

const debrief = createVersionedDocument({
  artifactKind: "debrief",
  versionId: "synthetic-debrief-v1",
  locales: {
    en: {
      title: "Preview complete",
      body: "This local software preview created no research record, made no network write, and produced no score or interpretation. The displayed route has no psychological meaning.",
      mandatoryAffirmations: [
        { id: "debrief-visible", label: "The synthetic debrief is available." },
      ],
      optionalPurposes: [],
    },
    el: {
      title: "Η προεπισκόπηση ολοκληρώθηκε",
      body: "Αυτή η τοπική προεπισκόπηση λογισμικού δεν δημιούργησε ερευνητική εγγραφή, δεν πραγματοποίησε εγγραφή δικτύου και δεν παρήγαγε βαθμολογία ή ερμηνεία. Η διαδρομή που εμφανίστηκε δεν έχει ψυχολογική σημασία.",
      mandatoryAffirmations: [
        {
          id: "debrief-visible",
          label: "Η συνθετική ενημέρωση ολοκλήρωσης είναι διαθέσιμη.",
        },
      ],
      optionalPurposes: [],
    },
  },
});

export function buildSyntheticStudyDefinition(): SyntheticFixtureDefinition {
  return syntheticFixtureDefinitionSchema.parse({
    schemaVersion: 1,
    kind: "synthetic_fixture",
    studyId: "synthetic-routing-preview",
    title: {
      en: "Synthetic acknowledgement and routing fixture",
      el: "Συνθετικό δείγμα επιβεβαίωσης και δρομολόγησης",
    },
    information: {
      en: "Software workflow only. This is not research or research consent. It has no live recruitment, network writes, psychological constructs, instruments, scores, or interpretations.",
      el: "Μόνο ροή λογισμικού. Δεν πρόκειται για έρευνα ή συγκατάθεση για έρευνα. Δεν υπάρχει ζωντανή στρατολόγηση, εγγραφή δικτύου, ψυχολογικές έννοιες, εργαλεία, βαθμολογίες ή ερμηνείες.",
    },
    softwareWorkflowOnly: true,
    researchActivity: false,
    liveRecruitment: false,
    networkWrites: false,
    acknowledgement: structuredClone(acknowledgement),
    debrief: structuredClone(debrief),
    allocation: {
      algorithmVersion: allocationAlgorithmVersion,
      conditions: [
        { key: "route_a", routeKey: "neutral_route_a", weight: 1 },
        { key: "route_b", routeKey: "neutral_route_b", weight: 2 },
      ],
    },
    dependencies: [],
  });
}
