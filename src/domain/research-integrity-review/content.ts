import type {
  IntegrityConflictId,
  IntegrityCorrectionId,
  IntegrityEvidenceRecord,
  IntegrityFixture,
  IntegrityMissingInformation,
  IntegrityReviewPageCopy,
  IntegrityReviewerId,
  LocalizedText,
  ResearchIntegrityReviewLocale,
} from "./types";

const text = (en: string, el: string): LocalizedText =>
  Object.freeze({ en, el });

export const integrityEvidenceRecords = Object.freeze([
  {
    id: "analysis-plan-version",
    label: text("Versioned analysis plan", "Έκδοση σχεδίου ανάλυσης"),
    provenanceType: text("Document record", "Αρχείο εγγράφου"),
    provenanceNote: text(
      "Synthetic fixture with a recorded version identifier but no independently verified creation timestamp.",
      "Συνθετικό τεκμήριο με αναγνωριστικό έκδοσης αλλά χωρίς ανεξάρτητα επαληθευμένη χρονική σήμανση δημιουργίας.",
    ),
    scope: text(
      "Shows the analysis choices written in the fictional plan.",
      "Δείχνει τις επιλογές ανάλυσης που καταγράφηκαν στο φανταστικό σχέδιο.",
    ),
    limitation: text(
      "Cannot establish when each choice was first made or whether every later change was recorded.",
      "Δεν μπορεί να καθορίσει πότε έγινε αρχικά κάθε επιλογή ή αν καταγράφηκε κάθε μεταγενέστερη αλλαγή.",
    ),
  },
  {
    id: "analysis-output-log",
    label: text("Analysis execution log", "Αρχείο εκτέλεσης ανάλυσης"),
    provenanceType: text("Technical log", "Τεχνικό αρχείο"),
    provenanceNote: text(
      "Synthetic ordered commands with a fixture timestamp source that has not been independently authenticated.",
      "Συνθετικές εντολές σε σειρά με πηγή χρονικής σήμανσης που δεν έχει επαληθευτεί ανεξάρτητα.",
    ),
    scope: text(
      "Shows which fictional commands were executed and in what recorded order.",
      "Δείχνει ποιες φανταστικές εντολές εκτελέστηκαν και με ποια καταγεγραμμένη σειρά.",
    ),
    limitation: text(
      "Does not show unrecorded work, motive, authorship, or whether the clock source was reliable.",
      "Δεν δείχνει μη καταγεγραμμένη εργασία, κίνητρο, πατρότητα ή αν η πηγή του ρολογιού ήταν αξιόπιστη.",
    ),
  },
  {
    id: "analysis-author-note",
    label: text("Author clarification note", "Σημείωμα διευκρίνισης συντάκτη"),
    provenanceType: text("Submitted statement", "Υποβληθείσα δήλωση"),
    provenanceNote: text(
      "Synthetic statement supplied for the exercise; its assertions are not self-validating.",
      "Συνθετική δήλωση για την άσκηση· οι ισχυρισμοί της δεν αυτοεπικυρώνονται.",
    ),
    scope: text(
      "Explains the fictional author's account of why an analytic choice changed.",
      "Εξηγεί την αφήγηση του φανταστικού συντάκτη για την αλλαγή μιας αναλυτικής επιλογής.",
    ),
    limitation: text(
      "Cannot independently establish sequence, intent, completeness, or accuracy.",
      "Δεν μπορεί να τεκμηριώσει ανεξάρτητα τη σειρά, την πρόθεση, την πληρότητα ή την ακρίβεια.",
    ),
  },
  {
    id: "protocol-approved-version",
    label: text("Approved protocol version", "Εγκεκριμένη έκδοση πρωτοκόλλου"),
    provenanceType: text("Governance record", "Αρχείο διακυβέρνησης"),
    provenanceNote: text(
      "Synthetic approval record with a fixed version ID and an intentionally incomplete timestamp chain.",
      "Συνθετικό αρχείο έγκρισης με σταθερό αναγνωριστικό έκδοσης και σκόπιμα ελλιπή αλυσίδα χρονικών σημάνσεων.",
    ),
    scope: text(
      "Shows the fictional protocol content associated with the approval record.",
      "Δείχνει το φανταστικό περιεχόμενο πρωτοκόλλου που συνδέεται με το αρχείο έγκρισης.",
    ),
    limitation: text(
      "Does not establish when implementation began or whether the approval record was available to every actor.",
      "Δεν αποδεικνύει πότε άρχισε η εφαρμογή ή αν το αρχείο έγκρισης ήταν διαθέσιμο σε κάθε εμπλεκόμενο.",
    ),
  },
  {
    id: "protocol-change-log",
    label: text("Protocol change log", "Αρχείο αλλαγών πρωτοκόλλου"),
    provenanceType: text("Version history", "Ιστορικό εκδόσεων"),
    provenanceNote: text(
      "Synthetic append-only sequence for the exercise; completeness is an explicit open question.",
      "Συνθετική ακολουθία μόνο προσθήκης για την άσκηση· η πληρότητα αποτελεί ρητό ανοικτό ερώτημα.",
    ),
    scope: text(
      "Shows recorded differences among fictional protocol versions.",
      "Δείχνει τις καταγεγραμμένες διαφορές μεταξύ φανταστικών εκδόσεων πρωτοκόλλου.",
    ),
    limitation: text(
      "Cannot establish that no unlogged change occurred or that a recorded change was implemented immediately.",
      "Δεν αποδεικνύει ότι δεν έγινε μη καταγεγραμμένη αλλαγή ή ότι μια καταγεγραμμένη αλλαγή εφαρμόστηκε αμέσως.",
    ),
  },
  {
    id: "protocol-meeting-note",
    label: text("Meeting note", "Σημείωμα συνάντησης"),
    provenanceType: text("Contemporaneous note", "Σύγχρονο σημείωμα"),
    provenanceNote: text(
      "Synthetic note attributed to a role token, not a real person, and not independently corroborated.",
      "Συνθετικό σημείωμα που αποδίδεται σε διακριτικό ρόλου, όχι σε πραγματικό πρόσωπο, και δεν έχει επιβεβαιωθεί ανεξάρτητα.",
    ),
    scope: text(
      "Records one fictional account of a discussion about timing.",
      "Καταγράφει μία φανταστική αφήγηση συζήτησης σχετικά με τον χρόνο.",
    ),
    limitation: text(
      "Does not prove attendance, agreement, implementation, or a complete record of the meeting.",
      "Δεν αποδεικνύει παρουσία, συμφωνία, εφαρμογή ή πλήρη καταγραφή της συνάντησης.",
    ),
  },
] as const satisfies readonly IntegrityEvidenceRecord[]);

