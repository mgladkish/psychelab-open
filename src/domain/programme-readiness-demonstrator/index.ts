export type ProgrammeReadinessLocale = "en" | "el";

export type LocalizedText = Readonly<Record<ProgrammeReadinessLocale, string>>;

export const programmeTrackIds = [
  "laboratory",
  "consortium",
  "real-study",
  "launch",
] as const;

export type ProgrammeTrackId = (typeof programmeTrackIds)[number];

export type ProgrammeDemoRecord = Readonly<{
  id: string;
  code: string;
  title: LocalizedText;
  purpose: LocalizedText;
  demonstration: LocalizedText;
  requiredEvidence: LocalizedText;
  blockedOperation: LocalizedText;
}>;

export type ProgrammeTrack = Readonly<{
  id: ProgrammeTrackId;
  code: string;
  title: LocalizedText;
  summary: LocalizedText;
  boundary: LocalizedText;
  records: readonly ProgrammeDemoRecord[];
}>;

const record = (
  id: string,
  code: string,
  title: LocalizedText,
  purpose: LocalizedText,
  demonstration: LocalizedText,
  requiredEvidence: LocalizedText,
  blockedOperation: LocalizedText,
): ProgrammeDemoRecord =>
  Object.freeze({
    id,
    code,
    title,
    purpose,
    demonstration,
    requiredEvidence,
    blockedOperation,
  });

