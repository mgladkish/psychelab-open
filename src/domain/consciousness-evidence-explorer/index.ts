export const consciousnessEvidenceExplorerLocales = ["en", "el"] as const;
export type ConsciousnessEvidenceExplorerLocale =
  (typeof consciousnessEvidenceExplorerLocales)[number];

export type LocalizedText = Readonly<{ en: string; el: string }>;

export const consciousnessEvidenceFamilyIds = [
  "subjective-report",
  "no-report-proxy",
  "task-command-following",
  "perturbational-complexity",
] as const;
export type ConsciousnessEvidenceFamilyId =
  (typeof consciousnessEvidenceFamilyIds)[number];

export const consciousnessEvidenceSourceIds = [
  "sandberg-et-al-2010",
  "fraessle-et-al-2014",
  "owen-et-al-2006",
  "bodien-et-al-2024",
  "casali-et-al-2013",
] as const;
export type ConsciousnessEvidenceSourceId =
  (typeof consciousnessEvidenceSourceIds)[number];

export type LocalizedItem = Readonly<{
  id: string;
  text: LocalizedText;
}>;

export type ConsciousnessEvidenceSource = Readonly<{
  id: ConsciousnessEvidenceSourceId;
  authors: string;
  title: string;
  venue: string;
  year: number;
  doi: string;
  scopeNote: LocalizedText;
}>;

export type ConsciousnessEvidenceFamily = Readonly<{
  id: ConsciousnessEvidenceFamilyId;
  title: LocalizedText;
  summary: LocalizedText;
  population: LocalizedText;
  signal: LocalizedText;
  directSupport: readonly LocalizedItem[];
  requirements: readonly LocalizedItem[];
  limitations: readonly LocalizedItem[];
  cannotConclude: readonly LocalizedItem[];
  sourceIds: readonly ConsciousnessEvidenceSourceId[];
}>;

export type ResolvedConsciousnessEvidenceFamily = Readonly<{
  id: string;
  family: ConsciousnessEvidenceFamily;
  sources: readonly ConsciousnessEvidenceSource[];
}>;

export const consciousnessEvidenceTopologyStepIds = [
  "population",
  "paradigm",
  "signal",
  "support",
  "assumptions",
  "stopping-point",
] as const;
export type ConsciousnessEvidenceTopologyStepId =
  (typeof consciousnessEvidenceTopologyStepIds)[number];

export const consciousnessEvidenceTopologyEdgeIds = [
  "population-to-paradigm",
  "paradigm-to-signal",
  "signal-to-support",
  "support-to-assumptions",
  "assumptions-to-stopping-point",
] as const;
export type ConsciousnessEvidenceTopologyEdgeId =
  (typeof consciousnessEvidenceTopologyEdgeIds)[number];

export type ConsciousnessEvidenceTopologyStep = Readonly<{
  id: ConsciousnessEvidenceTopologyStepId;
  items: readonly LocalizedItem[];
  boundaryItems: readonly LocalizedItem[];
  sourceIds: readonly ConsciousnessEvidenceSourceId[];
}>;

export type ConsciousnessEvidenceTopologyEdge = Readonly<{
  id: ConsciousnessEvidenceTopologyEdgeId;
  from: ConsciousnessEvidenceTopologyStepId;
  to: ConsciousnessEvidenceTopologyStepId;
  assumption: LocalizedText;
  sourceIds: readonly ConsciousnessEvidenceSourceId[];
}>;

export type ResolvedConsciousnessEvidenceTopology = Readonly<{
  id: string;
  family: ConsciousnessEvidenceFamily;
  sources: readonly ConsciousnessEvidenceSource[];
  steps: readonly ConsciousnessEvidenceTopologyStep[];
  edges: readonly ConsciousnessEvidenceTopologyEdge[];
}>;

export type ResolvedConsciousnessEvidenceComparison = Readonly<{
  id: string;
  left: ResolvedConsciousnessEvidenceTopology;
  right: ResolvedConsciousnessEvidenceTopology;
}>;

export type ConsciousnessEvidenceExplorerPageCopy = Readonly<{
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  examplesTitle: string;
  examplesBody: string;
  exampleButton: string;
  leftFamilyLabel: string;
  rightFamilyLabel: string;
  distinctFamiliesNote: string;
  topologyMicroLabel: string;
  topologyTitle: string;
  topologyIntro: string;
  topologyBoundary: string;
  topologyStepLabels: Readonly<
    Record<ConsciousnessEvidenceTopologyStepId, string>
  >;
  inspectEdgeLabel: string;
  dependencyTitle: string;
  limitationsWithinStopLabel: string;
  cannotConcludeWithinStopLabel: string;
  nonVisualTitle: string;
  nonVisualIntro: string;
  comparisonCaption: string;
  sourceLinkLabel: string;
  evidenceRecordMicroLabel: string;
  evidenceRecordTitle: string;
  evidenceRecordNote: string;
  populationLabel: string;
  signalLabel: string;
  comparisonTitle: string;
  comparisonIntro: string;
  selectedFamilyLabel: string;
  sourceCountLabel: string;
  directSupportTitle: string;
  requirementsTitle: string;
  limitationsTitle: string;
  cannotConcludeTitle: string;
  sourcesMicroLabel: string;
  sourcesTitle: string;
  sourcesBody: string;
  sourceScopeLabel: string;
  privacyBody: string;
  directoryLink: string;
}>;

