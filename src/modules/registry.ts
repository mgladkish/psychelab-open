import type { ModuleManifest, ModuleSlug } from "./manifest";
import { moduleSlugs, validateManifestForPublication } from "./manifest";

const common = {
  schemaVersion: 1,
  version: "1.0.0",
  mode: "education",
  classification: { synthetic: true, technicalDemo: true, diagnostic: false },
  authors: [
    {
      displayName: {
        en: "PsycheLab Open technical team",
        el: "Τεχνική ομάδα PsycheLab Open",
      },
      role: "technical_author",
    },
  ],
  evidence: {
    status: "validated_as_technical_fixture",
    basis: "platform_technical_specification",
    references: ["ARCHITECTURE.md#module-sdk"],
  },
  aiPolicy: { allowed: false, purpose: "none" },
  dataPolicy: {
    defaultStorage: "browser_local",
    serverPersistence: "explicit_opt_in",
    essentialServerPersistence: false,
    maxServerRetentionHours: 24,
    piiAllowed: false,
    freeTextAllowed: false,
  },
  publication: {
    status: "published",
    validationAuthority: "automated_build_validation_not_scientific_review",
    validatedAt: "2026-07-18T00:00:00.000Z",
    publishedAt: "2026-07-18T00:00:00.000Z",
  },
} as const;

const candidates = [
  {
    ...common,
    slug: "colour-preference-demo",
    codeBundleId: "colour-preference-demo.1.0.0",
    activity: {
      key: "colour-choice",
      rendererKey: "colour-choice",
      responseKind: "colour_choice",
    },
    sharingPolicy: {
      allowed: true,
      transport: "native_share_or_clipboard",
      payload: "minimal_non_diagnostic_text",
      revocable: false,
      serverGrantMaxAgeSeconds: 3600,
    },
    content: {
      en: {
        title: "Colour preference technical demo",
        purpose:
          "Demonstrates accessible single-choice form handling using a small fixed set of colour labels.",
        evidenceBasis:
          "This is a software plumbing demonstration governed by the platform technical specification, not a psychological measure.",
        limitations:
          "A selected label describes only the button chosen in this interaction and supports no inference about a person.",
        dataUse:
          "The choice stays in the browser by default; optional server storage is short-lived and contains no account or contact data.",
        technicalDemoLabel: "Synthetic technical demonstration",
        nonDiagnosticLabel:
          "Not an assessment and provides no diagnosis, trait, profile, or recommendation.",
      },
      el: {
        title: "Τεχνική επίδειξη προτίμησης χρώματος",
        purpose:
          "Παρουσιάζει προσβάσιμη επιλογή μίας απάντησης με ένα μικρό, σταθερό σύνολο ονομασιών χρωμάτων.",
        evidenceBasis:
          "Πρόκειται για επίδειξη τεχνικής λειτουργίας βάσει της τεχνικής προδιαγραφής της πλατφόρμας και όχι για ψυχολογική μέτρηση.",
        limitations:
          "Η επιλογή περιγράφει μόνο το κουμπί που επιλέχθηκε σε αυτή την αλληλεπίδραση και δεν επιτρέπει συμπέρασμα για το άτομο.",
        dataUse:
          "Η επιλογή παραμένει εξ ορισμού στο πρόγραμμα περιήγησης· τυχόν ρητή αποθήκευση είναι βραχεία και χωρίς στοιχεία λογαριασμού ή επικοινωνίας.",
        technicalDemoLabel: "Συνθετική τεχνική επίδειξη",
        nonDiagnosticLabel:
          "Δεν είναι αξιολόγηση και δεν παρέχει διάγνωση, χαρακτηρισμό, προφίλ ή σύσταση.",
      },
    },
  },
  {
    ...common,
    slug: "reaction-time-demo",
    codeBundleId: "reaction-time-demo.1.0.0",
    activity: {
      key: "reaction-time",
      rendererKey: "reaction-time",
      responseKind: "reaction_timing",
    },
    sharingPolicy: {
      allowed: false,
      transport: "none",
      payload: "none",
      revocable: false,
      serverGrantMaxAgeSeconds: null,
    },
    content: {
      en: {
        title: "Reaction-time technical demo",
        purpose:
          "Demonstrates browser timing, focus, visibility, and input-device metadata for one neutral interaction.",
        evidenceBasis:
          "This is a software timing demonstration governed by the platform technical specification, not a laboratory measurement.",
        limitations:
          "Browser and operating-system scheduling affect timing, so the displayed duration is not laboratory-grade precision.",
        dataUse:
          "Timing metadata stays in the browser by default; optional short-lived storage excludes account, contact, and research identifiers.",
        technicalDemoLabel: "Synthetic browser-timing demonstration",
        nonDiagnosticLabel:
          "Not an assessment and provides no diagnosis, ability estimate, profile, or recommendation.",
      },
      el: {
        title: "Τεχνική επίδειξη χρόνου αντίδρασης",
        purpose:
          "Παρουσιάζει χρονισμό προγράμματος περιήγησης και μεταδεδομένα εστίασης, ορατότητας και συσκευής εισόδου σε μία ουδέτερη αλληλεπίδραση.",
        evidenceBasis:
          "Πρόκειται για τεχνική επίδειξη χρονισμού βάσει της προδιαγραφής της πλατφόρμας και όχι για εργαστηριακή μέτρηση.",
        limitations:
          "Ο προγραμματισμός του προγράμματος περιήγησης και του λειτουργικού επηρεάζει τον χρόνο, άρα η διάρκεια δεν έχει εργαστηριακή ακρίβεια.",
        dataUse:
          "Τα μεταδεδομένα παραμένουν εξ ορισμού τοπικά· τυχόν βραχεία αποθήκευση αποκλείει στοιχεία λογαριασμού, επικοινωνίας και έρευνας.",
        technicalDemoLabel:
          "Συνθετική επίδειξη χρονισμού προγράμματος περιήγησης",
        nonDiagnosticLabel:
          "Δεν είναι αξιολόγηση και δεν παρέχει διάγνωση, εκτίμηση ικανότητας, προφίλ ή σύσταση.",
      },
    },
  },
  {
    ...common,
    slug: "visual-choice-demo",
    codeBundleId: "visual-choice-demo.1.0.0",
    activity: {
      key: "visual-choice",
      rendererKey: "visual-choice",
      responseKind: "visual_choice",
    },
    sharingPolicy: {
      allowed: true,
      transport: "native_share_or_clipboard",
      payload: "minimal_non_diagnostic_text",
      revocable: false,
      serverGrantMaxAgeSeconds: 3600,
    },
    content: {
      en: {
        title: "Visual choice technical demo",
        purpose:
          "Demonstrates randomized presentation order and accessible choice handling between two neutral geometric cards.",
        evidenceBasis:
          "This is a software condition-allocation demonstration governed by the platform technical specification.",
        limitations:
          "The selected card records only this interaction and has no psychological, personal, or predictive meaning.",
        dataUse:
          "The selection stays in the browser by default; optional short-lived storage contains only an allow-listed card identifier.",
        technicalDemoLabel: "Synthetic visual-choice demonstration",
        nonDiagnosticLabel:
          "Not an assessment and provides no diagnosis, trait, profile, prediction, or recommendation.",
      },
      el: {
        title: "Τεχνική επίδειξη οπτικής επιλογής",
        purpose:
          "Παρουσιάζει τυχαία σειρά παρουσίασης και προσβάσιμη επιλογή ανάμεσα σε δύο ουδέτερες γεωμετρικές κάρτες.",
        evidenceBasis:
          "Πρόκειται για επίδειξη τεχνικής κατανομής συνθηκών βάσει της τεχνικής προδιαγραφής της πλατφόρμας.",
        limitations:
          "Η επιλεγμένη κάρτα καταγράφει μόνο αυτή την αλληλεπίδραση και δεν έχει ψυχολογικό, προσωπικό ή προβλεπτικό νόημα.",
        dataUse:
          "Η επιλογή παραμένει εξ ορισμού τοπικά· τυχόν βραχεία αποθήκευση περιέχει μόνο ένα επιτρεπόμενο αναγνωριστικό κάρτας.",
        technicalDemoLabel: "Συνθετική επίδειξη οπτικής επιλογής",
        nonDiagnosticLabel:
          "Δεν είναι αξιολόγηση και δεν παρέχει διάγνωση, χαρακτηρισμό, προφίλ, πρόβλεψη ή σύσταση.",
      },
    },
  },
] as const;

