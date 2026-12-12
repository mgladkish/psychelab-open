import type {
  QuantumClaimPattern,
  QuantumClaimPatternId,
  QuantumClaimsFirewallLocale,
  QuantumClaimsFirewallPageCopy,
  QuantumSource,
  QuantumSourceId,
  ReasoningIssueDefinition,
  ReasoningIssueId,
} from "./types";

export const reasoningIssueDefinitions = Object.freeze([
  {
    id: "category-error",
    label: { en: "Category error", el: "Σφάλμα κατηγορίας" },
    description: {
      en: "A concept that answers one kind of question is treated as if it directly answered a different kind of question.",
      el: "Μια έννοια που απαντά σε ένα είδος ερωτήματος αντιμετωπίζεται σαν να απαντά άμεσα σε διαφορετικό είδος ερωτήματος.",
    },
  },
  {
    id: "inference-leap",
    label: { en: "Inference leap", el: "Άλμα συμπεράσματος" },
    description: {
      en: "The conclusion is substantially stronger than the observation, model, or evidence presented.",
      el: "Το συμπέρασμα είναι ουσιαστικά ισχυρότερο από την παρατήρηση, το μοντέλο ή τα τεκμήρια που παρουσιάζονται.",
    },
  },
  {
    id: "terminology-misuse",
    label: { en: "Terminology misuse", el: "Κακή χρήση ορολογίας" },
    description: {
      en: "A technical term is used with a meaning that does not match its bounded scientific role in this example.",
      el: "Ένας τεχνικός όρος χρησιμοποιείται με σημασία που δεν αντιστοιχεί στον περιορισμένο επιστημονικό του ρόλο στο συγκεκριμένο παράδειγμα.",
    },
  },
  {
    id: "domain-scale-mismatch",
    label: {
      en: "Domain or scale mismatch",
      el: "Αναντιστοιχία πεδίου ή κλίμακας",
    },
    description: {
      en: "A result is transferred between physical, biological, cognitive, or social scales without a demonstrated bridge.",
      el: "Ένα αποτέλεσμα μεταφέρεται μεταξύ φυσικής, βιολογικής, γνωστικής ή κοινωνικής κλίμακας χωρίς αποδεδειγμένη γέφυρα.",
    },
  },
  {
    id: "analogy-as-mechanism",
    label: {
      en: "Analogy presented as mechanism",
      el: "Αναλογία ως μηχανισμός",
    },
    description: {
      en: "A metaphor or formal resemblance is treated as evidence for a physical or causal mechanism.",
      el: "Μια μεταφορά ή τυπική ομοιότητα αντιμετωπίζεται ως τεκμήριο φυσικού ή αιτιώδους μηχανισμού.",
    },
  },
  {
    id: "evidence-overreach",
    label: { en: "Evidence overreach", el: "Υπέρβαση των τεκμηρίων" },
    description: {
      en: "Possibility, compatibility, one model, or one bounded effect is presented as proof of a broader claim.",
      el: "Η δυνατότητα, η συμβατότητα, ένα μοντέλο ή ένα περιορισμένο φαινόμενο παρουσιάζεται ως απόδειξη ευρύτερου ισχυρισμού.",
    },
  },
] as const satisfies readonly ReasoningIssueDefinition[]);

