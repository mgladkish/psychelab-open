import type {
  ClaimType,
  ClaimGuidance,
  ClaimTypeDefinition,
  EvidenceLadderItem,
  EvidenceLadderLocale,
  EvidenceLadderPageCopy,
  EvidenceType,
  EvidenceTypeDefinition,
  Guidance,
  InferenceDimension,
  LocalizedText,
} from "./types";

const text = (en: string, el: string): LocalizedText => ({ en, el });

const item = (id: string, en: string, el: string): EvidenceLadderItem => ({
  id,
  text: text(en, el),
});

export const inferenceDimensionLabels: Readonly<
  Record<InferenceDimension, LocalizedText>
> = {
  "experience-characterization": text(
    "experience characterization",
    "χαρακτηρισμός εμπειρίας",
  ),
  "population-estimate": text("population estimation", "εκτίμηση πληθυσμού"),
  "causal-inference": text(
    "association and causal inference",
    "συσχέτιση και αιτιώδης συμπερασματολογία",
  ),
  generalization: text(
    "prediction and generalization",
    "πρόβλεψη και γενίκευση",
  ),
  "mechanism-claim": text("mechanism explanation", "εξήγηση μηχανισμού"),
};

export const claimTypeDefinitions: readonly ClaimTypeDefinition[] = [
  {
    id: "description",
    label: text("Description", "Περιγραφή"),
    description: text(
      "What is happening, and in what context?",
      "Τι συμβαίνει και σε ποιο πλαίσιο;",
    ),
    dimension: "experience-characterization",
  },
  {
    id: "prevalence",
    label: text("Prevalence or frequency", "Επιπολασμός ή συχνότητα"),
    description: text(
      "How common is a pattern in a defined population?",
      "Πόσο συχνό είναι ένα μοτίβο σε έναν ορισμένο πληθυσμό;",
    ),
    dimension: "population-estimate",
  },
  {
    id: "association",
    label: text("Association", "Συσχέτιση"),
    description: text(
      "Do two measured variables vary together?",
      "Μεταβάλλονται μαζί δύο μετρημένες μεταβλητές;",
    ),
    dimension: "causal-inference",
  },
  {
    id: "prediction",
    label: text("Prediction", "Πρόβλεψη"),
    description: text(
      "How well does information forecast an outcome in a setting?",
      "Πόσο καλά προβλέπουν οι πληροφορίες ένα αποτέλεσμα σε ένα πλαίσιο;",
    ),
    dimension: "generalization",
  },
  {
    id: "causal-effect",
    label: text("Causal effect", "Αιτιώδης επίδραση"),
    description: text(
      "What changes when an exposure or intervention changes?",
      "Τι αλλάζει όταν αλλάζει μια έκθεση ή παρέμβαση;",
    ),
    dimension: "causal-inference",
  },
  {
    id: "mechanism",
    label: text("Mechanism", "Μηχανισμός"),
    description: text(
      "What process could connect an exposure and an outcome?",
      "Ποια διαδικασία θα μπορούσε να συνδέει μια έκθεση με ένα αποτέλεσμα;",
    ),
    dimension: "mechanism-claim",
  },
  {
    id: "generalization",
    label: text("Generalization", "Γενίκευση"),
    description: text(
      "Would a finding travel to other people, places, or times?",
      "Θα ισχύει ένα εύρημα για άλλους ανθρώπους, τόπους ή χρόνους;",
    ),
    dimension: "generalization",
  },
  {
    id: "subjective-experience",
    label: text("Subjective experience", "Υποκειμενική εμπειρία"),
    description: text(
      "How is an experience felt, understood, or described by people?",
      "Πώς βιώνεται, κατανοείται ή περιγράφεται μια εμπειρία από τους ανθρώπους;",
    ),
    dimension: "experience-characterization",
  },
] as const;

export const evidenceTypeDefinitions: readonly EvidenceTypeDefinition[] = [
  {
    id: "testimony",
    label: text(
      "Individual testimony or anecdote",
      "Ατομική μαρτυρία ή ανέκδοτο",
    ),
    description: text(
      "A person's account of an observation or experience.",
      "Η αναφορά ενός ανθρώπου για μια παρατήρηση ή εμπειρία.",
    ),
  },
  {
    id: "case-report",
    label: text(
      "Case report or case series",
      "Αναφορά περίπτωσης ή σειρά περιστατικών",
    ),
    description: text(
      "Detailed description of one case or a small set of cases.",
      "Λεπτομερής περιγραφή μίας περίπτωσης ή μικρού συνόλου περιστατικών.",
    ),
  },
  {
    id: "cross-sectional",
    label: text(
      "Cross-sectional observational study",
      "Συγχρονική παρατηρησιακή μελέτη",
    ),
    description: text(
      "Measurements collected around one point or short window in time.",
      "Μετρήσεις που συλλέγονται σε ένα χρονικό σημείο ή σύντομο διάστημα.",
    ),
  },
  {
    id: "case-control",
    label: text("Case-control study", "Μελέτη ασθενών-μαρτύρων"),
    description: text(
      "People with and without an outcome are compared for earlier exposures.",
      "Συγκρίνονται άνθρωποι με και χωρίς ένα αποτέλεσμα ως προς προηγούμενες εκθέσεις.",
    ),
  },
  {
    id: "longitudinal-cohort",
    label: text("Longitudinal cohort study", "Διαχρονική μελέτη κοόρτης"),
    description: text(
      "A group is followed over time with repeated measurements.",
      "Μια ομάδα παρακολουθείται στον χρόνο με επαναλαμβανόμενες μετρήσεις.",
    ),
  },
  {
    id: "quasi-experimental",
    label: text(
      "Quasi-experimental or natural-experiment design",
      "Ημιπειραματικός σχεδιασμός ή φυσικό πείραμα",
    ),
    description: text(
      "A change or rule creates comparison conditions without researcher randomization.",
      "Μια αλλαγή ή ένας κανόνας δημιουργεί συνθήκες σύγκρισης χωρίς τυχαιοποίηση από τον ερευνητή.",
    ),
  },
  {
    id: "randomized-experiment",
    label: text("Randomized experiment", "Τυχαιοποιημένο πείραμα"),
    description: text(
      "An allocation process assigns conditions using chance.",
      "Μια διαδικασία κατανομής αναθέτει συνθήκες με βάση την τύχη.",
    ),
  },
  {
    id: "qualitative",
    label: text("Qualitative study", "Ποιοτική μελέτη"),
    description: text(
      "Interviews, observations, or texts are interpreted for meaning and context.",
      "Συνεντεύξεις, παρατηρήσεις ή κείμενα ερμηνεύονται ως προς το νόημα και το πλαίσιο.",
    ),
  },
  {
    id: "replication",
    label: text("Replication", "Επανάληψη"),
    description: text(
      "A prior analysis or finding is examined again under the same or varied conditions.",
      "Μια προηγούμενη ανάλυση ή εύρημα εξετάζεται ξανά υπό ίδιες ή διαφορετικές συνθήκες.",
    ),
  },
  {
    id: "systematic-review",
    label: text("Systematic review", "Συστηματική ανασκόπηση"),
    description: text(
      "Studies are found and appraised using an explicit, reproducible process.",
      "Οι μελέτες εντοπίζονται και αξιολογούνται με ρητή, αναπαραγώγιμη διαδικασία.",
    ),
  },
  {
    id: "meta-analysis",
    label: text("Meta-analysis", "Μετα-ανάλυση"),
    description: text(
      "Numerical results from multiple studies are combined under a stated model.",
      "Αριθμητικά αποτελέσματα από πολλές μελέτες συνδυάζονται με δηλωμένο μοντέλο.",
    ),
  },
  {
    id: "converging-multimethod",
    label: text(
      "Converging multimethod evidence",
      "Συγκλίνουσες πολυμεθοδολογικές ενδείξεις",
    ),
    description: text(
      "Different measures or methods point toward a related pattern.",
      "Διαφορετικές μετρήσεις ή μέθοδοι δείχνουν προς ένα συγγενές μοτίβο.",
    ),
  },
] as const;

export const pageCopy: Readonly<
  Record<EvidenceLadderLocale, EvidenceLadderPageCopy>