function publish(candidate: unknown): ModuleManifest {
  const result = validateManifestForPublication(candidate);
  if (!result.ok)
    throw new Error(
      `Invalid build-time module manifest: ${result.issues.join("; ")}`,
    );
  return Object.freeze(result.manifest);
}

export const moduleRegistry = Object.freeze(candidates.map(publish));
export const publishedModuleSlugs = moduleSlugs;

export function getModuleBySlug(slug: ModuleSlug): ModuleManifest {
  const manifest = moduleRegistry.find((candidate) => candidate.slug === slug);
  if (!manifest) throw new Error(`Module not registered: ${slug}`);
  return manifest;
}

/**
 * Public learning tools are deliberately separate from activity manifests:
 * they have no education-session persistence contract and do not enrol users.
 * Keeping the bilingual route in this registry makes its active/noindex state
 * visible alongside the technical module catalogue.
 */
export const publicLearningToolRegistry = Object.freeze([
  {
    slug: "claim-source-auditor",
    locales: ["en", "el"],
    route: "/tools/claim-source-auditor",
    status: "active",
    indexability: "noindex",
    persistence: "none",
  },
  {
    slug: "protocol-difference-mapper",
    locales: ["en", "el"],
    route: "/tools/protocol-difference-mapper",
    status: "active",
    indexability: "noindex",
    persistence: "none",
  },
  {
    slug: "study-budget-planner",
    locales: ["en", "el"],
    route: "/tools/study-budget-planner",
    status: "active",
    indexability: "noindex",
    persistence: "none",
  },
  {
    slug: "specification-curve-builder",
    locales: ["en", "el"],
    route: "/tools/specification-curve-builder",
    status: "active",
    indexability: "noindex",
    persistence: "none",
  },
] as const);

export type PublicLearningToolSlug =
  (typeof publicLearningToolRegistry)[number]["slug"];

export function getPublicLearningTool(slug: PublicLearningToolSlug) {
  return publicLearningToolRegistry.find((tool) => tool.slug === slug);
}