export const quantumSources = Object.freeze([
  {
    id: "schlosshauer-2005",
    authors: "Maximilian Schlosshauer",
    title:
      "Decoherence, the measurement problem, and interpretations of quantum mechanics",
    venue: "Reviews of Modern Physics 76",
    year: 2005,
    doi: "10.1103/RevModPhys.76.1267",
    sourceType: { en: "Review", el: "Ανασκόπηση" },
    scopeNote: {
      en: "Constrains the distinction among decoherence, the measurement problem, and interpretations; it does not make one interpretation authoritative here.",
      el: "Οριοθετεί τη διάκριση μεταξύ αποσυνοχής, προβλήματος της μέτρησης και ερμηνειών· δεν καθιστά κάποια ερμηνεία αυθεντική εδώ.",
    },
  },
  {
    id: "horodecki-2009",
    authors:
      "Ryszard Horodecki, Paweł Horodecki, Michał Horodecki, Karol Horodecki",
    title: "Quantum entanglement",
    venue: "Reviews of Modern Physics 81",
    year: 2009,
    doi: "10.1103/RevModPhys.81.865",
    sourceType: { en: "Review", el: "Ανασκόπηση" },
    scopeNote: {
      en: "Constrains the description of entanglement as nonclassical correlation and an information resource, not as a demonstrated brain-to-brain channel.",
      el: "Οριοθετεί την περιγραφή της διεμπλοκής ως μη κλασικής συσχέτισης και πόρου πληροφορίας, όχι ως αποδεδειγμένου διαύλου εγκεφάλου προς εγκέφαλο.",
    },
  },
  {
    id: "simon-buzek-gisin-2001",
    authors: "Christoph Simon, Vladimír Bužek, Nicolas Gisin",
    title: "No-Signaling Condition and Quantum Dynamics",
    venue: "Physical Review Letters 87",
    year: 2001,
    doi: "10.1103/PhysRevLett.87.170405",
    sourceType: { en: "Theoretical study", el: "Θεωρητική μελέτη" },
    scopeNote: {
      en: "Constrains the no-superluminal-signalling boundary; it does not settle every interpretation of quantum theory.",
      el: "Οριοθετεί την απαγόρευση υπερφωτεινής σηματοδότησης· δεν επιλύει κάθε ερμηνεία της κβαντικής θεωρίας.",
    },
  },
  {
    id: "lambert-et-al-2013",
    authors: "Neill Lambert et al.",
    title: "Quantum biology",
    venue: "Nature Physics 9",
    year: 2013,
    doi: "10.1038/nphys2474",
    sourceType: { en: "Review", el: "Ανασκόπηση" },
    scopeNote: {
      en: "Constrains discussion of bounded, system-specific quantum effects in biology; it is not evidence that consciousness is quantum.",
      el: "Οριοθετεί τη συζήτηση για ειδικά, περιορισμένα κβαντικά φαινόμενα στη βιολογία· δεν αποτελεί τεκμήριο ότι η συνείδηση είναι κβαντική.",
    },
  },
  {
    id: "tegmark-2000",
    authors: "Max Tegmark",
    title: "Importance of quantum decoherence in brain processes",
    venue: "Physical Review E 61",
    year: 2000,
    doi: "10.1103/PhysRevE.61.4194",
    sourceType: { en: "Theoretical calculation", el: "Θεωρητικός υπολογισμός" },
    scopeNote: {
      en: "Provides one influential decoherence feasibility calculation for proposed brain processes; it is not a universal disproof of every quantum brain hypothesis.",
      el: "Παρέχει έναν επιδραστικό υπολογισμό εφικτότητας αποσυνοχής για προτεινόμενες εγκεφαλικές διεργασίες· δεν αποτελεί καθολική διάψευση κάθε κβαντικής υπόθεσης για τον εγκέφαλο.",
    },
  },
  {
    id: "fisher-2015",
    authors: "Matthew P. A. Fisher",
    title:
      "Quantum cognition: The possibility of processing with nuclear spins in the brain",
    venue: "Annals of Physics 362",
    year: 2015,
    doi: "10.1016/j.aop.2015.08.020",
    sourceType: { en: "Theoretical proposal", el: "Θεωρητική πρόταση" },
    scopeNote: {
      en: "Provides an explicitly proposed mechanism and experimental programme; it is not established evidence for quantum consciousness.",
      el: "Παρουσιάζει έναν ρητά προτεινόμενο μηχανισμό και ερευνητικό πρόγραμμα· δεν αποτελεί καθιερωμένο τεκμήριο για κβαντική συνείδηση.",
    },
  },
] as const satisfies readonly QuantumSource[]);

