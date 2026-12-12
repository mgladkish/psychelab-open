import {
  categoryLabels,
  claimTypeLabels,
  fieldLabels,
  severityLabels,
  type AdversaryLocale,
} from "./copy";
import { findingsByCategory } from "./rules";
import { normalizeText } from "./schema";
import type { Finding, ResearchDesignProposal } from "./types";

export function buildPlainTextSummary(
  proposal: ResearchDesignProposal,
  findings: readonly Finding[],
  locale: AdversaryLocale,
): string {
  const lines: string[] = [
    locale === "el"
      ? "Αντιπαραθετική αξιολόγηση ερευνητικού σχεδιασμού"
      : "Research Design Adversary review",
    locale === "el"
      ? "Εκπαιδευτικός, ντετερμινιστικός κατάλογος. Δεν αποτελεί έγκριση, βαθμολογία ή επιστημονική/ηθική απόφαση."
      : "Educational, deterministic checklist. Not an approval, score, or scientific/ethics decision.",
    locale === "el"
      ? "Υποστηριζόμενο πεδίο: αρχικά ποσοτικά παρατηρησιακά και πειραματικά σχέδια. Δεν καλύπτονται ποιοτικές ή μικτές μελέτες, συνθέσεις τεκμηρίων, καθαρά θεωρητική εργασία, κλινικά πρωτόκολλα ή πλήρη προγράμματα ψυχομετρικής επικύρωσης."
      : "Supported scope: early-stage quantitative observational and experimental designs. Qualitative or mixed-method studies, evidence syntheses, purely theoretical work, clinical protocols, and full psychometric validation programmes are not covered.",
    locale === "el"
      ? "Τοπική κατάσταση φυλλομετρητή: τα δεδομένα δεν υποβάλλονται ή διατηρούνται από τον διακομιστή. Η επαναφορά καθαρίζει την τρέχουσα κατάσταση· η προσωρινή μνήμη πλοήγησης μπορεί να την επαναφέρει προσωρινά."
      : "Browser-local state: proposal data is not submitted to or retained by the server. Reset clears current state; browser back-forward caching may temporarily restore it.",
    "",
  ];

  if (proposal.researchQuestion) {
    lines.push(
      `${fieldLabels.researchQuestion[locale]}: ${normalizeText(proposal.researchQuestion)}`,
      `${fieldLabels.claimType[locale]}: ${proposal.claimType ? (claimTypeLabels[proposal.claimType]?.[locale] ?? (locale === "el" ? "μη έγκυρη επιλογή" : "invalid selection")) : locale === "el" ? "δεν δηλώθηκε" : "not stated"}`,
      "",
    );
  }

  if (findings.length === 0) {
    lines.push(
      locale === "el"
        ? "Δεν ενεργοποιήθηκε κανένας κανόνας για τις πληροφορίες που εισήχθησαν."
        : "No rule fired for the information entered.",
    );
  }

  for (const [category, categoryFindings] of findingsByCategory(findings)) {
    if (categoryFindings.length === 0) continue;
    lines.push(`${categoryLabels[category][locale]}:`);
    for (const finding of categoryFindings) {
      const text = finding.title[locale];
      lines.push(
        `- [${severityLabels[finding.severity][locale]}] ${text}`,
        `  ${finding.ruleId}: ${finding.triggerExplanation[locale]}`,
        `  ${finding.improvementOrQuestion[locale]}`,
        `  ${locale === "el" ? "Πεδία" : "Fields"}: ${finding.triggeredFields
          .map((field) => fieldLabels[field][locale])
          .join(", ")}`,
        ...finding.sources.map(
          (source) => `  ${source.citation} ${source.url}`,
        ),
      );
    }
    lines.push("");
  }

  lines.push(
    locale === "el"
      ? "Δεν μπορεί να καθορίσει εγκυρότητα, ηθική, νομιμότητα, δημοσιευσιμότητα, ισχύ, άδεια, μετάφραση ή ετοιμότητα. Η επίσημη ανθρώπινη αξιολόγηση παραμένει απαραίτητη."
      : "It cannot determine validity, ethics, legality, publishability, power, licensing, translation, or readiness. Formal human review remains necessary.",
  );
  return lines.join("\n");
}
