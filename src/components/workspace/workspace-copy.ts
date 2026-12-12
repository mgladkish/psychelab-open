import type { AppLocale } from "@/i18n/routing";
import type { WorkspaceScreenKey, WorkspaceSurface } from "@/domain/workspace";

type ScreenCopy = Readonly<{
  title: string;
  description: string;
}>;

type WorkspaceCopy = Readonly<{
  surface: Readonly<
    Record<WorkspaceSurface, { eyebrow: string; title: string }>
  >;
  navigation: string;
  signedInAs: string;
  organisation: string;
  role: string;
  protectedStatus: string;
  emptyTitle: string;
  emptyBody: string;
  adapterTitle: string;
  adapterBody: string;
  futureTitle: string;
  futureBody: string;
  unavailableTitle: string;
  unavailableBody: string;
  deniedTitle: string;
  deniedBody: string;
  membershipTitle: string;
  membershipBody: string;
  chooseOrganisation: string;
  signIn: string;
  returnHome: string;
  screens: Readonly<Record<WorkspaceScreenKey, ScreenCopy>>;
}>;

export const workspaceCopy: Readonly<Record<AppLocale, WorkspaceCopy>> = {
  en: {
    surface: {
      researcher: {
        eyebrow: "Protected researcher workspace",
        title: "Research governance workspace",
      },
      admin: {
        eyebrow: "Protected administrator workspace",
        title: "Platform governance console",
      },
    },
    navigation: "Workspace sections",
    signedInAs: "Signed in as",
    organisation: "Organisation",
    role: "Role",
    protectedStatus: "Private · no indexing · no public caching",
    emptyTitle: "No governed records are loaded",
    emptyBody:
      "This screen is ready for a tenant-scoped service projection. It does not infer an empty queue, expose synthetic operational counts, or bypass the domain workflow.",
    adapterTitle: "Durable workspace data is not connected",
    adapterBody:
      "The policy and workflow layer exists, but production PostgreSQL adapters and least-privilege service roles remain an explicit launch blocker. No action was attempted.",
    futureTitle: "This control arrives in the next phase",
    futureBody:
      "The route is reserved and protected, but the AI provider and cost-control subsystem is delivered in Phase 7. Core non-AI workflows remain available.",
    unavailableTitle: "Staff access cannot be verified",
    unavailableBody:
      "The authentication or staff directory service is unavailable. Access fails closed and no tenant information is shown.",
    deniedTitle: "You do not have access to this view",
    deniedBody:
      "The active account, organisation membership, role, or permission does not authorize this screen. The response does not reveal whether governed records exist.",
    membershipTitle: "Choose an organisation",
    membershipBody:
      "Your account has more than one active membership. Select the tenant context before opening a researcher screen.",
    chooseOrganisation: "Open workspace",
    signIn: "Staff sign in",
    returnHome: "Return to the public site",
    screens: {
      overview: {
        title: "Dashboard",
        description:
          "Lifecycle, recruitment, evidence, expiry, retention, and quality signals without unsafe small-cell disclosure.",
      },
      modules: {
        title: "Module management",
        description:
          "Review immutable module versions, bilingual parity, limitations, sources, and publication readiness.",
      },
      studies: {
        title: "Study builder",
        description:
          "Create structured drafts and amendments while published versions remain immutable.",
      },
      conditions: {
        title: "Conditions and randomisation",
        description:
          "Configure exact-version conditions and deterministic allocation definitions before independent review.",
      },
      instruments: {
        title: "Instrument registry",
        description:
          "Inspect exact instruments, language versions, evidence, constructs, tasks, and approval state.",
      },
      licences: {
        title: "Licence records",
        description:
          "Track permission dimensions, territory, context, attribution, expiry, and supplied evidence.",
      },
      citations: {
        title: "Citation library",
        description:
          "Maintain claim-scoped citations and evidence without turning a source into a validation badge.",
      },
      consent: {
        title: "Consent and debrief editor",
        description:
          "Author bilingual immutable document versions with exact hashes, choices, contacts, and review evidence.",
      },
      recruitment: {
        title: "Recruitment status",
        description:
          "Pause, resume, close, and inspect only through the approved study-version state machine.",
      },
      exports: {
        title: "Datasets and exports",
        description:
          "Request purpose-bound, field-allowlisted, independently approved encrypted export artifacts.",
      },
      aggregateResults: {
        title: "Aggregate-results review",
        description:
          "Review a separate privacy-preserving aggregate release; raw export artifacts can never be published here.",
      },
      aiUsage: {
        title: "AI usage and cost",
        description:
          "Inspect provider, quota, token, estimated-cost, circuit, and kill-switch state without prompt or response payloads.",
      },
      researchIntegrityReview: {
        title: "Research integrity review",
        description:
          "Rehearse provenance, conflicts, corrections, and appeal-reviewer separation over fictional records without deciding a real case.",
      },
      audit: {
        title: "Audit log",
        description:
          "Search append-only, redacted governance evidence within the active tenant permission boundary.",
      },
      users: {
        title: "Users and roles",
        description:
          "Manage platform authority separately from organisation membership and time-bound support access.",
      },
      instrumentApproval: {
        title: "Instrument approval",
        description:
          "Review exact-version evidence and licence restrictions without fabricating scientific approval.",
      },
      moduleApproval: {
        title: "Module approval",
        description:
          "Review bilingual content, evidence, limitations, safety, accessibility, and correction readiness.",
      },
      safetyReview: {
        title: "Safety review",
        description:
          "Inspect unresolved risks and accountable evidence; a platform administrator cannot override a hard gate.",
      },
      providerControls: {
        title: "Provider and quota controls",
        description:
          "Control optional AI providers, quotas, breakers, and hierarchical deny-precedence kill switches.",
      },
      supportAccess: {
        title: "Support-access log",
        description:
          "Approve and inspect case-bound, time-limited support grants with immutable access evidence.",
      },
    },
  },
  el: {
    surface: {
      researcher: {
        eyebrow: "Προστατευμένος χώρος ερευνητή",
        title: "Χώρος διακυβέρνησης έρευνας",
      },
      admin: {
        eyebrow: "Προστατευμένος χώρος διαχειριστή",
        title: "Κονσόλα διακυβέρνησης πλατφόρμας",
      },
    },
    navigation: "Ενότητες χώρου εργασίας",
    signedInAs: "Συνδεδεμένος χρήστης",
    organisation: "Οργανισμός",
    role: "Ρόλος",
    protectedStatus:
      "Ιδιωτικό · χωρίς ευρετηρίαση · χωρίς δημόσια προσωρινή αποθήκευση",
    emptyTitle: "Δεν έχουν φορτωθεί ελεγχόμενες εγγραφές",
    emptyBody:
      "Αυτή η οθόνη είναι έτοιμη για προβολή υπηρεσίας περιορισμένη στον οργανισμό. Δεν συμπεραίνει ότι μια ουρά είναι κενή, δεν εμφανίζει συνθετικούς λειτουργικούς αριθμούς και δεν παρακάμπτει τη ροή διακυβέρνησης.",
    adapterTitle: "Τα μόνιμα δεδομένα του χώρου εργασίας δεν έχουν συνδεθεί",
    adapterBody:
      "Το επίπεδο πολιτικής και ροής υπάρχει, αλλά οι παραγωγικοί προσαρμογείς PostgreSQL και οι ρόλοι υπηρεσίας ελάχιστου προνομίου παραμένουν ρητό εμπόδιο έναρξης. Δεν επιχειρήθηκε καμία ενέργεια.",
    futureTitle: "Αυτός ο έλεγχος παραδίδεται στην επόμενη φάση",
    futureBody:
      "Η διαδρομή είναι δεσμευμένη και προστατευμένη, αλλά το υποσύστημα παρόχων και ελέγχου κόστους ΤΝ παραδίδεται στη Φάση 7. Οι βασικές ροές χωρίς ΤΝ παραμένουν διαθέσιμες.",
    unavailableTitle: "Η πρόσβαση προσωπικού δεν μπορεί να επαληθευτεί",
    unavailableBody:
      "Η υπηρεσία ταυτοποίησης ή ο κατάλογος προσωπικού δεν είναι διαθέσιμος. Η πρόσβαση απορρίπτεται με ασφαλή τρόπο και δεν εμφανίζονται στοιχεία οργανισμού.",
    deniedTitle: "Δεν έχετε πρόσβαση σε αυτή την προβολή",
    deniedBody:
      "Ο ενεργός λογαριασμός, η συμμετοχή στον οργανισμό, ο ρόλος ή η άδεια δεν επιτρέπει αυτή την οθόνη. Η απόκριση δεν αποκαλύπτει αν υπάρχουν ελεγχόμενες εγγραφές.",
    membershipTitle: "Επιλέξτε οργανισμό",
    membershipBody:
      "Ο λογαριασμός σας έχει περισσότερες από μία ενεργές συμμετοχές. Επιλέξτε το πλαίσιο οργανισμού πριν ανοίξετε οθόνη ερευνητή.",
    chooseOrganisation: "Άνοιγμα χώρου εργασίας",
    signIn: "Σύνδεση προσωπικού",
    returnHome: "Επιστροφή στον δημόσιο ιστότοπο",
    screens: {
      overview: {
        title: "Πίνακας ελέγχου",
        description:
          "Κατάσταση κύκλου ζωής, στρατολόγησης, τεκμηρίων, λήξεων, διατήρησης και ποιότητας χωρίς επισφαλή αποκάλυψη μικρών ομάδων.",
      },
      modules: {
        title: "Διαχείριση ενοτήτων",
        description:
          "Έλεγχος αμετάβλητων εκδόσεων, γλωσσικής ισοτιμίας, περιορισμών, πηγών και ετοιμότητας δημοσίευσης.",
      },
      studies: {
        title: "Δημιουργία μελέτης",
        description:
          "Δημιουργία δομημένων προσχεδίων και τροποποιήσεων ενώ οι δημοσιευμένες εκδόσεις παραμένουν αμετάβλητες.",
      },
      conditions: {
        title: "Συνθήκες και τυχαιοποίηση",
        description:
          "Ρύθμιση συνθηκών ακριβούς έκδοσης και ορισμών αναπαραγώγιμης κατανομής πριν από ανεξάρτητο έλεγχο.",
      },
      instruments: {
        title: "Μητρώο εργαλείων",
        description:
          "Έλεγχος ακριβών εργαλείων, γλωσσικών εκδόσεων, τεκμηρίων, εννοιών, εργασιών και κατάστασης έγκρισης.",
      },
      licences: {
        title: "Αρχεία αδειών",
        description:
          "Παρακολούθηση διαστάσεων άδειας, επικράτειας, πλαισίου, αναφοράς προέλευσης, λήξης και παρεχόμενων τεκμηρίων.",
      },
      citations: {
        title: "Βιβλιοθήκη παραπομπών",
        description:
          "Διατήρηση παραπομπών και τεκμηρίων ανά ισχυρισμό χωρίς να μετατρέπεται μια πηγή σε σήμα εγκυρότητας.",
      },
      consent: {
        title: "Επεξεργασία συγκατάθεσης και τελικής ενημέρωσης",
        description:
          "Σύνταξη δίγλωσσων αμετάβλητων εκδόσεων με ακριβή αποτυπώματα, επιλογές, επαφές και τεκμήρια ελέγχου.",
      },
      recruitment: {
        title: "Κατάσταση στρατολόγησης",
        description:
          "Παύση, συνέχιση, κλείσιμο και επιθεώρηση μόνο μέσω της εγκεκριμένης μηχανής καταστάσεων έκδοσης μελέτης.",
      },
      exports: {
        title: "Σύνολα δεδομένων και εξαγωγές",
        description:
          "Αίτημα κρυπτογραφημένων τεχνουργημάτων με δηλωμένο σκοπό, επιτρεπτά πεδία και ανεξάρτητη έγκριση.",
      },
      aggregateResults: {
        title: "Έλεγχος συγκεντρωτικών αποτελεσμάτων",
        description:
          "Έλεγχος ξεχωριστής έκδοσης συγκεντρωτικών δεδομένων με προστασία ιδιωτικότητας· τα ακατέργαστα τεχνουργήματα εξαγωγής δεν δημοσιεύονται εδώ.",
      },
      aiUsage: {
        title: "Χρήση και κόστος ΤΝ",
        description:
          "Έλεγχος παρόχου, ορίων, διακριτικών, εκτιμώμενου κόστους, κυκλώματος και διακοπτών χωρίς περιεχόμενο προτροπών ή αποκρίσεων.",
      },
      researchIntegrityReview: {
        title: "Έλεγχος ακεραιότητας έρευνας",
        description:
          "Προσομοίωση προέλευσης, συγκρούσεων, διορθώσεων και διαχωρισμού ελεγκτή ένστασης με φανταστικά αρχεία, χωρίς απόφαση πραγματικής υπόθεσης.",
      },
      audit: {
        title: "Αρχείο ελέγχου",
        description:
          "Αναζήτηση αμετάβλητων και απογυμνωμένων τεκμηρίων διακυβέρνησης εντός των ορίων άδειας του ενεργού οργανισμού.",
      },
      users: {
        title: "Χρήστες και ρόλοι",
        description:
          "Διαχείριση εξουσίας πλατφόρμας χωριστά από συμμετοχές οργανισμών και χρονικά περιορισμένη πρόσβαση υποστήριξης.",
      },
      instrumentApproval: {
        title: "Έγκριση εργαλείων",
        description:
          "Έλεγχος τεκμηρίων ακριβούς έκδοσης και περιορισμών άδειας χωρίς επινόηση επιστημονικής έγκρισης.",
      },
      moduleApproval: {
        title: "Έγκριση ενοτήτων",
        description:
          "Έλεγχος δίγλωσσου περιεχομένου, τεκμηρίων, περιορισμών, ασφάλειας, προσβασιμότητας και ετοιμότητας διορθώσεων.",
      },
      safetyReview: {
        title: "Έλεγχος ασφάλειας",
        description:
          "Έλεγχος ανεπίλυτων κινδύνων και υπεύθυνων τεκμηρίων· ο διαχειριστής δεν μπορεί να παρακάμψει υποχρεωτική πύλη.",
      },
      providerControls: {
        title: "Έλεγχοι παρόχων και ορίων",
        description:
          "Έλεγχος προαιρετικών παρόχων ΤΝ, ορίων, κυκλωμάτων και ιεραρχικών διακοπτών με προτεραιότητα άρνησης.",
      },
      supportAccess: {
        title: "Αρχείο πρόσβασης υποστήριξης",
        description:
          "Έγκριση και επιθεώρηση πρόσβασης περιορισμένης σε υπόθεση και χρόνο με αμετάβλητα τεκμήρια.",
      },
    },
  },
};