> = {
  en: {
    eyebrow: "Public learning · inference literacy",
    title: "Evidence Ladder",
    introduction:
      "Explore what a form of evidence can support for a particular kind of claim—and where its boundaries remain.",
    status: "Educational inference guide · no score · no truth detector",
    boundaryTitle:
      "This tool evaluates an evidence pattern, not a real-world claim",
    boundaryBody:
      "Selections produce a fixed teaching guide. They do not judge whether a specific claim is true, rank all research designs, or replace careful reading of the actual study, measurements, sample, and context.",
    selectorsTitle: "Choose a claim and an evidence type",
    selectorsHelp:
      "The same evidence can be useful for one question and insufficient for another. Change either selection to compare the logic.",
    claimLegend: "Claim type",
    evidenceLegend: "Evidence type",
    claimHint: "What kind of statement are you considering?",
    evidenceHint: "What kind of evidence is available?",
    resultTitle: "Evidence pattern guidance",
    resultIntro:
      "Compare what the claim requires with what the selected evidence can support. A requirement is not automatically met by selecting an evidence type.",
    selectedClaimLabel: "Claim",
    selectedEvidenceLabel: "Evidence",
    inferenceDimensionLabel: "Inference dimension",
    exampleTitle: "Fictional examples",
    exampleBody:
      "These examples are synthetic, non-clinical teaching cases. Loading one changes only the two selections on this page.",
    exampleButton: "Use this example",
    sectionLabels: {
      requirements: "What this claim requires",
      support: "What this evidence may support",
      cannotEstablish: "What it cannot establish alone",
      questions: "Questions to ask",
      commonOverclaim: "Common overclaim",
      strengthening: "What would strengthen the evidence",
      limitation: "Important limitation",
    },
    directoryLabel: "Public learning tool",
    directoryTitle: "Evidence Ladder",
    directoryBody:
      "Compare evidence with the claim being made. This is an educational inference guide, not a study-quality score or truth detector.",
    directoryLink: "Open Evidence Ladder",
  },
  el: {
    eyebrow: "Δημόσια μάθηση · κατανόηση συμπερασμάτων",
    title: "Σκάλα Τεκμηρίων",
    introduction:
      "Εξερευνήστε τι μπορεί να υποστηρίξει μια μορφή τεκμηρίου για ένα συγκεκριμένο είδος ισχυρισμού και ποια όρια παραμένουν.",
    status:
      "Εκπαιδευτικός οδηγός συμπερασμάτων · χωρίς βαθμολογία · χωρίς ανιχνευτή αλήθειας",
    boundaryTitle:
      "Το εργαλείο αξιολογεί ένα μοτίβο τεκμηρίων, όχι έναν πραγματικό ισχυρισμό",
    boundaryBody:
      "Οι επιλογές παράγουν έναν σταθερό εκπαιδευτικό οδηγό. Δεν κρίνουν αν ένας συγκεκριμένος ισχυρισμός είναι αληθής, δεν κατατάσσουν όλους τους ερευνητικούς σχεδιασμούς και δεν αντικαθιστούν την προσεκτική ανάγνωση της μελέτης, των μετρήσεων, του δείγματος και του πλαισίου.",
    selectorsTitle: "Επιλέξτε έναν ισχυρισμό και ένα είδος τεκμηρίου",
    selectorsHelp:
      "Το ίδιο τεκμήριο μπορεί να είναι χρήσιμο για μία ερώτηση και ανεπαρκές για μια άλλη. Αλλάξτε οποιαδήποτε επιλογή για να συγκρίνετε τη λογική.",
    claimLegend: "Είδος ισχυρισμού",
    evidenceLegend: "Είδος τεκμηρίου",
    claimHint: "Τι είδους δήλωση εξετάζετε;",
    evidenceHint: "Τι είδους τεκμήριο είναι διαθέσιμο;",
    resultTitle: "Οδηγός για το μοτίβο τεκμηρίων",
    resultIntro:
      "Συγκρίνετε τι απαιτεί ο ισχυρισμός με όσα μπορεί να υποστηρίξει το επιλεγμένο τεκμήριο. Η επιλογή ενός είδους τεκμηρίου δεν σημαίνει αυτόματα ότι πληρούται μια απαίτηση.",
    selectedClaimLabel: "Ισχυρισμός",
    selectedEvidenceLabel: "Τεκμήριο",
    inferenceDimensionLabel: "Διάσταση συμπεράσματος",
    exampleTitle: "Φανταστικά παραδείγματα",
    exampleBody:
      "Τα παραδείγματα είναι συνθετικές, μη κλινικές περιπτώσεις μάθησης. Η φόρτωση αλλάζει μόνο τις δύο επιλογές αυτής της σελίδας.",
    exampleButton: "Χρήση παραδείγματος",
    sectionLabels: {
      requirements: "Τι απαιτεί αυτός ο ισχυρισμός",
      support: "Τι μπορεί να υποστηρίξει αυτό το τεκμήριο",
      cannotEstablish: "Τι δεν μπορεί να εδραιώσει μόνο του",
      questions: "Ερωτήσεις που αξίζει να τεθούν",
      commonOverclaim: "Συνηθισμένη υπερερμηνεία",
      strengthening: "Τι θα ενίσχυε το τεκμήριο",
      limitation: "Σημαντικός περιορισμός",
    },
    directoryLabel: "Εργαλείο δημόσιας μάθησης",
    directoryTitle: "Σκάλα Τεκμηρίων",
    directoryBody:
      "Συνδέστε το τεκμήριο με τον ισχυρισμό που γίνεται. Είναι εκπαιδευτικός οδηγός συμπερασμάτων, όχι βαθμολογία ποιότητας μελέτης ή ανιχνευτής αλήθειας.",
    directoryLink: "Άνοιγμα Σκάλας Τεκμηρίων",
  },
};