export const integrityMissingInformation = Object.freeze([
  {
    id: "analysis-timestamp-source",
    label: text(
      "Independent timestamp-source record",
      "Ανεξάρτητο αρχείο πηγής χρονικής σήμανσης",
    ),
    reason: text(
      "Needed to evaluate the reliability and sequence of the fictional version and execution records.",
      "Απαιτείται για την αξιολόγηση της αξιοπιστίας και της σειράς των φανταστικών αρχείων έκδοσης και εκτέλεσης.",
    ),
  },
  {
    id: "analysis-change-rationale",
    label: text(
      "Version-linked change rationale",
      "Αιτιολόγηση αλλαγής συνδεδεμένη με έκδοση",
    ),
    reason: text(
      "Needed to distinguish a recorded explanation from an inference about motive.",
      "Απαιτείται για τη διάκριση μιας καταγεγραμμένης εξήγησης από ένα συμπέρασμα για το κίνητρο.",
    ),
  },
  {
    id: "protocol-approval-timestamp",
    label: text(
      "Authenticated approval timestamp chain",
      "Επαληθευμένη αλυσίδα χρονικών σημάνσεων έγκρισης",
    ),
    reason: text(
      "Needed to compare the approval record with the fictional implementation timeline.",
      "Απαιτείται για τη σύγκριση του αρχείου έγκρισης με το φανταστικό χρονολόγιο εφαρμογής.",
    ),
  },
  {
    id: "protocol-implementation-date",
    label: text(
      "Independent implementation-date record",
      "Ανεξάρτητο αρχείο ημερομηνίας εφαρμογής",
    ),
    reason: text(
      "Needed because a version history alone does not establish when a change took effect.",
      "Απαιτείται επειδή το ιστορικό εκδόσεων μόνο του δεν αποδεικνύει πότε τέθηκε σε ισχύ μια αλλαγή.",
    ),
  },
] as const satisfies readonly IntegrityMissingInformation[]);