export const consciousnessEvidenceSources = Object.freeze([
  {
    id: "sandberg-et-al-2010",
    authors:
      "Kristian Sandberg, Bert Timmermans, Morten Overgaard, Axel Cleeremans",
    title: "Measuring consciousness: Is one measure better than the other?",
    venue: "Consciousness and Cognition 19",
    year: 2010,
    doi: "10.1016/j.concog.2009.12.013",
    scopeNote: {
      en: "Compares three awareness-report procedures in one masked visual-identification task; it does not validate a universal consciousness scale.",
      el: "Συγκρίνει τρεις διαδικασίες αναφοράς επίγνωσης σε μία εργασία οπτικής αναγνώρισης με απόκρυψη· δεν επικυρώνει καθολική κλίμακα συνείδησης.",
    },
  },
  {
    id: "fraessle-et-al-2014",
    authors: "Stefan Frässle et al.",
    title:
      "Binocular rivalry: Frontal activity relates to introspection and action but not to perception",
    venue: "Journal of Neuroscience 34",
    year: 2014,
    doi: "10.1523/JNEUROSCI.4403-13.2014",
    scopeNote: {
      en: "Tests objective proxies for perceptual alternations during binocular rivalry and separates passive viewing from active report; it does not remove every cognitive confound.",
      el: "Ελέγχει αντικειμενικούς δείκτες αντιληπτικών εναλλαγών στη διοφθάλμια αντιπαλότητα και διαχωρίζει την παθητική θέαση από την ενεργή αναφορά· δεν αφαιρεί κάθε γνωστικό συγχυτικό παράγοντα.",
    },
  },
  {
    id: "owen-et-al-2006",
    authors: "Adrian M. Owen et al.",
    title: "Detecting awareness in the vegetative state",
    venue: "Science 313",
    year: 2006,
    doi: "10.1126/science.1130197",
    scopeNote: {
      en: "Reports task-linked fMRI imagery responses in one clinically unresponsive patient; a positive result does not make the method universally sensitive or diagnostic by itself.",
      el: "Αναφέρει αποκρίσεις νοερής απεικόνισης σε fMRI συνδεδεμένες με εργασία σε μία κλινικά μη αποκρινόμενη ασθενή· ένα θετικό αποτέλεσμα δεν καθιστά τη μέθοδο καθολικά ευαίσθητη ή αυτοτελώς διαγνωστική.",
    },
  },
  {
    id: "bodien-et-al-2024",
    authors: "Yelena G. Bodien et al.",
    title: "Cognitive Motor Dissociation in Disorders of Consciousness",
    venue: "New England Journal of Medicine 391",
    year: 2024,
    doi: "10.1056/NEJMoa2400645",
    scopeNote: {
      en: "Operationalizes task responses detected with fMRI or EEG in a multicentre convenience cohort; failure to detect a task response is not sufficient to infer absence of awareness.",
      el: "Ορίζει λειτουργικά αποκρίσεις σε εργασία που ανιχνεύονται με fMRI ή EEG σε πολυκεντρικό δείγμα ευκολίας· η μη ανίχνευση απόκρισης δεν αρκεί για να συναχθεί απουσία επίγνωσης.",
    },
  },
  {
    id: "casali-et-al-2013",
    authors: "Adenauer G. Casali et al.",
    title:
      "A theoretically based index of consciousness independent of sensory processing and behavior",
    venue: "Science Translational Medicine 5",
    year: 2013,
    doi: "10.1126/scitranslmed.3006294",
    scopeNote: {
      en: "Introduces and tests perturbational complexity across selected wake, sleep, anaesthesia, and clinical states; a theory-driven index is not a direct readout of a person's experience or its content.",
      el: "Εισάγει και ελέγχει την πολυπλοκότητα από διαταραχή σε επιλεγμένες καταστάσεις εγρήγορσης, ύπνου, αναισθησίας και κλινικής κατάστασης· ένας θεωρητικά καθοδηγούμενος δείκτης δεν αποτελεί άμεση ανάγνωση της εμπειρίας ενός προσώπου ή του περιεχομένου της.",
    },
  },
] as const satisfies readonly ConsciousnessEvidenceSource[]);