const claimGuidance: Readonly<Record<ClaimType, ClaimGuidance>> = {
  description: {
    requirements: [
      item(
        "claim.description.requirement.1",
        "Clear definitions of what was observed, who observed it, and the setting and time of observation.",
        "Σαφείς ορισμοί του τι παρατηρήθηκε, ποιος το παρατήρησε και σε ποιο πλαίσιο και χρόνο.",
      ),
    ],
    questions: [
      item(
        "claim.description.question.1",
        "What exactly was measured or recorded, and what was left out?",
        "Τι ακριβώς μετρήθηκε ή καταγράφηκε και τι έμεινε εκτός;",
      ),
      item(
        "claim.description.question.2",
        "Could the description change across people, settings, or time?",
        "Θα μπορούσε η περιγραφή να αλλάζει ανάμεσα σε ανθρώπους, πλαίσια ή χρόνους;",
      ),
    ],
    strengthening: [
      item(
        "claim.description.strengthen.1",
        "Use clear operational definitions and repeat observations across relevant contexts.",
        "Χρησιμοποιήστε σαφείς λειτουργικούς ορισμούς και επαναλάβετε τις παρατηρήσεις σε σχετικά πλαίσια.",
      ),
      item(
        "claim.description.strengthen.2",
        "Compare accounts with other appropriate measures rather than assuming one measure is complete.",
        "Συγκρίνετε τις αναφορές με άλλες κατάλληλες μετρήσεις αντί να θεωρείτε ότι μία μέτρηση είναι πλήρης.",
      ),
    ],
  },
  prevalence: {
    requirements: [
      item(
        "claim.prevalence.requirement.1",
        "A defined population and time window, a valid sampling frame and denominator, and an assessment of coverage and non-response.",
        "Ορισμένος πληθυσμός και χρονικό διάστημα, έγκυρο πλαίσιο δειγματοληψίας και παρονομαστής, και αξιολόγηση της κάλυψης και της μη απόκρισης.",
      ),
    ],
    questions: [
      item(
        "claim.prevalence.question.1",
        "Who could have been included, who was included, and who did not respond?",
        "Ποιοι θα μπορούσαν να συμπεριληφθούν, ποιοι συμπεριλήφθηκαν και ποιοι δεν απάντησαν;",
      ),
      item(
        "claim.prevalence.question.2",
        "How were the experience, case, and time window defined?",
        "Πώς ορίστηκαν η εμπειρία, η περίπτωση και το χρονικό διάστημα;",
      ),
    ],
    strengthening: [
      item(
        "claim.prevalence.strengthen.1",
        "Use a defined target population, a defensible sampling frame, and transparent response accounting.",
        "Χρησιμοποιήστε ορισμένο πληθυσμό-στόχο, υπερασπίσιμο πλαίσιο δειγματοληψίας και διαφανή καταγραφή της απόκρισης.",
      ),
      item(
        "claim.prevalence.strengthen.2",
        "Repeat estimates across relevant groups and time periods.",
        "Επαναλάβετε τις εκτιμήσεις σε σχετικά υποσύνολα και χρονικές περιόδους.",
      ),
    ],
  },
  association: {
    requirements: [
      item(
        "claim.association.requirement.1",
        "Measurements of both variables across relevant observations, with uncertainty and possible confounding considered.",
        "Μετρήσεις και των δύο μεταβλητών σε σχετικές παρατηρήσεις, με εξέταση της αβεβαιότητας και πιθανών συγχυτικών παραγόντων.",
      ),
    ],
    questions: [
      item(
        "claim.association.question.1",
        "What confounders, selection processes, or measurement choices could explain the pattern?",
        "Ποιοι συγχυτικοί παράγοντες, διαδικασίες επιλογής ή επιλογές μέτρησης θα μπορούσαν να εξηγήσουν το μοτίβο;",
      ),
      item(
        "claim.association.question.2",
        "Was the association specified in advance, and is it consistent across reasonable analyses?",
        "Είχε η συσχέτιση καθοριστεί εκ των προτέρων και είναι συνεπής σε εύλογες αναλύσεις;",
      ),
    ],
    strengthening: [
      item(
        "claim.association.strengthen.1",
        "Use designs that clarify time order and address plausible confounding.",
        "Χρησιμοποιήστε σχεδιασμούς που αποσαφηνίζουν τη χρονική σειρά και αντιμετωπίζουν εύλογη σύγχυση.",
      ),
      item(
        "claim.association.strengthen.2",
        "Test the association with independent measures, samples, and analytic choices.",
        "Ελέγξτε τη συσχέτιση με ανεξάρτητες μετρήσεις, δείγματα και αναλυτικές επιλογές.",
      ),
    ],
  },
  prediction: {
    requirements: [
      item(
        "claim.prediction.requirement.1",
        "A defined outcome and intended setting, tested on held-out or future observations with calibration and prediction error reported.",
        "Ορισμένη έκβαση και πλαίσιο εφαρμογής, με έλεγχο σε δεδομένα που δεν χρησιμοποιήθηκαν στην ανάπτυξη ή σε μελλοντικές παρατηρήσεις, και αναφορά βαθμονόμησης και σφάλματος πρόβλεψης.",
      ),
    ],
    questions: [
      item(
        "claim.prediction.question.1",
        "Was performance tested out of sample, with leakage and calibration checked?",
        "Ελέγχθηκε η απόδοση εκτός δείγματος και εξετάστηκαν η διαρροή πληροφοριών και η βαθμονόμηση;",
      ),
      item(
        "claim.prediction.question.2",
        "Who bears more error, and how might the data or outcome change over time?",
        "Ποιος επωμίζεται περισσότερα σφάλματα και πώς μπορεί να αλλάξουν τα δεδομένα ή η έκβαση με τον χρόνο;",
      ),
    ],
    strengthening: [
      item(
        "claim.prediction.strengthen.1",
        "Use held-out or prospective tests, calibration, error analysis, and transparent model comparison.",
        "Χρησιμοποιήστε ελέγχους σε διαχωρισμένα ή προοπτικά δεδομένα, βαθμονόμηση, ανάλυση σφαλμάτων και διαφανή σύγκριση μοντέλων.",
      ),
      item(
        "claim.prediction.strengthen.2",
        "Evaluate performance across relevant groups, contexts, and later time periods.",
        "Αξιολογήστε την απόδοση σε σχετικά υποσύνολα, πλαίσια και μεταγενέστερες χρονικές περιόδους.",
      ),
    ],
  },
  "causal-effect": {
    requirements: [
      item(
        "claim.causal-effect.requirement.1",
        "A defined intervention or exposure contrast and a credible strategy for identifying its effect, including confounding, attrition and measurement assumptions.",
        "Ορισμένη σύγκριση παρέμβασης ή έκθεσης και αξιόπιστη στρατηγική ταυτοποίησης της επίδρασής της, με παραδοχές για συγχυτικούς παράγοντες, αποχωρήσεις και μέτρηση.",
      ),
    ],
    questions: [
      item(
        "claim.causal-effect.question.1",
        "How were allocation, adherence, attrition, co-interventions, and outcomes handled?",
        "Πώς αντιμετωπίστηκαν η κατανομή, η συμμόρφωση, οι αποχωρήσεις, οι συγχρονικές παρεμβάσεις και οι εκβάσεις;",
      ),
      item(
        "claim.causal-effect.question.2",
        "What assumptions connect this design to the causal contrast being claimed?",
        "Ποιες παραδοχές συνδέουν αυτόν τον σχεδιασμό με την αιτιώδη αντίθεση που υποστηρίζεται;",
      ),
    ],
    strengthening: [
      item(
        "claim.causal-effect.strengthen.1",
        "Pre-specify the contrast and outcome, report deviations and missingness, and test plausible alternatives.",
        "Καθορίστε εκ των προτέρων την αντίθεση και την έκβαση, αναφέρετε αποκλίσεις και ελλείψεις και ελέγξτε εύλογες εναλλακτικές.",
      ),
      item(
        "claim.causal-effect.strengthen.2",
        "Seek independent replications and evidence about transport to the intended setting.",
        "Αναζητήστε ανεξάρτητες επαναλήψεις και τεκμήρια για τη μεταφορά στο επιδιωκόμενο πλαίσιο.",
      ),
    ],
  },
  mechanism: {
    requirements: [
      item(
        "claim.mechanism.requirement.1",
        "A specific proposed process, appropriate timing and measures, and evidence that distinguishes it from competing causal explanations.",
        "Συγκεκριμένη προτεινόμενη διαδικασία, κατάλληλος χρονισμός και μετρήσεις, και τεκμήρια που τη διακρίνουν από ανταγωνιστικές αιτιώδεις εξηγήσεις.",
      ),
    ],
    questions: [
      item(
        "claim.mechanism.question.1",
        "Is the proposed intermediate measured at the right time and with a distinct method?",
        "Μετριέται ο προτεινόμενος ενδιάμεσος παράγοντας στον σωστό χρόνο και με διαφορετική μέθοδο;",
      ),
      item(
        "claim.mechanism.question.2",
        "What competing processes could produce the same observed pattern?",
        "Ποιες ανταγωνιστικές διαδικασίες θα μπορούσαν να παράγουν το ίδιο παρατηρούμενο μοτίβο;",
      ),
    ],
    strengthening: [
      item(
        "claim.mechanism.strengthen.1",
        "Combine temporal, behavioral, physiological, or other distinct measures with tests that can discriminate mechanisms.",
        "Συνδυάστε χρονικές, συμπεριφορικές, φυσιολογικές ή άλλες διακριτές μετρήσεις με ελέγχους που ξεχωρίζουν τους μηχανισμούς.",
      ),
      item(
        "claim.mechanism.strengthen.2",
        "Test interventions or perturbations that specifically change the proposed process.",
        "Ελέγξτε παρεμβάσεις ή διαταράξεις που αλλάζουν ειδικά την προτεινόμενη διαδικασία.",
      ),
    ],
  },
  generalization: {
    requirements: [
      item(
        "claim.generalization.requirement.1",
        "A defined destination population or context, evidence of relevant differences from the study, and justified assumptions about transfer.",
        "Ορισμένος πληθυσμός ή πλαίσιο εφαρμογής, τεκμήρια για τις σχετικές διαφορές από τη μελέτη και αιτιολογημένες παραδοχές μεταφοράς των ευρημάτων.",
      ),
    ],
    questions: [
      item(
        "claim.generalization.question.1",
        "Which population and context are the target, and how do they differ from the study?",
        "Ποιος είναι ο πληθυσμός και το πλαίσιο-στόχος και σε τι διαφέρουν από τη μελέτη;",
      ),
      item(
        "claim.generalization.question.2",
        "Were heterogeneity, interactions, and boundary conditions examined?",
        "Εξετάστηκαν η ετερογένεια, οι αλληλεπιδράσεις και οι οριακές συνθήκες;",
      ),
    ],
    strengthening: [
      item(
        "claim.generalization.strengthen.1",
        "Use samples and settings that match the target, or test transfer directly in the target context.",
        "Χρησιμοποιήστε δείγματα και πλαίσια που ταιριάζουν στον στόχο ή ελέγξτε άμεσα τη μεταφορά στο πλαίσιο-στόχο.",
      ),
      item(
        "claim.generalization.strengthen.2",
        "Repeat across independent sites, groups, measures, and time periods.",
        "Επαναλάβετε σε ανεξάρτητες τοποθεσίες, ομάδες, μετρήσεις και χρονικές περιόδους.",
      ),
    ],
  },
  "subjective-experience": {
    requirements: [
      item(
        "claim.subjective-experience.requirement.1",
        "Accounts suited to the experience being studied, with context, interpretation and the limits of access to another person's experience made explicit.",
        "Αναφορές κατάλληλες για τη μελετώμενη εμπειρία, με ρητό πλαίσιο, ερμηνεία και όρια πρόσβασης στην εμπειρία ενός άλλου ανθρώπου.",
      ),
    ],
    questions: [
      item(
        "claim.subjective-experience.question.1",
        "How did language, rapport, memory, expectations, and the setting shape the report?",
        "Πώς επηρέασαν τη μεταφορά η γλώσσα, η σχέση, η μνήμη, οι προσδοκίες και το πλαίσιο;",
      ),
      item(
        "claim.subjective-experience.question.2",
        "Whose experiences are missing, and what alternative interpretations remain?",
        "Ποιες εμπειρίες λείπουν και ποιες εναλλακτικές ερμηνείες παραμένουν;",
      ),
    ],
    strengthening: [
      item(
        "claim.subjective-experience.strengthen.1",
        "Make the interpretive process transparent and include varied perspectives and contexts.",
        "Κάντε διαφανή τη διαδικασία ερμηνείας και συμπεριλάβετε διαφορετικές οπτικές και πλαίσια.",
      ),
      item(
        "claim.subjective-experience.strengthen.2",
        "Where relevant, triangulate reports with behavioral, physiological, or other non-identical measures.",
        "Όπου είναι σχετικό, τριγωνοποιήστε τις αναφορές με συμπεριφορικές, φυσιολογικές ή άλλες μη ταυτόσημες μετρήσεις.",
      ),
    ],
  },
};