export const integrityFixtures = Object.freeze([
  {
    id: "analysis-provenance-gap",
    version: "rir-fixtures-v1",
    title: text(
      "Fictional analysis-record provenance gap",
      "Φανταστικό κενό προέλευσης αρχείων ανάλυσης",
    ),
    summary: text(
      "A fictional analysis plan, execution log, and clarification note do not fully establish the order or rationale of an analytic change.",
      "Ένα φανταστικό σχέδιο ανάλυσης, αρχείο εκτέλεσης και σημείωμα διευκρίνισης δεν τεκμηριώνουν πλήρως τη σειρά ή την αιτιολόγηση μιας αναλυτικής αλλαγής.",
    ),
    evidenceIds: [
      "analysis-plan-version",
      "analysis-output-log",
      "analysis-author-note",
    ],
    missingInformationIds: [
      "analysis-timestamp-source",
      "analysis-change-rationale",
    ],
    correctionIds: ["correct-provenance-description"],
    unresolvedQuestions: [
      {
        id: "analysis.sequence",
        text: text(
          "What independent record establishes the sequence of planning, execution, and explanation?",
          "Ποιο ανεξάρτητο αρχείο τεκμηριώνει τη σειρά σχεδιασμού, εκτέλεσης και εξήγησης;",
        ),
      },
      {
        id: "analysis.completeness",
        text: text(
          "Which relevant actions may be absent from the supplied fictional record?",
          "Ποιες σχετικές ενέργειες μπορεί να απουσιάζουν από το παρεχόμενο φανταστικό αρχείο;",
        ),
      },
    ],
  },
  {
    id: "protocol-timeline-ambiguity",
    version: "rir-fixtures-v1",
    title: text(
      "Fictional protocol-timeline ambiguity",
      "Φανταστική ασάφεια χρονολογίου πρωτοκόλλου",
    ),
    summary: text(
      "A fictional approval version, change log, and meeting note leave the timing of implementation unresolved.",
      "Μια φανταστική εγκεκριμένη έκδοση, αρχείο αλλαγών και σημείωμα συνάντησης αφήνουν ανεπίλυτο τον χρόνο εφαρμογής.",
    ),
    evidenceIds: [
      "protocol-approved-version",
      "protocol-change-log",
      "protocol-meeting-note",
    ],
    missingInformationIds: [
      "protocol-approval-timestamp",
      "protocol-implementation-date",
    ],
    correctionIds: ["correct-sequence-assumption"],
    unresolvedQuestions: [
      {
        id: "protocol.effect-date",
        text: text(
          "When did the fictional change become operational, and what independent record supports that date?",
          "Πότε τέθηκε σε εφαρμογή η φανταστική αλλαγή και ποιο ανεξάρτητο αρχείο στηρίζει αυτή την ημερομηνία;",
        ),
      },
      {
        id: "protocol.record-scope",
        text: text(
          "Does the supplied history cover every relevant version and actor?",
          "Καλύπτει το παρεχόμενο ιστορικό κάθε σχετική έκδοση και εμπλεκόμενο ρόλο;",
        ),
      },
    ],
  },
] as const satisfies readonly IntegrityFixture[]);

export const integrityConflictLabels: Readonly<
  Record<IntegrityConflictId, LocalizedText>