export const programmeTracks: readonly ProgrammeTrack[] = Object.freeze([
  {
    id: "laboratory",
    code: "TRACK-LAB",
    title: { en: "Laboratory concepts", el: "Εργαστηριακές έννοιες" },
    summary: {
      en: "Fixed previews of high-risk research concepts without people, uploads, instruments, analysis, or scientific inference.",
      el: "Σταθερές προεπισκοπήσεις εννοιών έρευνας υψηλού κινδύνου χωρίς πρόσωπα, μεταφορτώσεις, όργανα, ανάλυση ή επιστημονικό συμπέρασμα.",
    },
    boundary: {
      en: "A laboratory demo illustrates a possible information structure. It is not a protocol, validated instrument, dataset, analysis, or approval.",
      el: "Μια εργαστηριακή επίδειξη παρουσιάζει μια πιθανή δομή πληροφοριών. Δεν αποτελεί πρωτόκολλο, επικυρωμένο όργανο, σύνολο δεδομένων, ανάλυση ή έγκριση.",
    },
    records: Object.freeze([
      record(
        "anomalous-experience-atlas",
        "LAB-01",
        {
          en: "Anomalous Experience Atlas",
          el: "Άτλαντας Ασυνήθιστων Εμπειριών",
        },
        {
          en: "Demonstrate a neutral vocabulary map for fictional experience descriptions.",
          el: "Επίδειξη ουδέτερου χάρτη λεξιλογίου για φανταστικές περιγραφές εμπειριών.",
        },
        {
          en: "A fixed, non-clinical taxonomy card with provenance and uncertainty fields.",
          el: "Μια σταθερή, μη κλινική κάρτα ταξινομίας με πεδία προέλευσης και αβεβαιότητας.",
        },
        {
          en: "Reviewed terminology, safeguarding design, population scope, and accountable ethics review.",
          el: "Ελεγμένη ορολογία, σχεδιασμός προστασίας, πεδίο πληθυσμού και υπεύθυνη δεοντολογική αξιολόγηση.",
        },
        {
          en: "Case intake, identity collection, clinical interpretation, profiling, and prevalence claims remain unavailable.",
          el: "Η λήψη περιστατικών, η συλλογή ταυτότητας, η κλινική ερμηνεία, η κατάρτιση προφίλ και οι ισχυρισμοί επιπολασμού παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "stimulus-workshop",
        "LAB-02",
        { en: "Stimulus Workshop", el: "Εργαστήριο Ερεθισμάτων" },
        {
          en: "Demonstrate metadata and human-review states for a fictional stimulus asset.",
          el: "Επίδειξη μεταδεδομένων και καταστάσεων ανθρώπινης ανασκόπησης για ένα φανταστικό ερέθισμα.",
        },
        {
          en: "A metadata-only card covering origin, intended context, review state, and restrictions.",
          el: "Μια κάρτα μόνο μεταδεδομένων που καλύπτει προέλευση, προβλεπόμενο πλαίσιο, κατάσταση ελέγχου και περιορισμούς.",
        },
        {
          en: "Copyright permission, exact asset custody, accessibility review, and protocol-specific validation.",
          el: "Άδεια πνευματικών δικαιωμάτων, ακριβής φύλαξη υλικού, έλεγχος προσβασιμότητας και επικύρωση για το συγκεκριμένο πρωτόκολλο.",
        },
        {
          en: "Uploading, reproducing, generating, licensing, or automatically validating stimulus content remains unavailable.",
          el: "Η μεταφόρτωση, αναπαραγωγή, δημιουργία, αδειοδότηση ή αυτόματη επικύρωση περιεχομένου ερεθισμάτων παραμένει μη διαθέσιμη.",
        },
      ),
      record(
        "measurement-invariance-dashboard",
        "LAB-03",
        {
          en: "Measurement-Invariance Dashboard",
          el: "Πίνακας Ισοδυναμίας Μέτρησης",
        },
        {
          en: "Demonstrate how reviewed model-diagnostic outputs could be presented without an equivalence verdict.",
          el: "Επίδειξη του τρόπου παρουσίασης ελεγμένων διαγνωστικών εξόδων μοντέλου χωρίς απόφαση ισοδυναμίας.",
        },
        {
          en: "A fixed comparison card naming model level, assumptions, reviewer note, and unresolved questions.",
          el: "Μια σταθερή κάρτα σύγκρισης που ονομάζει επίπεδο μοντέλου, παραδοχές, σημείωση αξιολογητή και ανοικτά ερωτήματα.",
        },
        {
          en: "Approved data, preregistered analysis, qualified statistical review, and population-specific interpretation.",
          el: "Εγκεκριμένα δεδομένα, προεγγεγραμμένη ανάλυση, ειδικευμένος στατιστικός έλεγχος και ερμηνεία ειδική για τον πληθυσμό.",
        },
        {
          en: "Data upload, model fitting, automatic cross-language equivalence, scoring, and population ranking remain unavailable.",
          el: "Η μεταφόρτωση δεδομένων, η προσαρμογή μοντέλου, η αυτόματη διαγλωσσική ισοδυναμία, η βαθμολόγηση και η κατάταξη πληθυσμών παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "multimodal-session-timeline",
        "LAB-04",
        {
          en: "Multimodal Session Timeline",
          el: "Χρονογραμμή Πολυτροπικής Συνεδρίας",
        },
        {
          en: "Demonstrate provenance links among fictional events in an approved-session pattern.",
          el: "Επίδειξη συνδέσεων προέλευσης μεταξύ φανταστικών συμβάντων σε μοτίβο εγκεκριμένης συνεδρίας.",
        },
        {
          en: "A fixed event sequence with source class, clock basis, transformation note, and access boundary.",
          el: "Μια σταθερή ακολουθία συμβάντων με κατηγορία πηγής, βάση χρόνου, σημείωση μετασχηματισμού και όριο πρόσβασης.",
        },
        {
          en: "Exact protocol approval, device validation, consent, minimisation, retention, access, and deletion policy.",
          el: "Ακριβής έγκριση πρωτοκόλλου, επικύρωση συσκευής, συγκατάθεση και πολιτική ελαχιστοποίησης, διατήρησης, πρόσβασης και διαγραφής.",
        },
        {
          en: "Sensor connection, raw-media capture, surveillance, identity linkage, and unrestricted export remain unavailable.",
          el: "Η σύνδεση αισθητήρων, η λήψη ακατέργαστων πολυμέσων, η επιτήρηση, η σύνδεση ταυτότητας και η απεριόριστη εξαγωγή παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "other-minds-lab",
        "LAB-05",
        { en: "Other Minds Lab", el: "Εργαστήριο Άλλων Νόων" },
        {
          en: "Demonstrate a hypothesis ledger for fictional non-human or artificial-system questions.",
          el: "Επίδειξη μητρώου υποθέσεων για φανταστικά ερωτήματα σχετικά με μη ανθρώπινα ή τεχνητά συστήματα.",
        },
        {
          en: "A fixed claim-evidence-alternative-hypothesis card that keeps target classes separate.",
          el: "Μια σταθερή κάρτα ισχυρισμού, τεκμηρίου και εναλλακτικής υπόθεσης που διατηρεί χωριστές τις κατηγορίες στόχων.",
        },
        {
          en: "Species- or system-specific theory, welfare governance, valid measures, and expert interdisciplinary review.",
          el: "Θεωρία ειδική για είδος ή σύστημα, διακυβέρνηση ευζωίας, έγκυρα μέτρα και διεπιστημονικός έλεγχος ειδικών.",
        },
        {
          en: "Consciousness, sentience, welfare, moral-status, or personhood conclusions remain unavailable.",
          el: "Συμπεράσματα για συνείδηση, αισθαντικότητα, ευζωία, ηθικό καθεστώς ή προσωπικότητα παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "experience-atlas",
        "LAB-06",
        { en: "Experience Atlas", el: "Άτλαντας Εμπειρίας" },
        {
          en: "Demonstrate a reviewed-project description schema using fictional entries.",
          el: "Επίδειξη σχήματος περιγραφής ελεγμένου έργου με φανταστικές εγγραφές.",
        },
        {
          en: "A fixed project card separating description, method, provenance, interpretation, and uncertainty.",
          el: "Μια σταθερή κάρτα έργου που διαχωρίζει περιγραφή, μέθοδο, προέλευση, ερμηνεία και αβεβαιότητα.",
        },
        {
          en: "Approved project scope, consent basis, controlled vocabulary, reviewer accountability, and publication policy.",
          el: "Εγκεκριμένο πεδίο έργου, βάση συγκατάθεσης, ελεγχόμενο λεξιλόγιο, λογοδοσία αξιολογητή και πολιτική δημοσίευσης.",
        },
        {
          en: "Participant profiling, clinical mapping, identity search, case comparison, and population inference remain unavailable.",
          el: "Η κατάρτιση προφίλ συμμετεχόντων, η κλινική χαρτογράφηση, η αναζήτηση ταυτότητας, η σύγκριση περιστατικών και η πληθυσμιακή εξαγωγή συμπερασμάτων παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "open-psi-protocol-builder",
        "LAB-07",
        {
          en: "Open Psi Protocol Builder",
          el: "Ανοικτός Δημιουργός Πρωτοκόλλου Psi",
        },
        {
          en: "Demonstrate preregistration-shaped fields for a fictional extraordinary-claim protocol.",
          el: "Επίδειξη πεδίων μορφής προεγγραφής για ένα φανταστικό πρωτόκολλο εξαιρετικού ισχυρισμού.",
        },
        {
          en: "A fixed protocol outline separating hypothesis, controls, exclusions, analysis, stopping rule, and replication plan.",
          el: "Ένα σταθερό περίγραμμα πρωτοκόλλου που διαχωρίζει υπόθεση, ελέγχους, αποκλεισμούς, ανάλυση, κανόνα διακοπής και σχέδιο επανάληψης.",
        },
        {
          en: "Independent scientific review, ethics approval where applicable, method expertise, exact materials, and preregistration custody.",
          el: "Ανεξάρτητος επιστημονικός έλεγχος, δεοντολογική έγκριση όπου απαιτείται, μεθοδολογική τεχνογνωσία, ακριβές υλικό και φύλαξη προεγγραφής.",
        },
        {
          en: "Protocol approval, recruitment, random-event execution, evidential grading, and extraordinary-claim validation remain unavailable.",
          el: "Η έγκριση πρωτοκόλλου, η στρατολόγηση, η εκτέλεση τυχαίων συμβάντων, η βαθμολόγηση τεκμηρίων και η επικύρωση εξαιρετικού ισχυρισμού παραμένουν μη διαθέσιμα.",
        },
      ),
    ]),
  },
  {
    id: "consortium",
    code: "TRACK-CON",
    title: { en: "Consortium concepts", el: "Έννοιες κοινοπραξίας" },
    summary: {
      en: "Governance-shaped previews for shared registries and collaboration without institutions, agreements, permissions, or federation.",
      el: "Προεπισκοπήσεις διακυβέρνησης για κοινά μητρώα και συνεργασία χωρίς ιδρύματα, συμφωνίες, άδειες ή ομοσπονδία.",
    },
    boundary: {
      en: "A consortium demo shows dependency structure only. It creates no member, agreement, permission, endorsement, or shared-data authority.",
      el: "Μια επίδειξη κοινοπραξίας δείχνει μόνο τη δομή εξαρτήσεων. Δεν δημιουργεί μέλος, συμφωνία, άδεια, υποστήριξη ή εξουσία κοινής χρήσης δεδομένων.",
    },
    records: Object.freeze([
      record(
        "instrument-permission-registry",
        "CON-01",
        { en: "Instrument Permission Registry", el: "Μητρώο Αδειών Οργάνων" },
        {
          en: "Demonstrate use-scoped permission evidence through the real NGSE/PsycTESTS resolution without reproducing test items.",
          el: "Επίδειξη τεκμηρίων άδειας ανά χρήση μέσω της πραγματικής επίλυσης NGSE/PsycTESTS χωρίς αναπαραγωγή στοιχείων του τεστ.",
        },
        {
          en: "A fixed metadata case separating intended use, evidence source, documented scope, retained restriction, resolution trail, and next action.",
          el: "Μια σταθερή περίπτωση μεταδεδομένων που διαχωρίζει προβλεπόμενη χρήση, πηγή τεκμηρίου, τεκμηριωμένο πεδίο, διατηρούμενο περιορισμό, διαδρομή επίλυσης και επόμενη ενέργεια.",
        },
        {
          en: "Current source verification, exact intended-use review, evidence custody, rights-holder clarification where needed, and accountable confirmation.",
          el: "Επαλήθευση τρέχουσας πηγής, έλεγχος ακριβούς προβλεπόμενης χρήσης, φύλαξη τεκμηρίου, διευκρίνιση δικαιούχου όπου χρειάζεται και υπεύθυνη επιβεβαίωση.",
        },
        {
          en: "Item storage, licence grant, permission decision, reuse authorization, and rights-holder representation remain unavailable.",
          el: "Η αποθήκευση στοιχείων, η χορήγηση άδειας, η απόφαση άδειας, η εξουσιοδότηση επαναχρησιμοποίησης και η εκπροσώπηση δικαιούχου παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "open-research-incubator",
        "CON-02",
        {
          en: "Open Research Incubator",
          el: "Ανοικτή Ερευνητική Θερμοκοιτίδα",
        },
        {
          en: "Demonstrate a governance-first intake state machine with a fictional proposal.",
          el: "Επίδειξη μηχανής καταστάσεων εισαγωγής με προτεραιότητα στη διακυβέρνηση και φανταστική πρόταση.",
        },
        {
          en: "A fixed intake card showing scope screen, conflicts, required reviewers, dependencies, and stopped state.",
          el: "Μια σταθερή κάρτα εισαγωγής που δείχνει έλεγχο πεδίου, συγκρούσεις, απαιτούμενους αξιολογητές, εξαρτήσεις και κατάσταση διακοπής.",
        },
        {
          en: "Named accountable organization, intake policy, reviewer independence, confidentiality, funding rules, and appeal route.",
          el: "Κατονομασμένος υπεύθυνος οργανισμός, πολιτική εισαγωγής, ανεξαρτησία αξιολογητών, εμπιστευτικότητα, κανόνες χρηματοδότησης και οδός προσφυγής.",
        },
        {
          en: "Proposal submission, matchmaking, funding, ethics review, publication decision, and recruitment remain unavailable.",
          el: "Η υποβολή πρότασης, η αντιστοίχιση, η χρηματοδότηση, η δεοντολογική αξιολόγηση, η απόφαση δημοσίευσης και η στρατολόγηση παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "experience-atlas-federation",
        "CON-03",
        {
          en: "Experience Atlas federation",
          el: "Ομοσπονδία Άτλαντα Εμπειρίας",
        },
        {
          en: "Demonstrate a fictional cross-institution dependency map without exchanging records.",
          el: "Επίδειξη φανταστικού χάρτη διαϊδρυματικών εξαρτήσεων χωρίς ανταλλαγή εγγραφών.",
        },
        {
          en: "A fixed node map for controller roles, schema versions, consent scope, transfer basis, and revocation.",
          el: "Ένας σταθερός χάρτης κόμβων για ρόλους υπευθύνου, εκδόσεις σχήματος, πεδίο συγκατάθεσης, βάση διαβίβασης και ανάκληση.",
        },
        {
          en: "Institutional agreements, controller/processor decisions, lawful transfer basis, common governance, and incident coordination.",
          el: "Ιδρυματικές συμφωνίες, αποφάσεις υπευθύνου και εκτελούντος, νόμιμη βάση διαβίβασης, κοινή διακυβέρνηση και συντονισμός περιστατικών.",
        },
        {
          en: "Federation, discovery, synchronization, cross-institution search, and data transfer remain unavailable.",
          el: "Η ομοσπονδία, η ανακάλυψη, ο συγχρονισμός, η διαϊδρυματική αναζήτηση και η διαβίβαση δεδομένων παραμένουν μη διαθέσιμα.",
        },
      ),
      record(
        "instrument-permission-registry-federation",
        "CON-04",
        {
          en: "Permission Registry federation",
          el: "Ομοσπονδία Μητρώου Αδειών",
        },
        {
          en: "Demonstrate how institutions could reference permission evidence without treating a shared flag as a licence.",
          el: "Επίδειξη του τρόπου αναφοράς τεκμηρίων άδειας από ιδρύματα χωρίς αντιμετώπιση μιας κοινής ένδειξης ως άδειας.",
        },
        {
          en: "A fixed cross-reference card with issuer, holder, verification date, scope mismatch, and local-review requirement.",
          el: "Μια σταθερή κάρτα διασταύρωσης με εκδότη, κάτοχο, ημερομηνία επαλήθευσης, ασυμφωνία πεδίου και απαίτηση τοπικού ελέγχου.",
        },
        {
          en: "Common evidence standard, issuer authentication, institutional agreements, dispute process, and local legal review.",
          el: "Κοινό πρότυπο τεκμηρίων, αυθεντικοποίηση εκδότη, ιδρυματικές συμφωνίες, διαδικασία διαφορών και τοπικός νομικός έλεγχος.",
        },
        {
          en: "Shared permission, validation, translation approval, consortium endorsement, and automatic reuse remain unavailable.",
          el: "Η κοινή άδεια, η επικύρωση, η έγκριση μετάφρασης, η υποστήριξη κοινοπραξίας και η αυτόματη επαναχρησιμοποίηση παραμένουν μη διαθέσιμα.",
        },
      ),
    ]),
  },
  {
    id: "real-study",
    code: "TRACK-STUDY",
    title: { en: "Real-study readiness", el: "Ετοιμότητα πραγματικής μελέτης" },
    summary: {
      en: "A fail-closed rehearsal of the evidence that an exact study version would need before recruitment could be considered.",
      el: "Μια πρόβα κλειστής αποτυχίας των τεκμηρίων που θα χρειαζόταν μια ακριβής έκδοση μελέτης πριν εξεταστεί η στρατολόγηση.",
    },
    boundary: {
      en: "The rehearsal cannot accept a protocol or close a gate. Every status is a fixed synthetic example and recruitment remains disabled.",
      el: "Η πρόβα δεν μπορεί να δεχθεί πρωτόκολλο ή να κλείσει πύλη. Κάθε κατάσταση είναι σταθερό συνθετικό παράδειγμα και η στρατολόγηση παραμένει απενεργοποιημένη.",
    },
    records: Object.freeze([
      record(
        "exact-study-readiness-rehearsal",
        "STUDY-01",
        {
          en: "Exact-study readiness rehearsal",
          el: "Πρόβα ετοιμότητας ακριβούς μελέτης",
        },
        {
          en: "Demonstrate why foundation code cannot authorize an exact study to recruit.",
          el: "Επίδειξη του γιατί ο κώδικας θεμελίωσης δεν μπορεί να εξουσιοδοτήσει μια ακριβή μελέτη για στρατολόγηση.",
        },
        {
          en: "A fixed blocked-gate card for sponsor, investigator, ethics/science, jurisdiction, privacy, materials, lifecycle, accessibility, and operations.",
          el: "Μια σταθερή κάρτα αποκλεισμένων πυλών για χορηγό, ερευνητή, δεοντολογία/επιστήμη, δικαιοδοσία, ιδιωτικότητα, υλικό, κύκλο ζωής, προσβασιμότητα και λειτουργία.",
        },
        {
          en: "Exact accountable owners and signed, current, mutually consistent evidence for every applicable launch condition.",
          el: "Ακριβείς υπεύθυνοι και υπογεγραμμένα, ισχύοντα, αμοιβαία συνεπή τεκμήρια για κάθε εφαρμοστέα συνθήκη έναρξης.",
        },
        {
          en: "Protocol intake, ethics approval, consent collection, allocation, response ingestion, recruitment, and participant contact remain unavailable.",
          el: "Η λήψη πρωτοκόλλου, η δεοντολογική έγκριση, η συλλογή συγκατάθεσης, η κατανομή, η λήψη απαντήσεων, η στρατολόγηση και η επικοινωνία με συμμετέχοντες παραμένουν μη διαθέσιμα.",
        },
      ),
    ]),
  },
  {
    id: "launch",
    code: "TRACK-LAUNCH",
    title: {
      en: "Institutional and public launch",
      el: "Ιδρυματική και δημόσια έναρξη",
    },
    summary: {
      en: "A fail-closed deployment-readiness rehearsal that separates repository evidence from accountable operational evidence.",
      el: "Μια πρόβα ετοιμότητας ανάπτυξης με κλειστή αποτυχία που διαχωρίζει τα τεκμήρια αποθετηρίου από τα υπεύθυνα λειτουργικά τεκμήρια.",
    },
    boundary: {
      en: "A launch demo cannot certify production readiness. External review, named operators, contracts, drills, and deployment evidence remain mandatory.",
      el: "Μια επίδειξη έναρξης δεν μπορεί να πιστοποιήσει ετοιμότητα παραγωγής. Εξωτερικός έλεγχος, κατονομασμένοι χειριστές, συμβάσεις, ασκήσεις και τεκμήρια ανάπτυξης παραμένουν υποχρεωτικά.",
    },
    records: Object.freeze([
      record(
        "institutional-launch-readiness-rehearsal",
        "LAUNCH-01",
        {
          en: "Institutional launch rehearsal",
          el: "Πρόβα ιδρυματικής έναρξης",
        },
        {
          en: "Demonstrate the distinction between green repository checks and production operational readiness.",
          el: "Επίδειξη της διάκρισης μεταξύ πράσινων ελέγχων αποθετηρίου και λειτουργικής ετοιμότητας παραγωγής.",
        },
        {
          en: "A fixed blocked-gate card for identity/MFA, durable services, backup/PITR, monitoring/on-call, incident drills, penetration testing, legal closure, and bilingual assistive-technology review.",
          el: "Μια σταθερή κάρτα αποκλεισμένων πυλών για ταυτότητα/MFA, ανθεκτικές υπηρεσίες, αντίγραφα/PITR, παρακολούθηση/εφημερία, ασκήσεις περιστατικών, έλεγχο διείσδυσης, νομική ολοκλήρωση και δίγλωσσο έλεγχο υποστηρικτικής τεχνολογίας.",
        },
        {
          en: "Named accountable operators, production credentials, contracts, external assessments, restore evidence, support procedures, and approved release decision.",
          el: "Κατονομασμένοι υπεύθυνοι χειριστές, διαπιστευτήρια παραγωγής, συμβάσεις, εξωτερικές αξιολογήσεις, τεκμήρια επαναφοράς, διαδικασίες υποστήριξης και εγκεκριμένη απόφαση κυκλοφορίας.",
        },
        {
          en: "Production-readiness certification, public beta, institutional onboarding, real-study enablement, and launch authorization remain unavailable.",
          el: "Η πιστοποίηση ετοιμότητας παραγωγής, η δημόσια beta, η ένταξη ιδρυμάτων, η ενεργοποίηση πραγματικής μελέτης και η εξουσιοδότηση έναρξης παραμένουν μη διαθέσιμα.",
        },
      ),
    ]),
  },
]);

export const programmeDemoRecordIds = Object.freeze(
  programmeTracks.flatMap((track) => track.records.map((entry) => entry.id)),
);

export function resolveProgrammeDemo(
  trackId: ProgrammeTrackId,
  recordId?: string,
) {
  const track = programmeTracks.find((entry) => entry.id === trackId);
  if (!track) throw new Error(`Unknown programme track: ${trackId}`);
  const selected = recordId
    ? track.records.find((entry) => entry.id === recordId)
    : track.records[0];
  if (!selected) {
    throw new Error(`Unknown programme demo record: ${recordId}`);
  }
  return Object.freeze({
    id: `programme-readiness.${track.id}.${selected.id}`,
    track,
    record: selected,
  });
}

export type ProgrammeReadinessCopy = Readonly<{
  title: string;
  introduction: string;
  status: string;
  directoryLink: string;
  boundaryTitle: string;
  boundaryBody: string;
  trackTitle: string;
  trackMicroLabel: string;
  trackBody: string;
  trackSelectLabel: string;
  recordSelectLabel: string;
  loadLabel: string;
  previewTitle: string;
  previewIntro: string;
  selectedTrackLabel: string;
  recordCodeLabel: string;
  purposeTitle: string;
  demoTitle: string;
  evidenceTitle: string;
  blockedTitle: string;
  inventoryTitle: string;
  portfolioMicroLabel: string;
  inventoryBody: string;
  constellationTitle: string;
  constellationMicroLabel: string;
  constellationBody: string;
  constellationSequenceNote: string;
  constellationSelectLabel: string;
  localTitle: string;
  localBody: string;
}>;

const pageCopy: Readonly<
  Record<ProgrammeReadinessLocale, ProgrammeReadinessCopy>
> = {
  en: {
    title: "Programme Readiness Demonstrator",
    introduction:
      "Explore fixed demonstration records for the remaining laboratory, consortium, real-study, and launch programmes without activating an operational service.",
    status:
      "Synthetic demonstrations only — every operational programme remains blocked",
    directoryLink: "Open the readiness demonstrator",
    boundaryTitle: "Demo availability is not programme readiness",
    boundaryBody:
      "This surface contains reviewed fixed text only. It cannot receive a proposal, protocol, case, participant record, dataset, instrument, file, institution, permission, approval, credential, or launch evidence. A selection changes only the current page view.",
    trackTitle: "Choose a demonstration track",
    trackMicroLabel: "TRACK · FIXED DEMO",
    trackBody:
      "The four tracks keep laboratory exploration, consortium governance, exact-study readiness, and institutional launch readiness separate.",
    trackSelectLabel: "Demonstration track",
    recordSelectLabel: "Fixed demonstration record",
    loadLabel: "Inspect demo boundary",
    previewTitle: "Synthetic programme preview",
    previewIntro:
      "The readout shows what the fixed demo illustrates, what accountable evidence would still be required, and which operation remains unavailable.",
    selectedTrackLabel: "Selected track",
    recordCodeLabel: "Stable demo code",
    purposeTitle: "Intended teaching purpose",
    demoTitle: "What this demo shows",
    evidenceTitle: "External evidence still required",
    blockedTitle: "Operational action still blocked",
    inventoryTitle: "Activated demo portfolio",
    portfolioMicroLabel: "PORTFOLIO · DEMO AVAILABLE",
    inventoryBody:
      "Every named deferred backlog concept appears below as a fixed demo record. The real-study and launch tracks add one fail-closed readiness rehearsal each.",
    constellationTitle: "Future programme constellation",
    constellationMicroLabel: "SCALE · THIRTEEN FIXED DEMOS",
    constellationBody:
      "Select any node to inspect the same fixed demo, accountable evidence requirement, and blocked operation shown above. The four regions communicate portfolio scale without scoring readiness.",
    constellationSequenceNote:
      "Spatial grouping is a presentation aid only. It does not assert that one record depends on, authorizes, validates, or leads to another.",
    constellationSelectLabel: "Inspect constellation node",
    localTitle: "Local, non-operational boundary",
    localBody:
      "Selections remain in current page memory and are neither submitted nor persisted. No network request, database write, account, analytics event, workflow transition, approval, recruitment action, or launch action is created.",
  },
  el: {
    title: "Επίδειξη Ετοιμότητας Προγραμμάτων",
    introduction:
      "Εξερευνήστε σταθερές εγγραφές επίδειξης για τα υπόλοιπα εργαστηριακά, κοινοπρακτικά, πραγματικής μελέτης και έναρξης προγράμματα χωρίς ενεργοποίηση λειτουργικής υπηρεσίας.",
    status:
      "Μόνο συνθετικές επιδείξεις — κάθε λειτουργικό πρόγραμμα παραμένει αποκλεισμένο",
    directoryLink: "Άνοιγμα επιδεικτικού ετοιμότητας",
    boundaryTitle:
      "Η διαθεσιμότητα επίδειξης δεν είναι ετοιμότητα προγράμματος",
    boundaryBody:
      "Αυτή η επιφάνεια περιέχει μόνο ελεγμένο σταθερό κείμενο. Δεν μπορεί να δεχθεί πρόταση, πρωτόκολλο, περιστατικό, εγγραφή συμμετέχοντα, σύνολο δεδομένων, όργανο, αρχείο, ίδρυμα, άδεια, έγκριση, διαπιστευτήριο ή τεκμήριο έναρξης. Μια επιλογή αλλάζει μόνο την τρέχουσα προβολή σελίδας.",
    trackTitle: "Επιλέξτε διαδρομή επίδειξης",
    trackMicroLabel: "ΔΙΑΔΡΟΜΗ · ΣΤΑΘΕΡΗ ΕΠΙΔΕΙΞΗ",
    trackBody:
      "Οι τέσσερις διαδρομές διατηρούν χωριστά την εργαστηριακή εξερεύνηση, την κοινοπρακτική διακυβέρνηση, την ετοιμότητα ακριβούς μελέτης και την ιδρυματική ετοιμότητα έναρξης.",
    trackSelectLabel: "Διαδρομή επίδειξης",
    recordSelectLabel: "Σταθερή εγγραφή επίδειξης",
    loadLabel: "Έλεγχος ορίου επίδειξης",
    previewTitle: "Συνθετική προεπισκόπηση προγράμματος",
    previewIntro:
      "Η ανάγνωση δείχνει τι παρουσιάζει η σταθερή επίδειξη, ποια υπεύθυνα τεκμήρια θα εξακολουθούσαν να απαιτούνται και ποια λειτουργία παραμένει μη διαθέσιμη.",
    selectedTrackLabel: "Επιλεγμένη διαδρομή",
    recordCodeLabel: "Σταθερός κωδικός επίδειξης",
    purposeTitle: "Προβλεπόμενος διδακτικός σκοπός",
    demoTitle: "Τι δείχνει αυτή η επίδειξη",
    evidenceTitle: "Εξωτερικά τεκμήρια που εξακολουθούν να απαιτούνται",
    blockedTitle: "Λειτουργική ενέργεια που παραμένει αποκλεισμένη",
    inventoryTitle: "Ενεργοποιημένο χαρτοφυλάκιο επιδείξεων",
    portfolioMicroLabel: "ΧΑΡΤΟΦΥΛΑΚΙΟ · ΔΙΑΘΕΣΙΜΗ ΕΠΙΔΕΙΞΗ",
    inventoryBody:
      "Κάθε κατονομασμένη αναβληθείσα έννοια του μητρώου εμφανίζεται παρακάτω ως σταθερή εγγραφή επίδειξης. Οι διαδρομές πραγματικής μελέτης και έναρξης προσθέτουν από μία πρόβα ετοιμότητας με κλειστή αποτυχία.",
    constellationTitle: "Αστερισμός μελλοντικών προγραμμάτων",
    constellationMicroLabel: "ΚΛΙΜΑΚΑ · ΔΕΚΑΤΡΕΙΣ ΣΤΑΘΕΡΕΣ ΕΠΙΔΕΙΞΕΙΣ",
    constellationBody:
      "Επιλέξτε οποιονδήποτε κόμβο για να εξετάσετε την ίδια σταθερή επίδειξη, την απαίτηση υπεύθυνων τεκμηρίων και την αποκλεισμένη λειτουργία που εμφανίζονται παραπάνω. Οι τέσσερις περιοχές επικοινωνούν την κλίμακα του χαρτοφυλακίου χωρίς βαθμολόγηση ετοιμότητας.",
    constellationSequenceNote:
      "Η χωρική ομαδοποίηση είναι μόνο βοήθημα παρουσίασης. Δεν ισχυρίζεται ότι μία εγγραφή εξαρτάται από, εξουσιοδοτεί, επικυρώνει ή οδηγεί σε άλλη.",
    constellationSelectLabel: "Εξέταση κόμβου αστερισμού",
    localTitle: "Τοπικό, μη λειτουργικό όριο",
    localBody:
      "Οι επιλογές παραμένουν στη μνήμη της τρέχουσας σελίδας και ούτε υποβάλλονται ούτε αποθηκεύονται. Δεν δημιουργείται αίτημα δικτύου, εγγραφή βάσης δεδομένων, λογαριασμός, συμβάν αναλυτικών, μετάβαση ροής εργασίας, έγκριση, ενέργεια στρατολόγησης ή ενέργεια έναρξης.",
  },
};

export function getProgrammeReadinessCopy(
  locale: ProgrammeReadinessLocale,
): ProgrammeReadinessCopy {
  return pageCopy[locale];
}