export const quantumClaimPatterns = Object.freeze([
  {
    id: "conscious-observer-creates-reality",
    title: {
      en: "The conscious observer creates reality",
      el: "Ο συνειδητός παρατηρητής δημιουργεί την πραγματικότητα",
    },
    syntheticClaim: {
      en: "“Quantum physics proves that reality does not exist until a conscious mind observes it.”",
      el: "«Η κβαντική φυσική αποδεικνύει ότι η πραγματικότητα δεν υπάρχει μέχρι να την παρατηρήσει ένας συνειδητός νους.»",
    },
    scientificTerms: [
      { id: "term.measurement", text: { en: "measurement", el: "μέτρηση" } },
      { id: "term.decoherence", text: { en: "decoherence", el: "αποσυνοχή" } },
      {
        id: "term.conscious-awareness",
        text: { en: "conscious awareness", el: "συνειδητή επίγνωση" },
      },
    ],
    issueIds: ["category-error", "inference-leap", "terminology-misuse"],
    reasoningProblem: {
      en: "The claim treats measurement, physical interaction, decoherence, interpretation, and conscious awareness as interchangeable. Quantum theory's measurement problem does not by itself identify consciousness as the required physical cause or settle what reality is.",
      el: "Ο ισχυρισμός αντιμετωπίζει ως ισοδύναμα τη μέτρηση, τη φυσική αλληλεπίδραση, την αποσυνοχή, την ερμηνεία και τη συνειδητή επίγνωση. Το πρόβλημα της μέτρησης δεν ταυτοποιεί από μόνο του τη συνείδηση ως αναγκαία φυσική αιτία ούτε επιλύει το τι είναι η πραγματικότητα.",
    },
    evidenceNeeded: [
      {
        id: "evidence.observer-consciousness-mechanism",
        text: {
          en: "A specified, testable mechanism showing why conscious awareness changes outcomes beyond ordinary measurement interactions.",
          el: "Ένας συγκεκριμένος, ελέγξιμος μηχανισμός που να δείχνει γιατί η συνειδητή επίγνωση αλλάζει αποτελέσματα πέρα από τις συνήθεις αλληλεπιδράσεις μέτρησης.",
        },
      },
      {
        id: "evidence.observer-discriminating-prediction",
        text: {
          en: "Predictions that distinguish a consciousness-dependent model from competing interpretations and physical accounts.",
          el: "Προβλέψεις που διακρίνουν ένα μοντέλο εξαρτώμενο από τη συνείδηση από ανταγωνιστικές ερμηνείες και φυσικές εξηγήσεις.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.metaphysical-reality",
        text: {
          en: "That consciousness creates reality or that one metaphysical interpretation is proven.",
          el: "Ότι η συνείδηση δημιουργεί την πραγματικότητα ή ότι έχει αποδειχθεί μία μεταφυσική ερμηνεία.",
        },
      },
      {
        id: "cannot.observer-means-person",
        text: {
          en: "That every use of “observer” in physics means a conscious person.",
          el: "Ότι κάθε χρήση του όρου «παρατηρητής» στη φυσική σημαίνει συνειδητό άνθρωπο.",
        },
      },
    ],
    sourceIds: ["schlosshauer-2005"],
  },
  {
    id: "entanglement-enables-telepathy",
    title: {
      en: "Entanglement enables telepathy",
      el: "Η διεμπλοκή επιτρέπει τηλεπάθεια",
    },
    syntheticClaim: {
      en: "“Entangled particles communicate instantly, so entangled brains can exchange thoughts at any distance.”",
      el: "«Τα διεμπλεγμένα σωματίδια επικοινωνούν ακαριαία, άρα διεμπλεγμένοι εγκέφαλοι μπορούν να ανταλλάσσουν σκέψεις σε οποιαδήποτε απόσταση.»",
    },
    scientificTerms: [
      {
        id: "term.entanglement",
        text: { en: "quantum entanglement", el: "κβαντική διεμπλοκή" },
      },
      {
        id: "term.signalling",
        text: {
          en: "signalling or communication",
          el: "σηματοδότηση ή επικοινωνία",
        },
      },
    ],
    issueIds: ["terminology-misuse", "domain-scale-mismatch", "inference-leap"],
    reasoningProblem: {
      en: "Entanglement describes nonclassical correlations, not a controllable message channel. The claim also assumes, without a demonstrated mechanism, that whole brains can be prepared, maintained, read, and used as the relevant entangled systems.",
      el: "Η διεμπλοκή περιγράφει μη κλασικές συσχετίσεις, όχι έναν ελεγχόμενο δίαυλο μηνυμάτων. Ο ισχυρισμός επίσης υποθέτει, χωρίς αποδεδειγμένο μηχανισμό, ότι ολόκληροι εγκέφαλοι μπορούν να προετοιμαστούν, να διατηρηθούν, να αναγνωστούν και να χρησιμοποιηθούν ως τα σχετικά διεμπλεγμένα συστήματα.",
    },
    evidenceNeeded: [
      {
        id: "evidence.telepathy-physical-system",
        text: {
          en: "A physically specified brain-scale entangled state with measurable preparation, lifetime, readout, and controls.",
          el: "Μια φυσικά προσδιορισμένη διεμπλεγμένη κατάσταση σε κλίμακα εγκεφάλου με μετρήσιμη προετοιμασία, διάρκεια, ανάγνωση και ελέγχους.",
        },
      },
      {
        id: "evidence.telepathy-information-transfer",
        text: {
          en: "Replicable evidence of controllable information transfer that rules out ordinary sensory, statistical, and procedural explanations.",
          el: "Αναπαραγώγιμα τεκμήρια ελεγχόμενης μεταφοράς πληροφορίας που αποκλείουν συνήθεις αισθητηριακές, στατιστικές και διαδικαστικές εξηγήσεις.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.entanglement-signalling",
        text: {
          en: "That entanglement alone permits superluminal signalling or telepathy.",
          el: "Ότι η διεμπλοκή από μόνη της επιτρέπει υπερφωτεινή σηματοδότηση ή τηλεπάθεια.",
        },
      },
      {
        id: "cannot.brains-entangled",
        text: {
          en: "That biological brains are usefully entangled because microscopic systems can be entangled.",
          el: "Ότι βιολογικοί εγκέφαλοι είναι λειτουργικά διεμπλεγμένοι επειδή μπορούν να διεμπλακούν μικροσκοπικά συστήματα.",
        },
      },
    ],
    sourceIds: ["horodecki-2009", "simon-buzek-gisin-2001"],
  },
  {
    id: "quantum-biology-proves-consciousness",
    title: {
      en: "Quantum biology proves quantum consciousness",
      el: "Η κβαντική βιολογία αποδεικνύει κβαντική συνείδηση",
    },
    syntheticClaim: {
      en: "“Because some biological processes use quantum effects, consciousness must be a quantum process.”",
      el: "«Επειδή ορισμένες βιολογικές διεργασίες χρησιμοποιούν κβαντικά φαινόμενα, η συνείδηση πρέπει να είναι κβαντική διεργασία.»",
    },
    scientificTerms: [
      {
        id: "term.quantum-biology",
        text: { en: "quantum biology", el: "κβαντική βιολογία" },
      },
      {
        id: "term.consciousness-mechanism",
        text: {
          en: "mechanism of consciousness",
          el: "μηχανισμός της συνείδησης",
        },
      },
    ],
    issueIds: ["domain-scale-mismatch", "inference-leap", "evidence-overreach"],
    reasoningProblem: {
      en: "Evidence that a bounded quantum effect contributes to one biological function does not automatically transfer to neural computation or explain conscious experience. The target system, timescale, functional role, and bridge to consciousness must be demonstrated separately.",
      el: "Τα τεκμήρια ότι ένα περιορισμένο κβαντικό φαινόμενο συμβάλλει σε μία βιολογική λειτουργία δεν μεταφέρονται αυτόματα στη νευρωνική επεξεργασία ούτε εξηγούν τη συνειδητή εμπειρία. Το σύστημα-στόχος, η χρονική κλίμακα, ο λειτουργικός ρόλος και η γέφυρα προς τη συνείδηση πρέπει να τεκμηριωθούν χωριστά.",
    },
    evidenceNeeded: [
      {
        id: "evidence.consciousness-quantum-state",
        text: {
          en: "A specified quantum state or process in the relevant neural substrate with measured lifetime and functional contribution.",
          el: "Μια συγκεκριμένη κβαντική κατάσταση ή διεργασία στο σχετικό νευρωνικό υπόστρωμα με μετρημένη διάρκεια και λειτουργική συμβολή.",
        },
      },
      {
        id: "evidence.consciousness-discriminating-effect",
        text: {
          en: "Interventions and predictions that distinguish the proposed quantum mechanism from classical neural explanations and connect it to conscious report or behavior.",
          el: "Παρεμβάσεις και προβλέψεις που διακρίνουν τον προτεινόμενο κβαντικό μηχανισμό από κλασικές νευρωνικές εξηγήσεις και τον συνδέουν με συνειδητή αναφορά ή συμπεριφορά.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.quantum-biology-consciousness",
        text: {
          en: "That evidence for quantum biology is evidence for quantum consciousness.",
          el: "Ότι τα τεκμήρια για την κβαντική βιολογία είναι τεκμήρια για κβαντική συνείδηση.",
        },
      },
      {
        id: "cannot.brain-hypothesis-settled",
        text: {
          en: "That one decoherence calculation or one proposed brain mechanism settles every quantum-brain hypothesis.",
          el: "Ότι ένας υπολογισμός αποσυνοχής ή ένας προτεινόμενος εγκεφαλικός μηχανισμός επιλύει κάθε κβαντική υπόθεση για τον εγκέφαλο.",
        },
      },
    ],
    sourceIds: ["lambert-et-al-2013", "tegmark-2000", "fisher-2015"],
  },
  {
    id: "uncertainty-enables-intention",
    title: {
      en: "Quantum uncertainty lets intention choose outcomes",
      el: "Η κβαντική αβεβαιότητα επιτρέπει στην πρόθεση να επιλέγει αποτελέσματα",
    },
    syntheticClaim: {
      en: "“The uncertainty principle leaves reality open, so human intention can choose which event occurs.”",
      el: "«Η αρχή της αβεβαιότητας αφήνει την πραγματικότητα ανοικτή, άρα η ανθρώπινη πρόθεση μπορεί να επιλέγει ποιο γεγονός θα συμβεί.»",
    },
    scientificTerms: [
      {
        id: "term.uncertainty-principle",
        text: { en: "uncertainty principle", el: "αρχή της αβεβαιότητας" },
      },
      {
        id: "term.intentional-control",
        text: { en: "intentional control", el: "έλεγχος μέσω πρόθεσης" },
      },
    ],
    issueIds: ["category-error", "terminology-misuse", "inference-leap"],
    reasoningProblem: {
      en: "A formal limit on jointly sharp quantities is not evidence that outcomes are unrestricted or controllable by intention. Indeterminacy, measurement statistics, agency, and a causal mind–matter mechanism are different claims.",
      el: "Ένα τυπικό όριο στην ταυτόχρονη ακρίβεια μεγεθών δεν αποτελεί τεκμήριο ότι τα αποτελέσματα είναι απεριόριστα ή ελέγχονται από πρόθεση. Η απροσδιοριστία, οι στατιστικές μέτρησης, η δράση και ένας αιτιώδης μηχανισμός νου–ύλης είναι διαφορετικοί ισχυρισμοί.",
    },
    evidenceNeeded: [
      {
        id: "evidence.intention-operational-mechanism",
        text: {
          en: "An operationally defined mechanism linking intention to a specified quantum system and outcome distribution.",
          el: "Ένας λειτουργικά ορισμένος μηχανισμός που συνδέει την πρόθεση με συγκεκριμένο κβαντικό σύστημα και κατανομή αποτελεσμάτων.",
        },
      },
      {
        id: "evidence.intention-replication-controls",
        text: {
          en: "Independent, preregistered replications with controls for bias, leakage, optional stopping, and ordinary physical influence.",
          el: "Ανεξάρτητες, προεγγεγραμμένες αναπαραγωγές με ελέγχους για μεροληψία, διαρροή, προαιρετική διακοπή και συνήθη φυσική επίδραση.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.uncertainty-free-choice",
        text: {
          en: "That the uncertainty principle gives a mind unrestricted choice over physical outcomes.",
          el: "Ότι η αρχή της αβεβαιότητας δίνει στον νου απεριόριστη επιλογή φυσικών αποτελεσμάτων.",
        },
      },
      {
        id: "cannot.indeterminacy-agency",
        text: {
          en: "That physical indeterminacy is itself evidence for agency or free will.",
          el: "Ότι η φυσική απροσδιοριστία αποτελεί από μόνη της τεκμήριο δράσης ή ελεύθερης βούλησης.",
        },
      },
    ],
    sourceIds: ["schlosshauer-2005"],
  },
  {
    id: "superposition-explains-decisions",
    title: {
      en: "Superposition physically explains human decisions",
      el: "Η υπέρθεση εξηγεί φυσικά τις ανθρώπινες αποφάσεις",
    },
    syntheticClaim: {
      en: "“People consider several choices at once, so the brain is literally in a quantum superposition until a decision collapses it.”",
      el: "«Οι άνθρωποι εξετάζουν πολλές επιλογές ταυτόχρονα, άρα ο εγκέφαλος βρίσκεται κυριολεκτικά σε κβαντική υπέρθεση μέχρι να την καταρρεύσει μια απόφαση.»",
    },
    scientificTerms: [
      {
        id: "term.superposition",
        text: { en: "quantum superposition", el: "κβαντική υπέρθεση" },
      },
      {
        id: "term.decision-model",
        text: { en: "decision model", el: "μοντέλο απόφασης" },
      },
    ],
    issueIds: [
      "analogy-as-mechanism",
      "domain-scale-mismatch",
      "terminology-misuse",
    ],
    reasoningProblem: {
      en: "A mathematical model or metaphor can resemble superposition without implying that the brain maintains the corresponding physical quantum state. Formal usefulness, cognitive description, and physical mechanism require different evidence.",
      el: "Ένα μαθηματικό μοντέλο ή μια μεταφορά μπορεί να μοιάζει με υπέρθεση χωρίς να συνεπάγεται ότι ο εγκέφαλος διατηρεί την αντίστοιχη φυσική κβαντική κατάσταση. Η τυπική χρησιμότητα, η γνωστική περιγραφή και ο φυσικός μηχανισμός απαιτούν διαφορετικά τεκμήρια.",
    },
    evidenceNeeded: [
      {
        id: "evidence.superposition-physical-observable",
        text: {
          en: "A specified physical observable and experimental signature that distinguishes neural quantum superposition from a classical or abstract decision model.",
          el: "Ένα συγκεκριμένο φυσικό παρατηρήσιμο μέγεθος και πειραματικό ίχνος που διακρίνει τη νευρωνική κβαντική υπέρθεση από ένα κλασικό ή αφηρημένο μοντέλο απόφασης.",
        },
      },
      {
        id: "evidence.superposition-functional-causality",
        text: {
          en: "Evidence that the proposed physical state persists at the relevant scale and causally contributes to decision behavior.",
          el: "Τεκμήρια ότι η προτεινόμενη φυσική κατάσταση διατηρείται στη σχετική κλίμακα και συμβάλλει αιτιωδώς στη συμπεριφορά απόφασης.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.model-is-mechanism",
        text: {
          en: "That a model using quantum-like mathematics identifies a literal quantum brain mechanism.",
          el: "Ότι ένα μοντέλο με κβαντοειδή μαθηματικά ταυτοποιεί κυριολεκτικό κβαντικό μηχανισμό του εγκεφάλου.",
        },
      },
      {
        id: "cannot.multiple-options-superposition",
        text: {
          en: "That considering multiple options is the same physical state as quantum superposition.",
          el: "Ότι η εξέταση πολλών επιλογών είναι η ίδια φυσική κατάσταση με την κβαντική υπέρθεση.",
        },
      },
    ],
    sourceIds: ["tegmark-2000", "fisher-2015"],
  },
  {
    id: "quantum-theory-proves-soul",
    title: {
      en: "Quantum theory proves an immaterial soul",
      el: "Η κβαντική θεωρία αποδεικνύει άυλη ψυχή",
    },
    syntheticClaim: {
      en: "“Quantum physics is mysterious and nonlocal, therefore it proves that an immaterial soul survives the body.”",
      el: "«Η κβαντική φυσική είναι μυστηριώδης και μη τοπική, επομένως αποδεικνύει ότι μια άυλη ψυχή επιβιώνει από το σώμα.»",
    },
    scientificTerms: [
      {
        id: "term.nonlocal-correlation",
        text: { en: "nonlocal correlation", el: "μη τοπική συσχέτιση" },
      },
      {
        id: "term.metaphysical-claim",
        text: { en: "metaphysical claim", el: "μεταφυσικός ισχυρισμός" },
      },
    ],
    issueIds: ["category-error", "inference-leap", "evidence-overreach"],
    reasoningProblem: {
      en: "A physical theory's mathematical structure and empirical predictions do not by themselves establish a metaphysical or theological entity, its identity conditions, or survival after death. Mystery or interpretive disagreement is not positive evidence for a specific conclusion.",
      el: "Η μαθηματική δομή και οι εμπειρικές προβλέψεις μιας φυσικής θεωρίας δεν θεμελιώνουν από μόνες τους μια μεταφυσική ή θεολογική οντότητα, τις συνθήκες ταυτότητάς της ή την επιβίωση μετά τον θάνατο. Το μυστήριο ή η ερμηνευτική διαφωνία δεν αποτελούν θετικά τεκμήρια για συγκεκριμένο συμπέρασμα.",
    },
    evidenceNeeded: [
      {
        id: "evidence.soul-operational-claim",
        text: {
          en: "A clearly specified empirical claim with observations that could distinguish it from biological, psychological, and competing metaphysical accounts.",
          el: "Ένας σαφώς προσδιορισμένος εμπειρικός ισχυρισμός με παρατηρήσεις που θα μπορούσαν να τον διακρίνουν από βιολογικές, ψυχολογικές και ανταγωνιστικές μεταφυσικές εξηγήσεις.",
        },
      },
      {
        id: "evidence.soul-identity-survival",
        text: {
          en: "Independent evidence for personal identity and survival that does not merely restate quantum terminology.",
          el: "Ανεξάρτητα τεκμήρια για προσωπική ταυτότητα και επιβίωση που δεν επαναδιατυπώνουν απλώς κβαντική ορολογία.",
        },
      },
    ],
    cannotConclude: [
      {
        id: "cannot.quantum-proves-soul",
        text: {
          en: "That quantum theory proves or disproves a soul, afterlife, or theology.",
          el: "Ότι η κβαντική θεωρία αποδεικνύει ή διαψεύδει ψυχή, μεταθανάτια ζωή ή θεολογία.",
        },
      },
      {
        id: "cannot.unknown-means-specific",
        text: {
          en: "That an unresolved scientific question is evidence for one specific metaphysical answer.",
          el: "Ότι ένα ανεπίλυτο επιστημονικό ερώτημα αποτελεί τεκμήριο για μία συγκεκριμένη μεταφυσική απάντηση.",
        },
      },
    ],
    sourceIds: ["schlosshauer-2005", "horodecki-2009"],
  },
] as const satisfies readonly QuantumClaimPattern[]);

export const pageCopy = Object.freeze({
  en: {
    eyebrow: "Public Learning · Local reasoning guide",
    title: "Quantum Claims Firewall",
    introduction:
      "Inspect where a fictionalized popular quantum claim crosses from a scientific term into an additional inference.",
    status:
      "Educational classification only — no truth, metaphysics, consciousness, expertise, or publication verdict",
    boundaryTitle: "What this guide does — and does not do",
    boundaryBody:
      "Choose from author-curated synthetic examples; independent academic review is pending. The guide identifies predefined reasoning problems and evidence gaps. It does not analyse your words, decide what is true, settle quantum interpretations, or judge a person or belief.",
    examplesTitle: "Choose a synthetic claim pattern",
    examplesBody:
      "Each pattern is fictionalized and unattributed. Loading it selects a fixed, bilingual result from the same deterministic content table.",
    exampleButton: "Inspect pattern",
    resultTitle: "Reasoning boundary",
    resultIntro:
      "The result separates the invoked scientific terms from the additional conclusion and names what further evidence would be required.",
    selectedPatternLabel: "Selected pattern",
    reasoningCountLabel: "Reasoning categories",
    claimPatternTitle: "Synthetic claim pattern",
    claimPatternNote:
      "Fictionalized teaching example — not an attributed quotation",
    termsTitle: "Scientific terms or domains invoked",
    issuesTitle: "Reasoning problems to inspect",
    reasoningTitle: "Why the inference is not yet supported",
    evidenceNeededTitle: "What additional evidence would be needed",
    cannotConcludeTitle: "What this example cannot conclude",
    sourcesTitle: "Source anchors",
    sourcesBody:
      "These author-curated records constrain terminology and limits. Source types are identified below. Independent academic review of this guide is pending; a citation does not mean the source endorses this interface or settles a contested interpretation.",
    sourceLinkLabel: "Open source",
    sourceScopeLabel: "Use in this guide",
    privacyBody:
      "The selected example exists only in current page state. There is no free-text input, lookup, AI call, cookie, storage, upload, analytics selection payload, or database write.",
    directoryLabel: "Public Learning",
    directoryTitle: "Quantum Claims Firewall",
    directoryBody:
      "Identify category errors, inference leaps, and scientific-vocabulary misuse in author-curated fictional quantum/consciousness claims without issuing a verdict.",
    directoryLink: "Open the reasoning guide",
  },
  el: {
    eyebrow: "Δημόσια Μάθηση · Τοπικός οδηγός συλλογισμού",
    title: "Τείχος Προστασίας Κβαντικών Ισχυρισμών",
    introduction:
      "Εξετάστε πού ένας μυθοπλαστικός δημοφιλής κβαντικός ισχυρισμός περνά από έναν επιστημονικό όρο σε ένα πρόσθετο συμπέρασμα.",
    status:
      "Μόνο εκπαιδευτική ταξινόμηση — χωρίς ετυμηγορία αλήθειας, μεταφυσικής, συνείδησης, ειδίκευσης ή δημοσίευσης",
    boundaryTitle: "Τι κάνει — και τι δεν κάνει — αυτός ο οδηγός",
    boundaryBody:
      "Επιλέξτε από συνθετικά παραδείγματα που επιμελήθηκε ο δημιουργός· εκκρεμεί ανεξάρτητη ακαδημαϊκή αξιολόγηση. Ο οδηγός εντοπίζει προκαθορισμένα προβλήματα συλλογισμού και κενά τεκμηρίων. Δεν αναλύει δικά σας λόγια, δεν αποφασίζει τι είναι αληθινό, δεν επιλύει κβαντικές ερμηνείες και δεν κρίνει πρόσωπο ή πεποίθηση.",
    examplesTitle: "Επιλέξτε συνθετικό μοτίβο ισχυρισμού",
    examplesBody:
      "Κάθε μοτίβο είναι μυθοπλαστικό και χωρίς απόδοση σε πρόσωπο. Η φόρτωσή του επιλέγει ένα σταθερό, δίγλωσσο αποτέλεσμα από τον ίδιο ντετερμινιστικό πίνακα περιεχομένου.",
    exampleButton: "Εξετάστε το μοτίβο",
    resultTitle: "Όριο συλλογισμού",
    resultIntro:
      "Το αποτέλεσμα διαχωρίζει τους επιστημονικούς όρους που επικαλείται ο ισχυρισμός από το πρόσθετο συμπέρασμα και κατονομάζει ποια επιπλέον τεκμήρια θα απαιτούνταν.",
    selectedPatternLabel: "Επιλεγμένο μοτίβο",
    reasoningCountLabel: "Κατηγορίες συλλογισμού",
    claimPatternTitle: "Συνθετικό μοτίβο ισχυρισμού",
    claimPatternNote:
      "Μυθοπλαστικό εκπαιδευτικό παράδειγμα — όχι αποδιδόμενο απόσπασμα",
    termsTitle: "Επιστημονικοί όροι ή πεδία που επικαλείται",
    issuesTitle: "Προβλήματα συλλογισμού προς εξέταση",
    reasoningTitle: "Γιατί το συμπέρασμα δεν υποστηρίζεται ακόμη",
    evidenceNeededTitle: "Ποια πρόσθετα τεκμήρια θα απαιτούνταν",
    cannotConcludeTitle: "Τι δεν μπορεί να συμπεράνει αυτό το παράδειγμα",
    sourcesTitle: "Πηγές οριοθέτησης",
    sourcesBody:
      "Αυτές οι εγγραφές, που επιμελήθηκε ο δημιουργός, οριοθετούν την ορολογία και τα συμπεράσματα. Ο τύπος κάθε πηγής αναφέρεται παρακάτω. Εκκρεμεί ανεξάρτητη ακαδημαϊκή αξιολόγηση του οδηγού· η παραπομπή δεν σημαίνει ότι η πηγή εγκρίνει τη διεπαφή ή επιλύει μια αμφισβητούμενη ερμηνεία.",
    sourceLinkLabel: "Άνοιγμα πηγής",
    sourceScopeLabel: "Χρήση σε αυτόν τον οδηγό",
    privacyBody:
      "Το επιλεγμένο παράδειγμα υπάρχει μόνο στην τρέχουσα κατάσταση της σελίδας. Δεν υπάρχει ελεύθερο κείμενο, αναζήτηση, κλήση AI, cookie, αποθήκευση, μεταφόρτωση, φορτίο analytics με την επιλογή ή εγγραφή σε βάση δεδομένων.",
    directoryLabel: "Δημόσια Μάθηση",
    directoryTitle: "Τείχος Προστασίας Κβαντικών Ισχυρισμών",
    directoryBody:
      "Εντοπίστε σφάλματα κατηγορίας, άλματα συμπεράσματος και κακή χρήση επιστημονικής ορολογίας σε μυθοπλαστικούς κβαντικούς ισχυρισμούς που επιμελήθηκε ο δημιουργός, χωρίς ετυμηγορία.",
    directoryLink: "Ανοίξτε τον οδηγό συλλογισμού",
  },
} as const satisfies Readonly<
  Record<QuantumClaimsFirewallLocale, QuantumClaimsFirewallPageCopy>
>);

export function getReasoningIssueDefinition(
  id: ReasoningIssueId,
): ReasoningIssueDefinition {
  const definition = reasoningIssueDefinitions.find((entry) => entry.id === id);
  if (!definition) throw new Error(`Unknown reasoning issue: ${id}`);
  return definition;
}

export function getQuantumSource(id: QuantumSourceId): QuantumSource {
  const source = quantumSources.find((entry) => entry.id === id);
  if (!source) throw new Error(`Unknown quantum source: ${id}`);
  return source;
}

export function getQuantumClaimPattern(
  id: QuantumClaimPatternId,
): QuantumClaimPattern {
  const pattern = quantumClaimPatterns.find((entry) => entry.id === id);
  if (!pattern) throw new Error(`Unknown quantum claim pattern: ${id}`);
  return pattern;
}

export function getPageCopy(
  locale: QuantumClaimsFirewallLocale,
): QuantumClaimsFirewallPageCopy {
  return pageCopy[locale];
}