> = Object.freeze({
  "prior-collaboration": text(
    "Prior collaboration relevant to the fictional matter",
    "Προηγούμενη συνεργασία σχετική με το φανταστικό ζήτημα",
  ),
  "supervisory-relationship": text(
    "Supervisory relationship with a fictional role",
    "Σχέση εποπτείας με φανταστικό ρόλο",
  ),
  "direct-outcome-interest": text(
    "Direct interest in the fictional outcome",
    "Άμεσο συμφέρον στο φανταστικό αποτέλεσμα",
  ),
});

export const integrityReviewerLabels: Readonly<
  Record<IntegrityReviewerId, LocalizedText>
> = Object.freeze({
  "reviewer-primary": text("Primary reviewer A", "Κύριος ελεγκτής Α"),
  "reviewer-appeal": text(
    "Independent appeal reviewer B",
    "Ανεξάρτητος ελεγκτής ένστασης Β",
  ),
  "reviewer-conflicted": text(
    "Conflicted reviewer C",
    "Ελεγκτής με σύγκρουση Γ",
  ),
});

export const integrityCorrectionLabels: Readonly<
  Record<IntegrityCorrectionId, LocalizedText>
> = Object.freeze({
  "correct-provenance-description": text(
    "Append a correction to the provenance description",
    "Προσθήκη διόρθωσης στην περιγραφή προέλευσης",
  ),
  "correct-sequence-assumption": text(
    "Append a correction to the sequence assumption",
    "Προσθήκη διόρθωσης στην υπόθεση σειράς",
  ),
});

const commonEventLabels = {
  "conflict-cleared": text(
    "Conflict check cleared",
    "Ο έλεγχος σύγκρουσης ολοκληρώθηκε χωρίς δήλωση",
  ),
  "conflict-declared": text(
    "Conflict declared · reviewer recused",
    "Δηλώθηκε σύγκρουση · ο ελεγκτής εξαιρέθηκε",
  ),
  "evidence-mapped": text(
    "Evidence provenance mapped",
    "Χαρτογραφήθηκε η προέλευση τεκμηρίων",
  ),
  "information-requested": text(
    "Additional information requested",
    "Ζητήθηκαν πρόσθετες πληροφορίες",
  ),
  "draft-reasoning-recorded": text(
    "Non-final draft reasoning recorded",
    "Καταγράφηκε μη τελική συλλογιστική",
  ),
  "correction-recorded": text(
    "Append-only correction recorded",
    "Καταγράφηκε διόρθωση μόνο προσθήκης",
  ),
  "appeal-opened": text(
    "Appeal rehearsal opened",
    "Άνοιξε η προσομοίωση ένστασης",
  ),
  "appeal-reviewer-assigned": text(
    "Distinct appeal reviewer assigned",
    "Ορίστηκε διαφορετικός ελεγκτής ένστασης",
  ),
  "appeal-review-recorded": text(
    "Appeal review prompt recorded",
    "Καταγράφηκε προτροπή ελέγχου ένστασης",
  ),
  "rehearsal-closed": text(
    "Rehearsal closed with unresolved questions",
    "Η προσομοίωση έκλεισε με ανεπίλυτα ερωτήματα",
  ),
} as const;