const evidenceGuidance: Readonly<Record<EvidenceType, Guidance>> = {
  testimony: {
    support: [
      item(
        "evidence.testimony.support.1",
        "A person's experience, observation, or reason for asking a question.",
        "Την εμπειρία, την παρατήρηση ή τον λόγο για τον οποίο ένα άτομο θέτει ένα ερώτημα.",
      ),
      item(
        "evidence.testimony.support.2",
        "Hypotheses that can be examined with more structured and diverse evidence.",
        "Υποθέσεις που μπορούν να εξεταστούν με πιο δομημένα και διαφορετικά τεκμήρια.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.testimony.cannot.1",
        "How often the same pattern occurs or whether it would occur for other people.",
        "Πόσο συχνά συμβαίνει το ίδιο μοτίβο ή αν θα συνέβαινε σε άλλους ανθρώπους.",
      ),
      item(
        "evidence.testimony.cannot.2",
        "That the reported change was caused by the named exposure or intervention.",
        "Ότι η αναφερόμενη αλλαγή προκλήθηκε από την ονομαζόμενη έκθεση ή παρέμβαση.",
      ),
    ],
    questions: [
      item(
        "evidence.testimony.question.1",
        "What recall, expectation, comparison, or selective-reporting processes could be involved?",
        "Ποιες διαδικασίες ανάκλησης, προσδοκίας, σύγκρισης ή επιλεκτικής αναφοράς μπορεί να εμπλέκονται;",
      ),
      item(
        "evidence.testimony.question.2",
        "What would count as a comparable observation from people with different experiences?",
        "Τι θα αποτελούσε συγκρίσιμη παρατήρηση από ανθρώπους με διαφορετικές εμπειρίες;",
      ),
    ],
    commonOverclaim: item(
      "evidence.testimony.overclaim",
      "A vivid personal account is treated as a population pattern or causal test.",
      "Μια ζωντανή προσωπική αναφορά αντιμετωπίζεται ως μοτίβο πληθυσμού ή αιτιώδης έλεγχος.",
    ),
    strengthening: [
      item(
        "evidence.testimony.strengthen.1",
        "Collect structured reports from multiple relevant perspectives with a clear comparison.",
        "Συλλέξτε δομημένες αναφορές από πολλές σχετικές οπτικές με σαφή σύγκριση.",
      ),
      item(
        "evidence.testimony.strengthen.2",
        "Add appropriate repeated, observational, experimental, or qualitative evidence for the claim.",
        "Προσθέστε κατάλληλα επαναλαμβανόμενα, παρατηρησιακά, πειραματικά ή ποιοτικά τεκμήρια για τον ισχυρισμό.",
      ),
    ],
    limitation: item(
      "evidence.testimony.limitation",
      "Anecdotes can be meaningful evidence about a person's experience while remaining limited for population, causal, or mechanism claims.",
      "Τα ανέκδοτα μπορεί να είναι σημαντικά τεκμήρια για την εμπειρία ενός ανθρώπου, αλλά περιορισμένα για ισχυρισμούς πληθυσμού, αιτιότητας ή μηχανισμού.",
    ),
  },
  "case-report": {
    support: [
      item(
        "evidence.case-report.support.1",
        "Detailed context, sequence, and variation in one case or a small case series.",
        "Λεπτομερές πλαίσιο, ακολουθία και διακύμανση σε μία περίπτωση ή μικρή σειρά περιστατικών.",
      ),
      item(
        "evidence.case-report.support.2",
        "Hypothesis generation about unusual patterns that merit systematic study.",
        "Δημιουργία υποθέσεων για ασυνήθιστα μοτίβα που αξίζουν συστηματική μελέτη.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.case-report.cannot.1",
        "Frequency, a counterfactual comparison, or a typical effect in a target population.",
        "Συχνότητα, αντιπαραβολή με το τι θα συνέβαινε διαφορετικά ή τυπική επίδραση σε πληθυσμό-στόχο.",
      ),
      item(
        "evidence.case-report.cannot.2",
        "That the described sequence was caused by the exposure rather than coincidence or another process.",
        "Ότι η περιγραφόμενη ακολουθία προκλήθηκε από την έκθεση και όχι από σύμπτωση ή άλλη διαδικασία.",
      ),
    ],
    questions: [
      item(
        "evidence.case-report.question.1",
        "How were cases found, and which details or unsuccessful cases are missing?",
        "Πώς εντοπίστηκαν τα περιστατικά και ποιες λεπτομέρειες ή ανεπιτυχείς περιπτώσεις λείπουν;",
      ),
      item(
        "evidence.case-report.question.2",
        "What comparison or alternative explanation would make the account more informative?",
        "Ποια σύγκριση ή εναλλακτική εξήγηση θα έκανε την αναφορά πιο ενημερωτική;",
      ),
    ],
    commonOverclaim: item(
      "evidence.case-report.overclaim",
      "A rare or memorable case is treated as a common or representative pattern.",
      "Ένα σπάνιο ή αξιομνημόνευτο περιστατικό αντιμετωπίζεται ως συχνό ή αντιπροσωπευτικό μοτίβο.",
    ),
    strengthening: [
      item(
        "evidence.case-report.strengthen.1",
        "Use a defined case series or cohort with transparent inclusion and follow-up.",
        "Χρησιμοποιήστε ορισμένη σειρά περιστατικών ή κοόρτη με διαφανή ένταξη και παρακολούθηση.",
      ),
      item(
        "evidence.case-report.strengthen.2",
        "Add a meaningful comparison group and repeat the observation independently.",
        "Προσθέστε ουσιαστική ομάδα σύγκρισης και επαναλάβετε την παρατήρηση ανεξάρτητα.",
      ),
    ],
    limitation: item(
      "evidence.case-report.limitation",
      "Case reports preserve detail but make selection, comparison, and population inference difficult.",
      "Οι αναφορές περιστατικών διατηρούν τη λεπτομέρεια, αλλά δυσκολεύουν την επιλογή, τη σύγκριση και το συμπέρασμα για πληθυσμούς.",
    ),
  },
  "cross-sectional": {
    support: [
      item(
        "evidence.cross-sectional.support.1",
        "A snapshot of measured states, experiences, or associations in the sampled group.",
        "Μια στιγμιαία εικόνα μετρημένων καταστάσεων, εμπειριών ή συσχετίσεων στην ομάδα του δείγματος.",
      ),
      item(
        "evidence.cross-sectional.support.2",
        "A population estimate when sampling, response, and definitions support that inference.",
        "Μια εκτίμηση πληθυσμού όταν η δειγματοληψία, η απόκριση και οι ορισμοί υποστηρίζουν αυτό το συμπέρασμα.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.cross-sectional.cannot.1",
        "Which variable came first or whether the association is causal.",
        "Ποια μεταβλητή προηγήθηκε ή αν η συσχέτιση είναι αιτιώδης.",
      ),
      item(
        "evidence.cross-sectional.cannot.2",
        "How the pattern changes over time or after an intervention.",
        "Πώς αλλάζει το μοτίβο με τον χρόνο ή μετά από μια παρέμβαση.",
      ),
    ],
    questions: [
      item(
        "evidence.cross-sectional.question.1",
        "Could selection, common measurement method, or reverse direction explain the association?",
        "Θα μπορούσαν η επιλογή, η κοινή μέθοδος μέτρησης ή η αντίστροφη κατεύθυνση να εξηγούν τη συσχέτιση;",
      ),
      item(
        "evidence.cross-sectional.question.2",
        "Does the sampling frame cover the population for which the estimate is being used?",
        "Καλύπτει το πλαίσιο δειγματοληψίας τον πληθυσμό για τον οποίο χρησιμοποιείται η εκτίμηση;",
      ),
    ],
    commonOverclaim: item(
      "evidence.cross-sectional.overclaim",
      "A cross-sectional association is narrated as a cause-and-effect pathway.",
      "Μια συγχρονική συσχέτιση αφηγείται ως σχέση αιτίας και αποτελέσματος.",
    ),
    strengthening: [
      item(
        "evidence.cross-sectional.strengthen.1",
        "Add repeated measurements, temporal ordering, and designs that address confounding.",
        "Προσθέστε επαναλαμβανόμενες μετρήσεις, χρονική σειρά και σχεδιασμούς που αντιμετωπίζουν τη σύγχυση.",
      ),
      item(
        "evidence.cross-sectional.strengthen.2",
        "Replicate in samples that match the intended population and use distinct measurement methods.",
        "Επαναλάβετε σε δείγματα που ταιριάζουν στον επιδιωκόμενο πληθυσμό και χρησιμοποιήστε διαφορετικές μεθόδους μέτρησης.",
      ),
    ],
    limitation: item(
      "evidence.cross-sectional.limitation",
      "A snapshot can show a pattern without showing its temporal order, development, or cause.",
      "Μια στιγμιαία εικόνα μπορεί να δείξει ένα μοτίβο χωρίς να δείξει τη χρονική σειρά, την εξέλιξη ή την αιτία του.",
    ),
  },
  "case-control": {
    support: [
      item(
        "evidence.case-control.support.1",
        "A comparison of earlier exposures between people selected with and without a defined outcome.",
        "Μια σύγκριση προηγούμενων εκθέσεων ανάμεσα σε ανθρώπους που επιλέχθηκαν με και χωρίς ορισμένη έκβαση.",
      ),
      item(
        "evidence.case-control.support.2",
        "Efficient investigation of uncommon outcomes or long time-to-outcome questions.",
        "Αποδοτική διερεύνηση ασυνήθιστων εκβάσεων ή ερωτήσεων με μεγάλο χρόνο έως την έκβαση.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.case-control.cannot.1",
        "Incidence or risk without the sampling and analysis assumptions needed for those quantities.",
        "Επίπτωση ή κίνδυνο χωρίς τις παραδοχές δειγματοληψίας και ανάλυσης που χρειάζονται για αυτά τα μεγέθη.",
      ),
      item(
        "evidence.case-control.cannot.2",
        "That the earlier exposure caused the outcome rather than reflecting bias or confounding.",
        "Ότι η προηγούμενη έκθεση προκάλεσε την έκβαση και όχι ότι αντανακλά μεροληψία ή σύγχυση.",
      ),
    ],
    questions: [
      item(
        "evidence.case-control.question.1",
        "Were controls drawn from the population that produced the cases?",
        "Προήλθαν οι μάρτυρες από τον πληθυσμό που παρήγαγε τις περιπτώσεις;",
      ),
      item(
        "evidence.case-control.question.2",
        "Could recall, selection, matching, or survivor bias affect the comparison?",
        "Θα μπορούσαν η ανάκληση, η επιλογή, η αντιστοίχιση ή η μεροληψία επιβίωσης να επηρεάζουν τη σύγκριση;",
      ),
    ],
    commonOverclaim: item(
      "evidence.case-control.overclaim",
      "An exposure odds comparison is described as a direct risk or causal effect.",
      "Μια σύγκριση πιθανοτήτων έκθεσης περιγράφεται ως άμεσος κίνδυνος ή αιτιώδης επίδραση.",
    ),
    strengthening: [
      item(
        "evidence.case-control.strengthen.1",
        "Justify case and control selection, exposure measurement, matching, and sensitivity analyses.",
        "Τεκμηριώστε την επιλογή περιπτώσεων και μαρτύρων, τη μέτρηση έκθεσης, την αντιστοίχιση και τις αναλύσεις ευαισθησίας.",
      ),
      item(
        "evidence.case-control.strengthen.2",
        "Compare with prospective cohort or other designs that reduce recall and selection concerns.",
        "Συγκρίνετε με προοπτική κοόρτη ή άλλους σχεδιασμούς που μειώνουν τις ανησυχίες για ανάκληση και επιλογή.",
      ),
    ],
    limitation: item(
      "evidence.case-control.limitation",
      "The design is efficient but its interpretation depends heavily on how cases, controls, and earlier exposures were selected and measured.",
      "Ο σχεδιασμός είναι αποδοτικός, αλλά η ερμηνεία του εξαρτάται έντονα από το πώς επιλέχθηκαν και μετρήθηκαν οι περιπτώσεις, οι μάρτυρες και οι προηγούμενες εκθέσεις.",
    ),
  },
  "longitudinal-cohort": {
    support: [
      item(
        "evidence.longitudinal-cohort.support.1",
        "Change, trajectories, and temporal ordering among the people who were followed.",
        "Αλλαγή, τροχιές και χρονική σειρά ανάμεσα στους ανθρώπους που παρακολουθήθηκαν.",
      ),
      item(
        "evidence.longitudinal-cohort.support.2",
        "Associations that are more informative about sequence than a single snapshot.",
        "Συσχετίσεις που είναι πιο ενημερωτικές για τη σειρά από ό,τι μια μοναδική στιγμιαία μέτρηση.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.longitudinal-cohort.cannot.1",
        "Causation merely because exposure was measured before the outcome.",
        "Αιτιότητα μόνο και μόνο επειδή η έκθεση μετρήθηκε πριν από την έκβαση.",
      ),
      item(
        "evidence.longitudinal-cohort.cannot.2",
        "A stable pattern when attrition, time-varying confounding, or changing measurement is substantial.",
        "Ένα σταθερό μοτίβο όταν οι αποχωρήσεις, η χρονικά μεταβαλλόμενη σύγχυση ή η αλλαγή μέτρησης είναι σημαντικές.",
      ),
    ],
    questions: [
      item(
        "evidence.longitudinal-cohort.question.1",
        "Who remained, who left, and did follow-up differ by exposure or outcome?",
        "Ποιοι παρέμειναν, ποιοι έφυγαν και διέφερε η παρακολούθηση ανά έκθεση ή έκβαση;",
      ),
      item(
        "evidence.longitudinal-cohort.question.2",
        "Were time-varying confounders and changes in measurement handled explicitly?",
        "Αντιμετωπίστηκαν ρητά οι χρονικά μεταβαλλόμενοι συγχυτικοί παράγοντες και οι αλλαγές στη μέτρηση;",
      ),
    ],
    commonOverclaim: item(
      "evidence.longitudinal-cohort.overclaim",
      "Because the exposure preceded the outcome, the exposure is declared the cause.",
      "Επειδή η έκθεση προηγήθηκε της έκβασης, δηλώνεται ότι η έκθεση είναι η αιτία.",
    ),
    strengthening: [
      item(
        "evidence.longitudinal-cohort.strengthen.1",
        "Use prespecified follow-up, transparent attrition reporting, repeated measures, and confounding strategies.",
        "Χρησιμοποιήστε προκαθορισμένη παρακολούθηση, διαφανή αναφορά αποχωρήσεων, επαναλαμβανόμενες μετρήσεις και στρατηγικές για τη σύγχυση.",
      ),
      item(
        "evidence.longitudinal-cohort.strengthen.2",
        "Add quasi-experimental or randomized evidence where a causal contrast is the question.",
        "Προσθέστε ημιπειραματικά ή τυχαιοποιημένα τεκμήρια όταν το ερώτημα αφορά αιτιώδη αντίθεση.",
      ),
    ],
    limitation: item(
      "evidence.longitudinal-cohort.limitation",
      "Following people improves temporal information but does not automatically remove confounding or selection over time.",
      "Η παρακολούθηση ανθρώπων βελτιώνει την πληροφορία για τον χρόνο, αλλά δεν αφαιρεί αυτόματα τη σύγχυση ή την επιλογή με τον χρόνο.",
    ),
  },
  "quasi-experimental": {
    support: [
      item(
        "evidence.quasi-experimental.support.1",
        "A causal interpretation that is compatible with a credible assignment or comparison assumption.",
        "Μια αιτιώδης ερμηνεία που είναι συμβατή με αξιόπιστη παραδοχή κατανομής ή σύγκρισης.",
      ),
      item(
        "evidence.quasi-experimental.support.2",
        "Effects of a naturally occurring rule, threshold, timing change, or policy in the studied context.",
        "Επιδράσεις ενός φυσικά προκύπτοντος κανόνα, κατωφλίου, χρονικής αλλαγής ή πολιτικής στο μελετώμενο πλαίσιο.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.quasi-experimental.cannot.1",
        "That the identifying assumption is true simply because the design has a comparison group.",
        "Ότι η παραδοχή ταυτοποίησης είναι αληθής απλώς επειδή ο σχεδιασμός έχει ομάδα σύγκρισης.",
      ),
      item(
        "evidence.quasi-experimental.cannot.2",
        "That the effect transfers beyond the rule, threshold, time, or population that generated the comparison.",
        "Ότι η επίδραση μεταφέρεται πέρα από τον κανόνα, το κατώφλι, τον χρόνο ή τον πληθυσμό που δημιούργησε τη σύγκριση.",
      ),
    ],
    questions: [
      item(
        "evidence.quasi-experimental.question.1",
        "What makes the comparison credible, and can sorting, anticipation, or another change break it?",
        "Τι κάνει τη σύγκριση αξιόπιστη και μπορούν η ταξινόμηση, η προσδοκία ή άλλη αλλαγή να την αποδυναμώσουν;",
      ),
      item(
        "evidence.quasi-experimental.question.2",
        "Do falsification tests, pre-trends, spillovers, and alternative specifications tell a consistent story?",
        "Δίνουν οι έλεγχοι διάψευσης, οι προ-τάσεις, οι διαχύσεις και οι εναλλακτικές προδιαγραφές συνεπή εικόνα;",
      ),
    ],
    commonOverclaim: item(
      "evidence.quasi-experimental.overclaim",
      "A natural change is treated as if it were random for every relevant feature.",
      "Μια φυσική αλλαγή αντιμετωπίζεται σαν να ήταν τυχαία για κάθε σχετικό χαρακτηριστικό.",
    ),
    strengthening: [
      item(
        "evidence.quasi-experimental.strengthen.1",
        "Make the identifying assumptions explicit and probe them with falsification and sensitivity checks.",
        "Κάντε ρητές τις παραδοχές ταυτοποίησης και εξετάστε τις με ελέγχους διάψευσης και ευαισθησίας.",
      ),
      item(
        "evidence.quasi-experimental.strengthen.2",
        "Replicate the contrast in other settings or with a complementary design.",
        "Επαναλάβετε την αντίθεση σε άλλα πλαίσια ή με συμπληρωματικό σχεδιασμό.",
      ),
    ],
    limitation: item(
      "evidence.quasi-experimental.limitation",
      "Its value depends on assumptions about the comparison; those assumptions must be argued and examined, not implied by the label.",
      "Η αξία του εξαρτάται από παραδοχές για τη σύγκριση· αυτές πρέπει να υποστηρίζονται και να εξετάζονται, όχι να υπονοούνται από την ονομασία.",
    ),
  },
  "randomized-experiment": {
    support: [
      item(
        "evidence.randomized-experiment.support.1",
        "A causal contrast for the assigned conditions when allocation, outcome measurement, follow-up, and analysis are credible.",
        "Μια αιτιώδης αντίθεση για τις κατανεμημένες συνθήκες όταν η κατανομή, η μέτρηση έκβασης, η παρακολούθηση και η ανάλυση είναι αξιόπιστες.",
      ),
      item(
        "evidence.randomized-experiment.support.2",
        "The effect of an assigned package or intervention in the studied participants and implementation context.",
        "Την επίδραση ενός κατανεμημένου πακέτου ή παρέμβασης στους συμμετέχοντες και στο πλαίσιο εφαρμογής της μελέτης.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.randomized-experiment.cannot.1",
        "That the observed effect is important, durable, mechanism-specific, or generalizable without evidence for those claims.",
        "Ότι η παρατηρούμενη επίδραση είναι σημαντική, διαρκής, ειδική για έναν μηχανισμό ή γενικεύσιμη χωρίς σχετικά τεκμήρια.",
      ),
      item(
        "evidence.randomized-experiment.cannot.2",
        "That randomization repairs high attrition, weak measurement, non-adherence, or a poorly defined outcome.",
        "Ότι η τυχαιοποίηση διορθώνει υψηλές αποχωρήσεις, αδύναμη μέτρηση, μη συμμόρφωση ή κακώς ορισμένη έκβαση.",
      ),
    ],
    questions: [
      item(
        "evidence.randomized-experiment.question.1",
        "How complete was follow-up, and do attrition or non-adherence differ by assigned condition?",
        "Πόσο πλήρης ήταν η παρακολούθηση και διαφέρουν οι αποχωρήσεις ή η μη συμμόρφωση ανά συνθήκη;",
      ),
      item(
        "evidence.randomized-experiment.question.2",
        "Was the outcome measured consistently, with the estimand and analysis specified before seeing results?",
        "Μετρήθηκε η έκβαση με συνέπεια, με το εκτιμώμενο μέγεθος και την ανάλυση καθορισμένα πριν από τα αποτελέσματα;",
      ),
    ],
    commonOverclaim: item(
      "evidence.randomized-experiment.overclaim",
      "Random assignment is treated as a guarantee that every conclusion from the trial is causal and general.",
      "Η τυχαιοποιημένη κατανομή αντιμετωπίζεται ως εγγύηση ότι κάθε συμπέρασμα της δοκιμής είναι αιτιώδες και γενικεύσιμο.",
    ),
    strengthening: [
      item(
        "evidence.randomized-experiment.strengthen.1",
        "Report the assigned-condition contrast, attrition, adherence, outcomes, and deviations transparently.",
        "Αναφέρετε με διαφάνεια την αντίθεση των κατανεμημένων συνθηκών, τις αποχωρήσεις, τη συμμόρφωση, τις εκβάσεις και τις αποκλίσεις.",
      ),
      item(
        "evidence.randomized-experiment.strengthen.2",
        "Use independent replications, implementation checks, and complementary evidence about mechanism and transfer.",
        "Χρησιμοποιήστε ανεξάρτητες επαναλήψεις, ελέγχους εφαρμογής και συμπληρωματικά τεκμήρια για τον μηχανισμό και τη μεταφορά.",
      ),
    ],
    limitation: item(
      "evidence.randomized-experiment.limitation",
      "Randomization addresses one source of confounding; it does not guarantee adequate measurement, complete follow-up, practical importance, mechanism, or generalization.",
      "Η τυχαιοποίηση αντιμετωπίζει μία πηγή σύγχυσης· δεν εγγυάται επαρκή μέτρηση, πλήρη παρακολούθηση, πρακτική σημασία, μηχανισμό ή γενίκευση.",
    ),
  },
  qualitative: {
    support: [
      item(
        "evidence.qualitative.support.1",
        "Meaning, language, context, variation, and process as participants or observers describe them.",
        "Νόημα, γλώσσα, πλαίσιο, διακύμανση και διαδικασία όπως τα περιγράφουν οι συμμετέχοντες ή οι παρατηρητές.",
      ),
      item(
        "evidence.qualitative.support.2",
        "Concepts and questions that may be missed by fixed response options or a single numerical measure.",
        "Έννοιες και ερωτήματα που μπορεί να χαθούν από προκαθορισμένες απαντήσεις ή μία μόνο αριθμητική μέτρηση.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.qualitative.cannot.1",
        "How prevalent a theme is in a population unless the sampling and analysis support that estimate.",
        "Πόσο διαδεδομένο είναι ένα θέμα σε έναν πληθυσμό εκτός αν η δειγματοληψία και η ανάλυση υποστηρίζουν αυτή την εκτίμηση.",
      ),
      item(
        "evidence.qualitative.cannot.2",
        "A causal effect or a single objective interpretation of an experience by itself.",
        "Μια αιτιώδη επίδραση ή μία μοναδική αντικειμενική ερμηνεία μιας εμπειρίας από μόνο του.",
      ),
    ],
    questions: [
      item(
        "evidence.qualitative.question.1",
        "How were participants, sites, interviewers, observations, coding, and reflexivity handled?",
        "Πώς αντιμετωπίστηκαν οι συμμετέχοντες, οι τόποι, οι ερευνητές, οι παρατηρήσεις, η κωδικοποίηση και η αναστοχαστικότητα;",
      ),
      item(
        "evidence.qualitative.question.2",
        "Are disconfirming cases, analytic decisions, and the limits of the sample visible?",
        "Είναι ορατές οι αντίθετες περιπτώσεις, οι αναλυτικές αποφάσεις και τα όρια του δείγματος;",
      ),
    ],
    commonOverclaim: item(
      "evidence.qualitative.overclaim",
      "Rich accounts are dismissed as inferior—or, in the opposite direction, one theme is treated as a population estimate.",
      "Οι πλούσιες αναφορές απορρίπτονται ως κατώτερες—ή, αντίστροφα, ένα θέμα αντιμετωπίζεται ως εκτίμηση πληθυσμού.",
    ),
    strengthening: [
      item(
        "evidence.qualitative.strengthen.1",
        "Make sampling, analytic decisions, reflexivity, negative cases, and supporting excerpts transparent.",
        "Κάντε διαφανείς τη δειγματοληψία, τις αναλυτικές αποφάσεις, την αναστοχαστικότητα, τις αρνητικές περιπτώσεις και τα υποστηρικτικά αποσπάσματα.",
      ),
      item(
        "evidence.qualitative.strengthen.2",
        "Triangulate with other qualitative perspectives or complementary, non-identical methods when the claim needs them.",
        "Τριγωνοποιήστε με άλλες ποιοτικές οπτικές ή συμπληρωματικές, μη ταυτόσημες μεθόδους όταν το χρειάζεται ο ισχυρισμός.",
      ),
    ],
    limitation: item(
      "evidence.qualitative.limitation",
      "Qualitative evidence can be well suited to meaning and process; its value should be judged against the question, not a universal hierarchy.",
      "Τα ποιοτικά τεκμήρια μπορεί να είναι κατάλληλα για το νόημα και τη διαδικασία· η αξία τους κρίνεται σε σχέση με την ερώτηση, όχι με μια καθολική ιεραρχία.",
    ),
  },
  replication: {
    support: [
      item(
        "evidence.replication.support.1",
        "Whether a reported pattern recurs under the attempted conditions and measurements.",
        "Αν ένα αναφερόμενο μοτίβο επαναλαμβάνεται υπό τις δοκιμασμένες συνθήκες και μετρήσεις.",
      ),
      item(
        "evidence.replication.support.2",
        "Information about which features are stable, variable, or sensitive to context.",
        "Πληροφορίες για το ποια χαρακτηριστικά είναι σταθερά, μεταβλητά ή ευαίσθητα στο πλαίσιο.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.replication.cannot.1",
        "That a replicated pattern is true in every context or free from shared bias.",
        "Ότι ένα επαναληφθέν μοτίβο ισχύει σε κάθε πλαίσιο ή είναι απαλλαγμένο από κοινή μεροληψία.",
      ),
      item(
        "evidence.replication.cannot.2",
        "That a non-replication alone identifies the exact reason for the difference.",
        "Ότι μια μη επανάληψη από μόνη της εντοπίζει τον ακριβή λόγο της διαφοράς.",
      ),
    ],
    questions: [
      item(
        "evidence.replication.question.1",
        "Was the replication independent, sufficiently informative, and faithful to the relevant design?",
        "Ήταν η επανάληψη ανεξάρτητη, αρκετά ενημερωτική και πιστή στον σχετικό σχεδιασμό;",
      ),
      item(
        "evidence.replication.question.2",
        "Were measurement, sample, context, and analysis changed in ways that could alter the result?",
        "Άλλαξαν η μέτρηση, το δείγμα, το πλαίσιο ή η ανάλυση με τρόπους που θα μπορούσαν να αλλάξουν το αποτέλεσμα;",
      ),
    ],
    commonOverclaim: item(
      "evidence.replication.overclaim",
      "Replication is treated as a guarantee of truth rather than evidence about recurrence under conditions.",
      "Η επανάληψη αντιμετωπίζεται ως εγγύηση αλήθειας και όχι ως τεκμήριο επανεμφάνισης υπό συνθήκες.",
    ),
    strengthening: [
      item(
        "evidence.replication.strengthen.1",
        "Use several independent replications that vary the contexts that matter for the claim.",
        "Χρησιμοποιήστε αρκετές ανεξάρτητες επαναλήψεις που μεταβάλλουν τα πλαίσια που έχουν σημασία για τον ισχυρισμό.",
      ),
      item(
        "evidence.replication.strengthen.2",
        "Publish protocols, deviations, null findings, and measurement details so recurrence can be interpreted.",
        "Δημοσιεύστε πρωτόκολλα, αποκλίσεις, μηδενικά ευρήματα και λεπτομέρειες μέτρησης ώστε να ερμηνεύεται η επανεμφάνιση.",
      ),
    ],
    limitation: item(
      "evidence.replication.limitation",
      "Replication tests recurrence, not every part of a claim; shared methods can also share blind spots.",
      "Η επανάληψη ελέγχει την επανεμφάνιση και όχι κάθε μέρος ενός ισχυρισμού· κοινές μέθοδοι μπορεί να έχουν και κοινά τυφλά σημεία.",
    ),
  },
  "systematic-review": {
    support: [
      item(
        "evidence.systematic-review.support.1",
        "A structured map of what has been studied, how studies differ, and where evidence is missing.",
        "Έναν δομημένο χάρτη του τι έχει μελετηθεί, πώς διαφέρουν οι μελέτες και πού λείπουν τεκμήρια.",
      ),
      item(
        "evidence.systematic-review.support.2",
        "A critical synthesis when the search, selection, appraisal, and interpretation are explicit.",
        "Μια κριτική σύνθεση όταν η αναζήτηση, η επιλογή, η αξιολόγηση και η ερμηνεία είναι ρητές.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.systematic-review.cannot.1",
        "That the included studies are unbiased, comparable, or sufficiently relevant just because the process was systematic.",
        "Ότι οι συμπεριληφθείσες μελέτες είναι αμερόληπτες, συγκρίσιμες ή αρκετά σχετικές μόνο επειδή η διαδικασία ήταν συστηματική.",
      ),
      item(
        "evidence.systematic-review.cannot.2",
        "A causal or population conclusion when the underlying studies do not support that inference.",
        "Ένα αιτιώδες ή πληθυσμιακό συμπέρασμα όταν οι υποκείμενες μελέτες δεν υποστηρίζουν αυτό το συμπέρασμα.",
      ),
    ],
    questions: [
      item(
        "evidence.systematic-review.question.1",
        "Was the protocol explicit, the search sufficiently broad, and the inclusion process reproducible?",
        "Ήταν ρητό το πρωτόκολλο, αρκετά ευρεία η αναζήτηση και αναπαραγώγιμη η διαδικασία ένταξης;",
      ),
      item(
        "evidence.systematic-review.question.2",
        "How were study quality, missing results, heterogeneity, and dependence handled?",
        "Πώς αντιμετωπίστηκαν η ποιότητα των μελετών, τα ελλείποντα αποτελέσματα, η ετερογένεια και η εξάρτηση;",
      ),
    ],
    commonOverclaim: item(
      "evidence.systematic-review.overclaim",
      "The word systematic is used as if it removes bias from the included evidence.",
      "Η λέξη συστηματική χρησιμοποιείται σαν να αφαιρεί τη μεροληψία από τα συμπεριληφθέντα τεκμήρια.",
    ),
    strengthening: [
      item(
        "evidence.systematic-review.strengthen.1",
        "Register the protocol, document the search and exclusions, and appraise risk of bias study by study.",
        "Καταχωρίστε το πρωτόκολλο, τεκμηριώστε την αναζήτηση και τους αποκλεισμούς και αξιολογήστε τον κίνδυνο μεροληψίας ανά μελέτη.",
      ),
      item(
        "evidence.systematic-review.strengthen.2",
        "Interpret consistency alongside study quality, heterogeneity, and evidence gaps.",
        "Ερμηνεύστε τη συνέπεια μαζί με την ποιότητα των μελετών, την ετερογένεια και τα κενά τεκμηρίων.",
      ),
    ],
    limitation: item(
      "evidence.systematic-review.limitation",
      "A review inherits the scope, measurements, bias, and gaps of the studies it can find and include.",
      "Μια ανασκόπηση κληρονομεί το πεδίο, τις μετρήσεις, τη μεροληψία και τα κενά των μελετών που μπορεί να βρει και να συμπεριλάβει.",
    ),
  },
  "meta-analysis": {
    support: [
      item(
        "evidence.meta-analysis.support.1",
        "A model-based summary of results and their precision across the included studies.",
        "Μια σύνοψη βάσει μοντέλου των αποτελεσμάτων και της ακρίβειάς τους στις συμπεριληφθείσες μελέτες.",
      ),
      item(
        "evidence.meta-analysis.support.2",
        "Information about consistency, heterogeneity, and how conclusions change under reasonable analyses.",
        "Πληροφορίες για τη συνέπεια, την ετερογένεια και το πώς αλλάζουν τα συμπεράσματα σε εύλογες αναλύσεις.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.meta-analysis.cannot.1",
        "That combining studies removes publication bias, poor measurement, confounding, or selective reporting.",
        "Ότι ο συνδυασμός μελετών αφαιρεί τη μεροληψία δημοσίευσης, την κακή μέτρηση, τη σύγχυση ή την επιλεκτική αναφορά.",
      ),
      item(
        "evidence.meta-analysis.cannot.2",
        "A causal conclusion or a meaningful average when the studies estimate different questions or populations.",
        "Ένα αιτιώδες συμπέρασμα ή έναν ουσιαστικό μέσο όρο όταν οι μελέτες εκτιμούν διαφορετικά ερωτήματα ή πληθυσμούς.",
      ),
    ],
    questions: [
      item(
        "evidence.meta-analysis.question.1",
        "How similar are the studies, and what explains heterogeneity in design, measurement, and context?",
        "Πόσο παρόμοιες είναι οι μελέτες και τι εξηγεί την ετερογένεια στον σχεδιασμό, τη μέτρηση και το πλαίσιο;",
      ),
      item(
        "evidence.meta-analysis.question.2",
        "Could small-study effects, publication bias, dependent samples, or outcome choices shift the summary?",
        "Θα μπορούσαν τα φαινόμενα μικρών μελετών, η μεροληψία δημοσίευσης, τα εξαρτημένα δείγματα ή οι επιλογές εκβάσεων να αλλάζουν τη σύνοψη;",
      ),
    ],
    commonOverclaim: item(
      "evidence.meta-analysis.overclaim",
      "A pooled number is treated as reliable simply because it combines many studies.",
      "Ένας συγκεντρωτικός αριθμός αντιμετωπίζεται ως αξιόπιστος απλώς επειδή συνδυάζει πολλές μελέτες.",
    ),
    strengthening: [
      item(
        "evidence.meta-analysis.strengthen.1",
        "Use a transparent protocol, quality-sensitive analyses, heterogeneity exploration, and publication-bias checks.",
        "Χρησιμοποιήστε διαφανές πρωτόκολλο, αναλύσεις ευαίσθητες στην ποιότητα, διερεύνηση ετερογένειας και ελέγχους μεροληψίας δημοσίευσης.",
      ),
      item(
        "evidence.meta-analysis.strengthen.2",
        "Give more weight to well-measured, relevant, independently replicated evidence rather than study count alone.",
        "Δώστε περισσότερο βάρος σε καλά μετρημένα, σχετικά και ανεξάρτητα επαναληφθέντα τεκμήρια και όχι μόνο στον αριθμό μελετών.",
      ),
    ],
    limitation: item(
      "evidence.meta-analysis.limitation",
      "A meta-analysis can increase precision around a biased or mismatched set of studies; aggregation does not remove those problems.",
      "Μια μετα-ανάλυση μπορεί να αυξήσει την ακρίβεια γύρω από ένα μεροληπτικό ή ασύμβατο σύνολο μελετών· η συνάθροιση δεν αφαιρεί αυτά τα προβλήματα.",
    ),
  },
  "converging-multimethod": {
    support: [
      item(
        "evidence.converging-multimethod.support.1",
        "A pattern that is compatible across methods with different measurement strengths and blind spots.",
        "Ένα μοτίβο που είναι συμβατό ανάμεσα σε μεθόδους με διαφορετικά πλεονεκτήματα και τυφλά σημεία μέτρησης.",
      ),
      item(
        "evidence.converging-multimethod.support.2",
        "A more detailed account of which parts of an inference are consistent and which remain uncertain.",
        "Μια πιο λεπτομερής εικόνα για το ποια μέρη ενός συμπεράσματος είναι συνεπή και ποια παραμένουν αβέβαια.",
      ),
    ],
    cannotEstablish: [
      item(
        "evidence.converging-multimethod.cannot.1",
        "That convergence eliminates uncertainty, shared bias, measurement error, or alternative explanations.",
        "Ότι η σύγκλιση εξαλείφει την αβεβαιότητα, την κοινή μεροληψία, το σφάλμα μέτρησης ή τις εναλλακτικές εξηγήσεις.",
      ),
      item(
        "evidence.converging-multimethod.cannot.2",
        "Causation or generalization unless the methods and samples support those specific inferences.",
        "Αιτιότητα ή γενίκευση αν οι μέθοδοι και τα δείγματα δεν υποστηρίζουν αυτά τα συγκεκριμένα συμπεράσματα.",
      ),
    ],
    questions: [
      item(
        "evidence.converging-multimethod.question.1",
        "Are the methods genuinely distinct, and could they share the same source of bias?",
        "Είναι οι μέθοδοι πραγματικά διακριτές και θα μπορούσαν να μοιράζονται την ίδια πηγή μεροληψίας;",
      ),
      item(
        "evidence.converging-multimethod.question.2",
        "What do disagreements between methods reveal about construct, timing, or measurement limits?",
        "Τι αποκαλύπτουν οι διαφωνίες μεταξύ μεθόδων για την έννοια, τον χρόνο ή τα όρια μέτρησης;",
      ),
    ],
    commonOverclaim: item(
      "evidence.converging-multimethod.overclaim",
      "Agreement across measures is treated as if it eliminates all uncertainty.",
      "Η συμφωνία ανάμεσα σε μετρήσεις αντιμετωπίζεται σαν να εξαλείφει κάθε αβεβαιότητα.",
    ),
    strengthening: [
      item(
        "evidence.converging-multimethod.strengthen.1",
        "Pre-specify how methods will be interpreted together and report convergence and disagreement alike.",
        "Καθορίστε εκ των προτέρων πώς θα ερμηνευτούν μαζί οι μέθοδοι και αναφέρετε τόσο τη σύγκλιση όσο και τη διαφωνία.",
      ),
      item(
        "evidence.converging-multimethod.strengthen.2",
        "Add independent samples, targeted manipulations, and replications that challenge the proposed inference.",
        "Προσθέστε ανεξάρτητα δείγματα, στοχευμένες παρεμβάσεις και επαναλήψεις που δοκιμάζουν το προτεινόμενο συμπέρασμα.",
      ),
    ],
    limitation: item(
      "evidence.converging-multimethod.limitation",
      "Convergence narrows some alternatives but never makes a claim independent of its measures, assumptions, and contexts.",
      "Η σύγκλιση περιορίζει ορισμένες εναλλακτικές, αλλά δεν κάνει έναν ισχυρισμό ανεξάρτητο από τις μετρήσεις, τις παραδοχές και τα πλαίσια.",
    ),
  },
};