export const consciousnessEvidenceFamilies = Object.freeze([
  {
    id: "subjective-report",
    title: { en: "Subjective report", el: "Υποκειμενική αναφορά" },
    summary: {
      en: "A participant communicates a judgement about the presence, clarity, or character of an experience under a defined task.",
      el: "Ένας συμμετέχων επικοινωνεί κρίση για την παρουσία, τη σαφήνεια ή τον χαρακτήρα μιας εμπειρίας σε καθορισμένη εργασία.",
    },
    population: {
      en: "Communicative human participants in a defined experimental task",
      el: "Επικοινωνούντες άνθρωποι σε καθορισμένη πειραματική εργασία",
    },
    signal: {
      en: "Structured report, such as an awareness or confidence response",
      el: "Δομημένη αναφορά, όπως απόκριση επίγνωσης ή βεβαιότητας",
    },
    directSupport: [
      {
        id: "support.reported-experience",
        text: {
          en: "What the participant reports experiencing under the stated question and response format.",
          el: "Τι αναφέρει ότι βιώνει ο συμμετέχων υπό το δηλωμένο ερώτημα και τη μορφή απόκρισης.",
        },
      },
      {
        id: "support.report-performance-relation",
        text: {
          en: "How that report relates to task performance within the sampled conditions.",
          el: "Πώς σχετίζεται αυτή η αναφορά με την επίδοση στην εργασία εντός των συνθηκών του δείγματος.",
        },
      },
    ],
    requirements: [
      {
        id: "requirement.report-understanding",
        text: {
          en: "The participant can understand the prompt and use the response scale as intended.",
          el: "Ο συμμετέχων μπορεί να κατανοήσει την προτροπή και να χρησιμοποιήσει την κλίμακα απόκρισης όπως προβλέπεται.",
        },
      },
      {
        id: "requirement.report-definition",
        text: {
          en: "The study distinguishes experience, confidence, accuracy, criterion, and response bias.",
          el: "Η μελέτη διακρίνει την εμπειρία, τη βεβαιότητα, την ακρίβεια, το κριτήριο και τη μεροληψία απόκρισης.",
        },
      },
    ],
    limitations: [
      {
        id: "limitation.report-demand",
        text: {
          en: "The act of reporting can add memory, decision, introspection, language, and motor demands.",
          el: "Η πράξη της αναφοράς μπορεί να προσθέσει απαιτήσεις μνήμης, απόφασης, ενδοσκόπησης, γλώσσας και κίνησης.",
        },
      },
      {
        id: "limitation.report-scale",
        text: {
          en: "Different report scales need not measure the same aspect of experience or behave identically across tasks and groups.",
          el: "Διαφορετικές κλίμακες αναφοράς δεν μετρούν αναγκαστικά την ίδια όψη εμπειρίας ούτε λειτουργούν όμοια σε εργασίες και ομάδες.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.report-exhaustive",
        text: {
          en: "That a report exhaustively captures experience or that no unreported experience occurred.",
          el: "Ότι μια αναφορά αποτυπώνει εξαντλητικά την εμπειρία ή ότι δεν συνέβη μη αναφερθείσα εμπειρία.",
        },
      },
      {
        id: "cannot.report-other-populations",
        text: {
          en: "That the same inference transfers unchanged to noncommunicative people, other species, or artificial systems.",
          el: "Ότι το ίδιο συμπέρασμα μεταφέρεται αμετάβλητο σε μη επικοινωνούντες ανθρώπους, άλλα είδη ή τεχνητά συστήματα.",
        },
      },
    ],
    sourceIds: ["sandberg-et-al-2010"],
  },
  {
    id: "no-report-proxy",
    title: { en: "No-report proxy", el: "Δείκτης χωρίς αναφορά" },
    summary: {
      en: "An observable physiological or behavioural signal tracks a perceptual change without requiring an overt report on every event.",
      el: "Ένα παρατηρήσιμο φυσιολογικό ή συμπεριφορικό σήμα παρακολουθεί μια αντιληπτική αλλαγή χωρίς να απαιτεί φανερή αναφορά σε κάθε συμβάν.",
    },
    population: {
      en: "Communicative human participants, with proxy validity established in the same paradigm",
      el: "Επικοινωνούντες άνθρωποι, με εγκυρότητα του δείκτη τεκμηριωμένη στην ίδια πειραματική δοκιμασία",
    },
    signal: {
      en: "Task-specific proxy such as optokinetic eye movement or pupil response",
      el: "Δείκτης ειδικός για την εργασία, όπως οπτοκινητική κίνηση οφθαλμών ή απόκριση κόρης",
    },
    directSupport: [
      {
        id: "support.proxy-transition",
        text: {
          en: "That the validated proxy covaries with perceptual alternations in the studied paradigm.",
          el: "Ότι ο επικυρωμένος δείκτης συνδιακυμαίνεται με αντιληπτικές εναλλαγές στη μελετώμενη πειραματική δοκιμασία.",
        },
      },
      {
        id: "support.proxy-report-comparison",
        text: {
          en: "Which measured activity differs when active report and associated action are reduced.",
          el: "Ποια μετρούμενη δραστηριότητα διαφέρει όταν μειώνεται η ενεργή αναφορά και η σχετική δράση.",
        },
      },
    ],
    requirements: [
      {
        id: "requirement.proxy-validation",
        text: {
          en: "The proxy is independently calibrated against report in the same stimulus and population context.",
          el: "Ο δείκτης βαθμονομείται ανεξάρτητα έναντι αναφοράς στο ίδιο πλαίσιο ερεθίσματος και πληθυσμού.",
        },
      },
      {
        id: "requirement.proxy-specificity",
        text: {
          en: "Alternative causes of the proxy signal are measured or constrained.",
          el: "Εναλλακτικές αιτίες του σήματος του δείκτη μετρώνται ή περιορίζονται.",
        },
      },
    ],
    limitations: [
      {
        id: "limitation.proxy-cognition",
        text: {
          en: "Removing overt report does not remove attention, expectation, interpretation, or every post-perceptual process.",
          el: "Η αφαίρεση της φανερής αναφοράς δεν αφαιρεί την προσοχή, την προσδοκία, την ερμηνεία ή κάθε μετα-αντιληπτική διεργασία.",
        },
      },
      {
        id: "limitation.proxy-local",
        text: {
          en: "A proxy validated for binocular rivalry is not automatically valid for another task, state, or population.",
          el: "Ένας δείκτης επικυρωμένος για διοφθάλμια αντιπαλότητα δεν είναι αυτόματα έγκυρος για άλλη εργασία, κατάσταση ή πληθυσμό.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.proxy-pure-correlate",
        text: {
          en: "That the remaining signal is a pure or sufficient neural basis of consciousness.",
          el: "Ότι το εναπομένον σήμα αποτελεί καθαρή ή επαρκή νευρωνική βάση της συνείδησης.",
        },
      },
      {
        id: "cannot.proxy-universal",
        text: {
          en: "That absence of this proxy demonstrates absence of experience.",
          el: "Ότι η απουσία αυτού του δείκτη αποδεικνύει απουσία εμπειρίας.",
        },
      },
    ],
    sourceIds: ["fraessle-et-al-2014"],
  },
  {
    id: "task-command-following",
    title: {
      en: "Task-based command following",
      el: "Ακολούθηση εντολών μέσω εργασίας",
    },
    summary: {
      en: "fMRI or EEG is used to test whether a person without an observable motor response can modulate brain activity in response to commands.",
      el: "Χρησιμοποιείται fMRI ή EEG για να ελεγχθεί αν ένα άτομο χωρίς παρατηρήσιμη κινητική απόκριση μπορεί να μεταβάλει εγκεφαλική δραστηριότητα σε απόκριση σε εντολές.",
    },
    population: {
      en: "People with severe brain injury who may not show observable command following",
      el: "Άτομα με σοβαρή εγκεφαλική βλάβη που ενδέχεται να μην εμφανίζουν παρατηρήσιμη ακολούθηση εντολών",
    },
    signal: {
      en: "Reproducible task-linked fMRI or EEG response under a specified command paradigm",
      el: "Αναπαραγώγιμη απόκριση fMRI ή EEG συνδεδεμένη με εργασία σε καθορισμένη δοκιμασία εκτέλεσης εντολών",
    },
    directSupport: [
      {
        id: "support.command-task-response",
        text: {
          en: "That the measured activity followed the structure of a command task despite absent observable motor output.",
          el: "Ότι η μετρούμενη δραστηριότητα ακολούθησε τη δομή μιας εργασίας εντολών παρά την απουσία παρατηρήσιμης κινητικής απόκρισης.",
        },
      },
      {
        id: "support.command-dissociation",
        text: {
          en: "A dissociation between bedside behaviour and task-detected cognitive response in the tested assessment.",
          el: "Μια διάσταση μεταξύ συμπεριφοράς στην κλίνη και γνωστικής απόκρισης που ανιχνεύθηκε μέσω εργασίας στη συγκεκριμένη αξιολόγηση.",
        },
      },
    ],
    requirements: [
      {
        id: "requirement.command-comprehension",
        text: {
          en: "Hearing, language comprehension, sustained attention, working memory, and task execution are sufficiently available for the paradigm.",
          el: "Η ακοή, η γλωσσική κατανόηση, η διατηρούμενη προσοχή, η εργαζόμενη μνήμη και η εκτέλεση εργασίας είναι επαρκώς διαθέσιμες για την πειραματική δοκιμασία.",
        },
      },
      {
        id: "requirement.command-quality",
        text: {
          en: "Acquisition, preprocessing, statistical thresholds, artefact handling, and repeated assessment are appropriate and transparent.",
          el: "Η λήψη, η προεπεξεργασία, τα στατιστικά κατώφλια, ο χειρισμός τεχνικών σφαλμάτων και η επαναλαμβανόμενη αξιολόγηση είναι κατάλληλα και διαφανή.",
        },
      },
    ],
    limitations: [
      {
        id: "limitation.command-false-negative",
        text: {
          en: "A person may fail the task for sensory, language, arousal, attention, motor-imagery, or technical reasons even if experience is present.",
          el: "Ένα άτομο μπορεί να αποτύχει στην εργασία για αισθητηριακούς, γλωσσικούς, εγρηγορτικούς, προσεκτικούς, νοεροκινητικούς ή τεχνικούς λόγους ακόμη και αν υπάρχει εμπειρία.",
        },
      },
      {
        id: "limitation.command-heterogeneity",
        text: {
          en: "Results depend on the paradigm, modality, injury, timing, clinical state, and sampling context.",
          el: "Τα αποτελέσματα εξαρτώνται από την πειραματική δοκιμασία, τη μέθοδο, τη βλάβη, τον χρόνο, την κλινική κατάσταση και το πλαίσιο δειγματοληψίας.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.command-absence",
        text: {
          en: "That no detected response means the person has no conscious experience.",
          el: "Ότι η μη ανίχνευση απόκρισης σημαίνει πως το άτομο δεν έχει συνειδητή εμπειρία.",
        },
      },
      {
        id: "cannot.command-care",
        text: {
          en: "A diagnosis, prognosis, treatment, communication capacity, or care decision from this signal alone.",
          el: "Διάγνωση, πρόγνωση, θεραπεία, ικανότητα επικοινωνίας ή απόφαση φροντίδας μόνο από αυτό το σήμα.",
        },
      },
    ],
    sourceIds: ["owen-et-al-2006", "bodien-et-al-2024"],
  },
  {
    id: "perturbational-complexity",
    title: {
      en: "Perturbational complexity",
      el: "Πολυπλοκότητα από διαταραχή",
    },
    summary: {
      en: "A controlled cortical perturbation and EEG response are combined into a theory-driven measure of distributed, differentiated brain dynamics.",
      el: "Μια ελεγχόμενη φλοιϊκή διαταραχή και η απόκριση EEG συνδυάζονται σε θεωρητικά καθοδηγούμενο μέτρο κατανεμημένης και διαφοροποιημένης εγκεφαλικής δυναμικής.",
    },
    population: {
      en: "Studied wake, sleep, anaesthesia, and selected clinical states",
      el: "Μελετώμενες καταστάσεις εγρήγορσης, ύπνου, αναισθησίας και επιλεγμένες κλινικές καταστάσεις",
    },
    signal: {
      en: "Complexity of the spatiotemporal EEG response to transcranial magnetic stimulation",
      el: "Πολυπλοκότητα της χωροχρονικής απόκρισης EEG σε διακρανιακή μαγνητική διέγερση",
    },
    directSupport: [
      {
        id: "support.complexity-state-separation",
        text: {
          en: "How the defined measure separated selected reference states in the studied samples.",
          el: "Πώς το καθορισμένο μέτρο διαχώρισε επιλεγμένες καταστάσεις αναφοράς στα μελετώμενα δείγματα.",
        },
      },
      {
        id: "support.complexity-response",
        text: {
          en: "A quantified property of evoked brain dynamics under the stated acquisition and analysis pipeline.",
          el: "Μια ποσοτικοποιημένη ιδιότητα προκαλούμενης εγκεφαλικής δυναμικής υπό τη δηλωμένη διαδικασία λήψης και ανάλυσης.",
        },
      },
    ],
    requirements: [
      {
        id: "requirement.complexity-protocol",
        text: {
          en: "Specialist stimulation, recording, artefact control, preprocessing, and validated reference procedures.",
          el: "Εξειδικευμένη διέγερση, καταγραφή, έλεγχος τεχνικών σφαλμάτων, προεπεξεργασία και επικυρωμένες διαδικασίες αναφοράς.",
        },
      },
      {
        id: "requirement.complexity-context",
        text: {
          en: "Interpretation remains tied to the population, state, threshold, and validation evidence used.",
          el: "Η ερμηνεία παραμένει δεμένη με τον πληθυσμό, την κατάσταση, το κατώφλι και τα τεκμήρια επικύρωσης που χρησιμοποιήθηκαν.",
        },
      },
    ],
    limitations: [
      {
        id: "limitation.complexity-theory",
        text: {
          en: "The measure is theory-driven and depends on a specific perturbation, recording, and compression procedure.",
          el: "Το μέτρο καθοδηγείται από θεωρία και εξαρτάται από συγκεκριμένη διαδικασία διαταραχής, καταγραφής και συμπίεσης.",
        },
      },
      {
        id: "limitation.complexity-content",
        text: {
          en: "It targets a property associated with level or capacity, not the content, quality, or personal meaning of an experience.",
          el: "Στοχεύει ιδιότητα που συνδέεται με επίπεδο ή ικανότητα, όχι το περιεχόμενο, την ποιότητα ή το προσωπικό νόημα μιας εμπειρίας.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.complexity-readout",
        text: {
          en: "What a particular person is experiencing, thinking, feeling, or understanding.",
          el: "Τι βιώνει, σκέφτεται, αισθάνεται ή κατανοεί ένα συγκεκριμένο άτομο.",
        },
      },
      {
        id: "cannot.complexity-universal",
        text: {
          en: "That one threshold is a universal consciousness detector across populations, species, devices, or theories.",
          el: "Ότι ένα κατώφλι αποτελεί καθολικό ανιχνευτή συνείδησης σε πληθυσμούς, είδη, συσκευές ή θεωρίες.",
        },
      },
    ],
    sourceIds: ["casali-et-al-2013"],
  },
] as const satisfies readonly ConsciousnessEvidenceFamily[]);

export const pageCopy = Object.freeze({
  en: {
    title: "Consciousness Evidence Explorer",
    introduction:
      "Compare what four studied evidence families can directly support, what each requires, and where inference must stop.",
    status:
      "Educational comparison only — no consciousness, diagnosis, prognosis, care, personhood, or metaphysical verdict",
    boundaryTitle: "Evidence is conditional on population, task, and method",
    boundaryBody:
      "This explorer presents fixed records from selected human research contexts. It does not combine them into a score, infer consciousness in a person or system, replace clinical assessment, or transfer conclusions to animals or artificial systems.",
    examplesTitle: "Choose an evidence family",
    examplesBody:
      "Choose two distinct author-curated families; independent academic review is pending. The comparison changes only this page state and is not a measurement of you or a case.",
    exampleButton: "Build two-family comparison",
    leftFamilyLabel: "Evidence family A",
    rightFamilyLabel: "Evidence family B",
    distinctFamiliesNote:
      "The two lanes are parallel reading aids, not competitors, ranks, or a gold-standard test.",
    topologyMicroLabel: "INFERENCE · CONDITIONAL PATHS",
    topologyTitle: "Two-family inference topology",
    topologyIntro:
      "Read each lane from its studied context to the point where its inference must stop. Select any connector to inspect the dependency it cannot bypass.",
    topologyBoundary:
      "Parallel placement does not make the methods interchangeable and does not combine them into a consciousness verdict.",
    topologyStepLabels: {
      population: "Population or context",
      paradigm: "Paradigm or task",
      signal: "Observed signal",
      support: "Supported inference",
      assumptions: "Required assumptions",
      "stopping-point": "Stopping point",
    },
    inspectEdgeLabel: "Inspect dependency",
    dependencyTitle: "Dependency assumption",
    limitationsWithinStopLabel: "Limitations that remain",
    cannotConcludeWithinStopLabel: "Conclusions that remain unavailable",
    nonVisualTitle: "Semantic comparison table",
    nonVisualIntro:
      "The table is the non-visual equivalent of the two topology lanes and preserves the same source scope.",
    comparisonCaption:
      "Side-by-side conditional inference chain for the two selected evidence families",
    sourceLinkLabel: "Open scoped primary source",
    evidenceRecordMicroLabel: "EVIDENCE · FIXED RECORD",
    evidenceRecordTitle: "Selected evidence family",
    evidenceRecordNote:
      "Population and signal stay attached so the evidence is not detached from the conditions that produced it.",
    populationLabel: "Population or context",
    signalLabel: "Observed signal",
    comparisonTitle: "Bounded evidence comparison",
    comparisonIntro:
      "Read support, requirements, limitations, and non-conclusions together. None is a verdict or universal ranking.",
    selectedFamilyLabel: "Evidence family",
    sourceCountLabel: "Source anchors",
    directSupportTitle: "What it can directly support",
    requirementsTitle: "What the inference requires",
    limitationsTitle: "Limitations and failure modes",
    cannotConcludeTitle: "What it cannot conclude",
    sourcesMicroLabel: "SOURCES · SCOPE ANCHORS",
    sourcesTitle: "Primary source anchors",
    sourcesBody:
      "These reports constrain the selected teaching record. A citation does not mean the authors endorse this interface, and one study does not settle a contested theory or clinical decision.",
    sourceScopeLabel: "Use in this explorer",
    privacyBody:
      "The selected family exists only in current page state. There is no free text, case input, upload, lookup, AI call, cookie, storage, analytics selection payload, or database write.",
    directoryLink: "Compare evidence families",
  },
  el: {
    title: "Εξερευνητής Τεκμηρίων Συνείδησης",
    introduction:
      "Συγκρίνετε τι μπορούν να υποστηρίξουν άμεσα τέσσερις μελετώμενες οικογένειες τεκμηρίων, τι απαιτεί καθεμία και πού πρέπει να σταματά το συμπέρασμα.",
    status:
      "Μόνο εκπαιδευτική σύγκριση — χωρίς ετυμηγορία για τη συνείδηση, τη διάγνωση, την πρόγνωση, τη φροντίδα, την ηθική ιδιότητα του προσώπου ή τη μεταφυσική",
    boundaryTitle: "Τα τεκμήρια εξαρτώνται από πληθυσμό, εργασία και μέθοδο",
    boundaryBody:
      "Ο εξερευνητής παρουσιάζει σταθερές εγγραφές από επιλεγμένα πλαίσια έρευνας σε ανθρώπους. Δεν τις συνδυάζει σε βαθμολογία, δεν συνάγει συνείδηση σε πρόσωπο ή σύστημα, δεν αντικαθιστά κλινική αξιολόγηση και δεν μεταφέρει συμπεράσματα σε ζώα ή τεχνητά συστήματα.",
    examplesTitle: "Επιλέξτε οικογένεια τεκμηρίων",
    examplesBody:
      "Επιλέξτε δύο διαφορετικές οικογένειες που επιμελήθηκε ο δημιουργός· εκκρεμεί ανεξάρτητη ακαδημαϊκή αξιολόγηση. Η σύγκριση αλλάζει μόνο την κατάσταση αυτής της σελίδας και δεν αποτελεί μέτρηση δική σας ή πραγματικού περιστατικού.",
    exampleButton: "Δημιουργία σύγκρισης δύο οικογενειών",
    leftFamilyLabel: "Οικογένεια τεκμηρίων Α",
    rightFamilyLabel: "Οικογένεια τεκμηρίων Β",
    distinctFamiliesNote:
      "Οι δύο διαδρομές είναι παράλληλα βοηθήματα ανάγνωσης, όχι ανταγωνιστές, κατατάξεις ή πρότυπο αναφοράς.",
    topologyMicroLabel: "ΣΥΜΠΕΡΑΣΜΑ · ΥΠΟ ΟΡΟΥΣ ΔΙΑΔΡΟΜΕΣ",
    topologyTitle: "Τοπολογία συμπεράσματος δύο οικογενειών",
    topologyIntro:
      "Διαβάστε κάθε διαδρομή από το μελετημένο πλαίσιο έως το σημείο όπου πρέπει να σταματά το συμπέρασμα. Επιλέξτε οποιονδήποτε σύνδεσμο για να εξετάσετε την εξάρτηση που δεν μπορεί να παρακαμφθεί.",
    topologyBoundary:
      "Η παράλληλη τοποθέτηση δεν καθιστά τις μεθόδους εναλλάξιμες και δεν τις συνδυάζει σε ετυμηγορία συνείδησης.",
    topologyStepLabels: {
      population: "Πληθυσμός ή πλαίσιο",
      paradigm: "Παράδειγμα ή εργασία",
      signal: "Παρατηρούμενο σήμα",
      support: "Υποστηριζόμενο συμπέρασμα",
      assumptions: "Απαιτούμενες παραδοχές",
      "stopping-point": "Σημείο τερματισμού",
    },
    inspectEdgeLabel: "Εξέταση εξάρτησης",
    dependencyTitle: "Παραδοχή εξάρτησης",
    limitationsWithinStopLabel: "Περιορισμοί που παραμένουν",
    cannotConcludeWithinStopLabel: "Συμπεράσματα που παραμένουν μη διαθέσιμα",
    nonVisualTitle: "Σημασιολογικός πίνακας σύγκρισης",
    nonVisualIntro:
      "Ο πίνακας είναι το μη οπτικό ισοδύναμο των δύο διαδρομών τοπολογίας και διατηρεί το ίδιο πεδίο πηγών.",
    comparisonCaption:
      "Παράλληλη αλυσίδα συμπεράσματος υπό όρους για τις δύο επιλεγμένες οικογένειες τεκμηρίων",
    sourceLinkLabel: "Άνοιγμα οριοθετημένης πρωτογενούς πηγής",
    evidenceRecordMicroLabel: "ΤΕΚΜΗΡΙΑ · ΣΤΑΘΕΡΗ ΕΓΓΡΑΦΗ",
    evidenceRecordTitle: "Επιλεγμένη οικογένεια τεκμηρίων",
    evidenceRecordNote:
      "Ο πληθυσμός και το σήμα παραμένουν συνδεδεμένα ώστε τα τεκμήρια να μη διαχωρίζονται από τις συνθήκες που τα παρήγαγαν.",
    populationLabel: "Πληθυσμός ή πλαίσιο",
    signalLabel: "Παρατηρούμενο σήμα",
    comparisonTitle: "Οριοθετημένη σύγκριση τεκμηρίων",
    comparisonIntro:
      "Διαβάστε μαζί την υποστήριξη, τις απαιτήσεις, τους περιορισμούς και τα μη συμπεράσματα. Κανένα δεν αποτελεί ετυμηγορία ή καθολική κατάταξη.",
    selectedFamilyLabel: "Οικογένεια τεκμηρίων",
    sourceCountLabel: "Πηγές οριοθέτησης",
    directSupportTitle: "Τι μπορεί να υποστηρίξει άμεσα",
    requirementsTitle: "Τι απαιτεί το συμπέρασμα",
    limitationsTitle: "Περιορισμοί και τρόποι αστοχίας",
    cannotConcludeTitle: "Τι δεν μπορεί να συμπεράνει",
    sourcesMicroLabel: "ΠΗΓΕΣ · ΟΡΙΑ ΠΕΔΙΟΥ",
    sourcesTitle: "Πρωτογενείς πηγές οριοθέτησης",
    sourcesBody:
      "Αυτές οι αναφορές οριοθετούν την επιλεγμένη εκπαιδευτική εγγραφή. Η παραπομπή δεν σημαίνει ότι οι συγγραφείς εγκρίνουν αυτή τη διεπαφή και μία μελέτη δεν επιλύει αμφισβητούμενη θεωρία ή κλινική απόφαση.",
    sourceScopeLabel: "Χρήση σε αυτόν τον εξερευνητή",
    privacyBody:
      "Η επιλεγμένη οικογένεια υπάρχει μόνο στην τρέχουσα κατάσταση της σελίδας. Δεν υπάρχει ελεύθερο κείμενο, εισαγωγή περιστατικού, μεταφόρτωση, αναζήτηση, κλήση AI, cookie, αποθήκευση, φορτίο analytics με την επιλογή ή εγγραφή σε βάση δεδομένων.",
    directoryLink: "Συγκρίνετε οικογένειες τεκμηρίων",
  },
} as const satisfies Readonly<
  Record<
    ConsciousnessEvidenceExplorerLocale,
    ConsciousnessEvidenceExplorerPageCopy
  >
>);

export function getConsciousnessEvidenceSource(
  id: ConsciousnessEvidenceSourceId,
): ConsciousnessEvidenceSource {
  const source = consciousnessEvidenceSources.find((entry) => entry.id === id);
  if (!source) throw new Error(`Unknown consciousness evidence source: ${id}`);
  return source;
}

export function getConsciousnessEvidenceFamily(
  id: ConsciousnessEvidenceFamilyId,
): ConsciousnessEvidenceFamily {
  const family = consciousnessEvidenceFamilies.find((entry) => entry.id === id);
  if (!family) throw new Error(`Unknown consciousness evidence family: ${id}`);
  return family;
}

export function resolveConsciousnessEvidenceFamily(
  id: ConsciousnessEvidenceFamilyId,
): ResolvedConsciousnessEvidenceFamily {
  const family = getConsciousnessEvidenceFamily(id);
  return Object.freeze({
    id: `consciousness-evidence-explorer.${family.id}`,
    family,
    sources: Object.freeze(
      family.sourceIds.map((sourceId) =>
        getConsciousnessEvidenceSource(sourceId),
      ),
    ),
  });
}

const topologyEdgeAssumptions = Object.freeze({
  "population-to-paradigm": {
    en: "The cited population and context remain the scope of this paradigm; transfer to another population requires separate evidence.",
    el: "Ο αναφερόμενος πληθυσμός και το πλαίσιο παραμένουν το πεδίο αυτού του παραδείγματος· η μεταφορά σε άλλον πληθυσμό απαιτεί ξεχωριστά τεκμήρια.",
  },
  "support-to-assumptions": {
    en: "The directly supported inference remains conditional on every listed requirement and limitation.",
    el: "Το άμεσα υποστηριζόμενο συμπέρασμα παραμένει υπό τον όρο κάθε αναφερόμενης απαίτησης και περιορισμού.",
  },
  "assumptions-to-stopping-point": {
    en: "Meeting the listed requirements does not erase the stopping boundary or authorize a broader conclusion.",
    el: "Η ικανοποίηση των αναφερόμενων απαιτήσεων δεν καταργεί το όριο τερματισμού ούτε επιτρέπει ευρύτερο συμπέρασμα.",
  },
} as const satisfies Readonly<
  Record<
    | "population-to-paradigm"
    | "support-to-assumptions"
    | "assumptions-to-stopping-point",
    LocalizedText
  >
>);

export function resolveConsciousnessEvidenceTopology(
  id: ConsciousnessEvidenceFamilyId,
): ResolvedConsciousnessEvidenceTopology {
  const resolved = resolveConsciousnessEvidenceFamily(id);
  const { family } = resolved;
  const sourceIds = Object.freeze([...family.sourceIds]);
  const paradigmRequirement = family.requirements[0];
  const signalRequirement = family.requirements[1];
  if (!paradigmRequirement || !signalRequirement) {
    throw new Error(`Incomplete topology requirements: ${family.id}`);
  }
  const singleItem = (suffix: string, text: LocalizedText): LocalizedItem =>
    Object.freeze({ id: `${family.id}.${suffix}`, text });

  const steps = Object.freeze([
    Object.freeze({
      id: "population",
      items: Object.freeze([
        singleItem("topology.population", family.population),
      ]),
      boundaryItems: Object.freeze([]),
      sourceIds,
    }),
    Object.freeze({
      id: "paradigm",
      items: Object.freeze([singleItem("topology.paradigm", family.summary)]),
      boundaryItems: Object.freeze([]),
      sourceIds,
    }),
    Object.freeze({
      id: "signal",
      items: Object.freeze([singleItem("topology.signal", family.signal)]),
      boundaryItems: Object.freeze([]),
      sourceIds,
    }),
    Object.freeze({
      id: "support",
      items: family.directSupport,
      boundaryItems: Object.freeze([]),
      sourceIds,
    }),
    Object.freeze({
      id: "assumptions",
      items: family.requirements,
      boundaryItems: Object.freeze([]),
      sourceIds,
    }),
    Object.freeze({
      id: "stopping-point",
      items: family.limitations,
      boundaryItems: family.cannotConclude,
      sourceIds,
    }),
  ] as const satisfies readonly ConsciousnessEvidenceTopologyStep[]);

  const edges = Object.freeze([
    Object.freeze({
      id: "population-to-paradigm",
      from: "population",
      to: "paradigm",
      assumption: topologyEdgeAssumptions["population-to-paradigm"],
      sourceIds,
    }),
    Object.freeze({
      id: "paradigm-to-signal",
      from: "paradigm",
      to: "signal",
      assumption: paradigmRequirement.text,
      sourceIds,
    }),
    Object.freeze({
      id: "signal-to-support",
      from: "signal",
      to: "support",
      assumption: signalRequirement.text,
      sourceIds,
    }),
    Object.freeze({
      id: "support-to-assumptions",
      from: "support",
      to: "assumptions",
      assumption: topologyEdgeAssumptions["support-to-assumptions"],
      sourceIds,
    }),
    Object.freeze({
      id: "assumptions-to-stopping-point",
      from: "assumptions",
      to: "stopping-point",
      assumption: topologyEdgeAssumptions["assumptions-to-stopping-point"],
      sourceIds,
    }),
  ] as const satisfies readonly ConsciousnessEvidenceTopologyEdge[]);

  return Object.freeze({
    id: `consciousness-evidence-topology.${family.id}`,
    family,
    sources: resolved.sources,
    steps,
    edges,
  });
}

export function resolveConsciousnessEvidenceComparison(
  leftId: ConsciousnessEvidenceFamilyId,
  rightId: ConsciousnessEvidenceFamilyId,
): ResolvedConsciousnessEvidenceComparison {
  if (leftId === rightId) {
    throw new Error(
      "Consciousness evidence comparison requires two distinct families",
    );
  }
  return Object.freeze({
    id: `consciousness-evidence-comparison.${leftId}.${rightId}`,
    left: resolveConsciousnessEvidenceTopology(leftId),
    right: resolveConsciousnessEvidenceTopology(rightId),
  });
}

export function resolveAllConsciousnessEvidenceFamilies(): readonly ResolvedConsciousnessEvidenceFamily[] {
  return Object.freeze(
    consciousnessEvidenceFamilies.map(({ id }) =>
      resolveConsciousnessEvidenceFamily(id),
    ),
  );
}

export function getPageCopy(
  locale: ConsciousnessEvidenceExplorerLocale,
): ConsciousnessEvidenceExplorerPageCopy {
  return pageCopy[locale];
}