const reasonLabels = {
  "already-closed": text(
    "The rehearsal is already closed.",
    "Η προσομοίωση έχει ήδη κλείσει.",
  ),
  "conflict-check-required": text(
    "Complete the conflict check first.",
    "Ολοκληρώστε πρώτα τον έλεγχο σύγκρουσης.",
  ),
  "conflict-already-recorded": text(
    "A conflict decision is already recorded.",
    "Έχει ήδη καταγραφεί απόφαση σύγκρουσης.",
  ),
  "reviewer-recused": text(
    "The conflicted reviewer is recused and cannot continue.",
    "Ο ελεγκτής με σύγκρουση έχει εξαιρεθεί και δεν μπορεί να συνεχίσει.",
  ),
  "evidence-map-required": text(
    "Map the fixed evidence records first.",
    "Χαρτογραφήστε πρώτα τα σταθερά αρχεία τεκμηρίων.",
  ),
  "information-request-required": text(
    "Record at least one fixed information request first.",
    "Καταγράψτε πρώτα τουλάχιστον ένα σταθερό αίτημα πληροφοριών.",
  ),
  "draft-required": text(
    "Record the explicitly non-final draft reasoning first.",
    "Καταγράψτε πρώτα τη ρητά μη τελική συλλογιστική.",
  ),
  "appeal-not-open": text(
    "Open the appeal rehearsal first.",
    "Ανοίξτε πρώτα την προσομοίωση ένστασης.",
  ),
  "appeal-already-open": text(
    "The appeal rehearsal is already open.",
    "Η προσομοίωση ένστασης είναι ήδη ανοικτή.",
  ),
  "appeal-reviewer-required": text(
    "Assign an eligible appeal reviewer first.",
    "Ορίστε πρώτα επιλέξιμο ελεγκτή ένστασης.",
  ),
  "appeal-review-required": text(
    "Record the appeal review before closure.",
    "Καταγράψτε τον έλεγχο ένστασης πριν από το κλείσιμο.",
  ),
  "distinct-appeal-reviewer-required": text(
    "The appeal reviewer must be distinct from the primary reviewer.",
    "Ο ελεγκτής ένστασης πρέπει να είναι διαφορετικός από τον κύριο ελεγκτή.",
  ),
  "conflicted-appeal-reviewer": text(
    "A conflicted reviewer is ineligible for the appeal.",
    "Ελεγκτής με σύγκρουση δεν είναι επιλέξιμος για την ένσταση.",
  ),
  "duplicate-action": text(
    "That append-only event is already present.",
    "Αυτό το συμβάν μόνο προσθήκης υπάρχει ήδη.",
  ),
  "unknown-target": text(
    "The selected fixed target is not part of this fixture.",
    "Ο επιλεγμένος σταθερός στόχος δεν ανήκει σε αυτό το τεκμήριο.",
  ),
} as const;

function localizeRecord<T extends Record<string, LocalizedText>>(
  record: T,
  locale: ResearchIntegrityReviewLocale,
): Record<keyof T, string> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, value[locale]]),
  ) as Record<keyof T, string>;
}