export type GuidancePatch = Readonly<Partial<Guidance>>;

export const guidanceOverrides: Readonly<
  Partial<Record<ClaimType, Partial<Record<EvidenceType, GuidancePatch>>>>
> = {
  association: {
    "cross-sectional": {
      limitation: item(
        "pair.association.cross-sectional.limitation",
        "Both variables are measured in the same time window, so direction and confounding remain especially open questions.",
        "Και οι δύο μεταβλητές μετρώνται στο ίδιο χρονικό διάστημα, οπότε η κατεύθυνση και η σύγχυση παραμένουν ιδιαίτερα ανοιχτά ερωτήματα.",
      ),
    },
  },
  "causal-effect": {
    "randomized-experiment": {
      support: [
        item(
          "pair.causal-effect.randomized-experiment.support.1",
          "When attrition and outcome measurement are credible, random allocation can identify the assigned-condition contrast for the studied setting.",
          "Όταν οι αποχωρήσεις και η μέτρηση έκβασης είναι αξιόπιστες, η τυχαία κατανομή μπορεί να ταυτοποιήσει την αντίθεση των κατανεμημένων συνθηκών στο μελετώμενο πλαίσιο.",
        ),
      ],
      limitation: item(
        "pair.causal-effect.randomized-experiment.limitation",
        "High attrition can make the observed completer comparison differ from the intended randomized contrast; randomization does not repair that on its own.",
        "Οι υψηλές αποχωρήσεις μπορεί να κάνουν τη σύγκριση όσων ολοκλήρωσαν διαφορετική από την επιδιωκόμενη τυχαιοποιημένη αντίθεση· η τυχαιοποίηση δεν το διορθώνει μόνη της.",
      ),
    },
    "meta-analysis": {
      support: [
        item(
          "pair.causal-effect.meta-analysis.support.1",
          "A conditional synthesis of causal contrasts, only to the extent that the included studies estimate comparable effects with acceptable bias.",
          "Μια υπό όρους σύνθεση αιτιωδών αντιθέσεων, μόνο στον βαθμό που οι συμπεριληφθείσες μελέτες εκτιμούν συγκρίσιμες επιδράσεις με αποδεκτή μεροληψία.",
        ),
      ],
      limitation: item(
        "pair.causal-effect.meta-analysis.limitation",
        "Pooling inconsistent low-quality studies can give a precise-looking summary without resolving their bias, measurement, or design problems.",
        "Η συνάθροιση ασυνεπών μελετών χαμηλής ποιότητας μπορεί να δώσει σύνοψη που φαίνεται ακριβής χωρίς να λύνει τα προβλήματα μεροληψίας, μέτρησης ή σχεδιασμού.",
      ),
    },
  },
  "subjective-experience": {
    qualitative: {
      support: [
        item(
          "pair.subjective-experience.qualitative.support.1",
          "A context-rich account of how an unusual experience is described and understood by the people who report it.",
          "Μια πλούσια σε πλαίσιο εικόνα του πώς μια ασυνήθιστη εμπειρία περιγράφεται και κατανοείται από τους ανθρώπους που την αναφέρουν.",
        ),
      ],
      strengthening: [
        item(
          "pair.subjective-experience.qualitative.strengthen.1",
          "Invite independent qualitative interpretations and, where appropriate, compare the account with behavioral or physiological observations without treating them as interchangeable.",
          "Ζητήστε ανεξάρτητες ποιοτικές ερμηνείες και, όπου είναι κατάλληλο, συγκρίνετε την αναφορά με συμπεριφορικές ή φυσιολογικές παρατηρήσεις χωρίς να τις θεωρείτε εναλλάξιμες.",
        ),
      ],
    },
  },
  mechanism: {
    "converging-multimethod": {
      support: [
        item(
          "pair.mechanism.converging-multimethod.support.1",
          "Behavioral, physiological, and self-report measures can jointly constrain a mechanism story when their limitations and timing are explicit.",
          "Συμπεριφορικές, φυσιολογικές και αυτοαναφορικές μετρήσεις μπορούν μαζί να περιορίσουν μια αφήγηση μηχανισμού όταν τα όρια και ο χρόνος τους είναι ρητά.",
        ),
      ],
      limitation: item(
        "pair.mechanism.converging-multimethod.limitation",
        "Convergence across behavioral, physiological, and self-report measures is informative but can still reflect shared context, expectancy, or a different common cause.",
        "Η σύγκλιση ανάμεσα σε συμπεριφορικές, φυσιολογικές και αυτοαναφορικές μετρήσεις είναι ενημερωτική, αλλά μπορεί ακόμη να αντανακλά κοινό πλαίσιο, προσδοκία ή διαφορετική κοινή αιτία.",
      ),
    },
  },
};

export function getClaimTypeDefinition(id: ClaimType): ClaimTypeDefinition {
  const definition = claimTypeDefinitions.find(
    (candidate) => candidate.id === id,
  );
  if (!definition) throw new Error(`Unknown evidence-ladder claim type: ${id}`);
  return definition;
}

export function getEvidenceTypeDefinition(
  id: EvidenceType,
): EvidenceTypeDefinition {
  const definition = evidenceTypeDefinitions.find(
    (candidate) => candidate.id === id,
  );
  if (!definition)
    throw new Error(`Unknown evidence-ladder evidence type: ${id}`);
  return definition;
}

export function getPageCopy(
  locale: EvidenceLadderLocale,
): EvidenceLadderPageCopy {
  return pageCopy[locale];
}

export { claimGuidance, evidenceGuidance };