export function getIntegrityPageCopy(
  locale: ResearchIntegrityReviewLocale,
): IntegrityReviewPageCopy {
  const en = locale === "en";
  return Object.freeze({
    eyebrow: en
      ? "Synthetic review rehearsal"
      : "Συνθετική προσομοίωση ελέγχου",
    title: en ? "Research Integrity Review" : "Έλεγχος Ακεραιότητας Έρευνας",
    introduction: en
      ? "Rehearse evidence provenance, conflict handling, corrections, and reviewer separation without deciding a real case."
      : "Προσομοιώστε την προέλευση τεκμηρίων, τη διαχείριση συγκρούσεων, τις διορθώσεις και τον διαχωρισμό ελεγκτών χωρίς απόφαση πραγματικής υπόθεσης.",
    status: en
      ? "Protected · fictional fixtures · browser-local · no operational record"
      : "Προστατευμένο · φανταστικά τεκμήρια · τοπικά στον φυλλομετρητή · χωρίς λειτουργικό αρχείο",
    nonClaimTitle: en
      ? "What this cannot decide"
      : "Τι δεν μπορεί να αποφασίσει",
    nonClaimBody: en
      ? "No misconduct, ethics, scientific-validity, sanction, publication, employment, reputation, due-process, or truth verdict is produced."
      : "Δεν παράγεται απόφαση για παράπτωμα, δεοντολογία, επιστημονική εγκυρότητα, κύρωση, δημοσίευση, εργασία, φήμη, διαδικαστική επάρκεια ή αλήθεια.",
    fixtureLabel: en ? "Fictional fixture" : "Φανταστικό τεκμήριο",
    fixtureNote: en
      ? "Changing the fixture clears the local rehearsal history."
      : "Η αλλαγή τεκμηρίου διαγράφει το τοπικό ιστορικό προσομοίωσης.",
    evidenceTitle: en
      ? "Evidence provenance and limits"
      : "Προέλευση και όρια τεκμηρίων",
    provenanceLabel: en ? "Provenance" : "Προέλευση",
    scopeLabel: en ? "Scope" : "Πεδίο",
    limitationLabel: en ? "Limitation" : "Περιορισμός",
    missingTitle: en ? "Missing information" : "Ελλείπουσες πληροφορίες",
    conflictTitle: en ? "Conflict gate" : "Πύλη σύγκρουσης",
    conflictBody: en
      ? "A declared conflict immediately recuses the primary reviewer and blocks every later action."
      : "Η δήλωση σύγκρουσης εξαιρεί αμέσως τον κύριο ελεγκτή και αποκλείει κάθε μεταγενέστερη ενέργεια.",
    clearConflict: en
      ? "Declare no listed conflict"
      : "Δήλωση μη ύπαρξης καταγεγραμμένης σύγκρουσης",
    declareConflict: en
      ? "Declare conflict and recuse"
      : "Δήλωση σύγκρουσης και εξαίρεση",
    workflowTitle: en
      ? "Append-only rehearsal actions"
      : "Ενέργειες προσομοίωσης μόνο προσθήκης",
    mapEvidence: en ? "Map fixed evidence" : "Χαρτογράφηση σταθερών τεκμηρίων",
    requestInformation: en
      ? "Request selected information"
      : "Αίτημα επιλεγμένων πληροφοριών",
    recordDraft: en
      ? "Record non-final draft reasoning"
      : "Καταγραφή μη τελικής συλλογιστικής",
    recordCorrection: en
      ? "Append selected correction"
      : "Προσθήκη επιλεγμένης διόρθωσης",
    openAppeal: en ? "Open appeal rehearsal" : "Άνοιγμα προσομοίωσης ένστασης",
    appealReviewerLabel: en
      ? "Appeal reviewer token"
      : "Διακριτικό ελεγκτή ένστασης",
    assignAppealReviewer: en
      ? "Assign appeal reviewer"
      : "Ορισμός ελεγκτή ένστασης",
    recordAppealReview: en
      ? "Record appeal review prompt"
      : "Καταγραφή προτροπής ελέγχου ένστασης",
    closeRehearsal: en ? "Close rehearsal" : "Κλείσιμο προσομοίωσης",
    reset: en ? "Reset local rehearsal" : "Επαναφορά τοπικής προσομοίωσης",
    historyTitle: en
      ? "Append-only event history"
      : "Ιστορικό συμβάντων μόνο προσθήκης",
    historyEmpty: en
      ? "No review event has been recorded."
      : "Δεν έχει καταγραφεί συμβάν ελέγχου.",
    acceptedLabel: en ? "Action recorded" : "Η ενέργεια καταγράφηκε",
    rejectedLabel: en ? "Action blocked" : "Η ενέργεια αποκλείστηκε",
    unresolvedTitle: en
      ? "Unresolved questions at closure"
      : "Ανεπίλυτα ερωτήματα κατά το κλείσιμο",
    privacyBody: en
      ? "Selection and event history exist only in React state and disappear on reload. No case data is submitted, stored, analysed by AI, or sent across the network."
      : "Η επιλογή και το ιστορικό συμβάντων υπάρχουν μόνο στην κατάσταση React και εξαφανίζονται με επαναφόρτωση. Δεν υποβάλλονται, αποθηκεύονται, αναλύονται από ΤΝ ή αποστέλλονται μέσω δικτύου δεδομένα υπόθεσης.",
    eventLabels: Object.freeze(localizeRecord(commonEventLabels, locale)),
    reasonLabels: Object.freeze(localizeRecord(reasonLabels, locale)),
  });
}

export function localizeIntegrityText(
  value: LocalizedText,
  locale: ResearchIntegrityReviewLocale,
): string {
  return value[locale];
}
