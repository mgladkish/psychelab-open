export const publicDirectoryKeys = [
  "research",
  "evidence",
  "changelog",
  "people",
] as const;

export type PublicDirectoryKey = (typeof publicDirectoryKeys)[number];
export type PublicDirectoryLocale = "en" | "el";

type PublicDirectorySection = Readonly<{
  id: string;
  title: string;
  paragraphs: readonly string[];
}>;

export type PublicDirectoryContent = Readonly<{
  metadata: Readonly<{
    title: string;
    description: string;
  }>;
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  sections: readonly PublicDirectorySection[];
  callout: Readonly<{
    label: string;
    title: string;
    body: string;
  }>;
}>;

type LocalizedPublicDirectories = Readonly<
  Record<PublicDirectoryKey, PublicDirectoryContent>
>;

const english = {
  research: {
    metadata: {
      title: "Research directory | PsycheLab Open",
      description:
        "Current formal-research availability and the boundary around PsycheLab Open's synthetic software preview.",
    },
    eyebrow: "Research directory",
    title: "No studies are recruiting",
    introduction:
      "PsycheLab Open has not governance-published a formal study for participation. This directory therefore contains no live studies, enrolment links, consent flow or participant task.",
    status: "No live recruitment · No participant data collection",
    sections: [
      {
        id: "research-availability",
        title: "What is available now",
        paragraphs: [
          "There are no open, paused or completed formal studies published in this directory.",
          "A synthetic, local-only software preview is available to exercise routing and acknowledgement screens. It is not a study and does not accept participant data.",
        ],
      },
      {
        id: "research-publication-threshold",
        title: "What would make a study appear",
        paragraphs: [
          "A real listing would need an exact locked study version, bilingual participant documents, applicable governance evidence and an enabled operational route.",
          "Passing automated repository checks is technical evidence only. It cannot substitute for scientific, ethics, privacy, accessibility or operational review.",
        ],
      },
      {
        id: "research-separation",
        title: "Education remains separate",
        paragraphs: [
          "Using an educational module does not enrol anyone in research, and educational activity is not silently reused as research data.",
          "If formal recruitment is published later, participation must remain an explicit, study-specific choice.",
        ],
      },
    ],
    callout: {
      label: "Boundary",
      title: "Software preview only",
      body: "The linked preview uses a synthetic fixture, stays local to the browser workflow and performs no research-data write. Opening it is not consent and is not research participation.",
    },
  },
  evidence: {
    metadata: {
      title: "Sources, software, and open questions | PsycheLab Open",
      description:
        "Inspect what the tools are based on, what software checks establish, and what still needs independent evaluation.",
    },
    eyebrow: "PsycheLab Open",
    title: "Sources, software, and open questions",
    introduction:
      "Inspect what the tools are based on, what software checks establish, and what still needs independent evaluation.",
    status: "Author-curated · Independent academic review pending",
    sections: [
      {
        id: "evidence-science",
        title: "Scientific support",
        paragraphs: [
          "Sources support specific methodological principles, with stated assumptions and exceptions. They do not validate every rule or establish the effectiveness of this implementation.",
        ],
      },
      {
        id: "evidence-software",
        title: "Software verification",
        paragraphs: [
          "Domain checks cover selected rules, calculations, bilingual equivalence and interface behaviour. A passing software test is evidence about that behaviour in that environment.",
        ],
      },
      {
        id: "evidence-learning",
        title: "Learning outcomes",
        paragraphs: [
          "No measured improvement in student learning is claimed. The proposed evaluation compares interactive feedback with equivalent static guidance on new, unassisted cases.",
        ],
      },
      {
        id: "evidence-review",
        title: "Review and corrections",
        paragraphs: [
          "Editor: Mark, student creator. Revision: 16 September 2026. Independent academic review: pending. No faculty endorsement is implied.",
          "Use the source links below to inspect the implementation and report a correction with the tool name, selected inputs, expected behaviour, and supporting reference. Do not include personal questionnaire answers.",
        ],
      },
    ],
    callout: {
      label: "Scope",
      title: "Keep the evidence types separate",
      body: "Cited sources, software correctness, and learning effectiveness answer different questions. None substitutes for the others.",
    },
  },
  people: {
    metadata: {
      title: "The person behind PsycheLab | PsycheLab Open",
      description:
        "Mark is the student creator of PsycheLab, developed alongside his psychology studies.",
    },
    eyebrow: "PsycheLab Open",
    title: "The person behind PsycheLab",
    introduction:
      "Mark is the student creator of PsycheLab, developed alongside his psychology studies.",
    status: "Student-created · No faculty endorsement claimed",
    sections: [
      {
        id: "people-creator",
        title: "Mark · Student creator",
        paragraphs: [
          "Responsible for selecting the learning problems, finding sources, designing the workflows, deciding what to build, and building it.",
        ],
      },
      {
        id: "people-review",
        title: "Independent review remains open",
        paragraphs: [
          "No named faculty reviewer or institutional endorsement is claimed. Authorship, software contributions, and academic review are different roles.",
        ],
      },
      {
        id: "people-responsibility",
        title: "What this project is asking for",
        paragraphs: [
          "Substantive feedback on a focused set of methodological rules, bilingual cases, usability and a feasible learning evaluation.",
        ],
      },
    ],
    callout: {
      label: "Scope",
      title: "A prototype inviting critique",
      body: "A functioning tool is a starting point for academic evaluation, not proof of scientific validity.",
    },
  },
  changelog: {
    metadata: {
      title: "Changes that matter to learners | PsycheLab Open",
      description:
        "Dated changes to the tools and the learning experience. Entries describe the code version, not a claim about which version is deployed.",
    },
    eyebrow: "PsycheLab Open",
    title: "Changes that matter to learners",
    introduction:
      "Dated changes to the tools and the learning experience. Entries describe the code version, not a claim about which version is deployed.",
    status: "16 September 2026 · Audit remediation",
    sections: [
      {
        id: "changelog-correctness",
        title: "16 September 2026 · Clearer methodological feedback",
        paragraphs: [
          "Evidence Ladder separates the requirements of a claim from what selected evidence supports. Claim–Source Auditor starts evidence judgements as unknown and requires deliberate assessment.",
          "Robust standard errors retain the same fitted coefficient. Impossible recruitment is shown as non-estimable in dependent budget totals. Research-design feedback handles English and Greek negation consistently.",
        ],
      },
      {
        id: "changelog-learning",
        title: "16 September 2026 · A shorter path to practice",
        paragraphs: [
          "Added an inspect–revise–transfer exercise and a focused faculty walkthrough. Research-design reports prioritise three concerns and reveal the full audit trail on demand.",
        ],
      },
      {
        id: "changelog-design",
        title: "16 September 2026 · Light and dark themes",
        paragraphs: [
          "A Hex-inspired shared theme introduces spacious sans-serif typography, pale surfaces, purple accents, and quieter borders. The theme follows the system until a preference is saved.",
        ],
      },
      {
        id: "changelog-transparency",
        title: "16 September 2026 · More inspectable scope",
        paragraphs: [
          "Updated global IPIP wording, identified the student creator, separated scientific sources from software verification and learning evidence, and added usable source and correction links.",
        ],
      },
    ],
    callout: {
      label: "Scope",
      title: "Academic review is a separate step",
      body: "These changes do not imply a study approval, instrument validation, or measured improvement in learning.",
    },
  },
} as const satisfies LocalizedPublicDirectories;

const greek = {
  research: {
    metadata: {
      title: "Κατάλογος ερευνών | PsycheLab Open",
      description:
        "Η τρέχουσα διαθεσιμότητα επίσημων ερευνών και τα όρια της συνθετικής προεπισκόπησης λογισμικού της PsycheLab Open.",
    },
    eyebrow: "Κατάλογος ερευνών",
    title: "Καμία μελέτη δεν δέχεται συμμετοχές",
    introduction:
      "Η PsycheLab Open δεν έχει δημοσιεύσει μέσω της διαδικασίας διακυβέρνησης επίσημη μελέτη για συμμετοχή. Επομένως, αυτός ο κατάλογος δεν περιέχει ενεργές μελέτες, συνδέσμους εγγραφής, ροή συγκατάθεσης ή εργασία συμμετέχοντα.",
    status: "Καμία ενεργή στρατολόγηση · Καμία συλλογή δεδομένων συμμετεχόντων",
    sections: [
      {
        id: "research-availability",
        title: "Τι είναι διαθέσιμο τώρα",
        paragraphs: [
          "Δεν υπάρχουν ανοικτές, σε παύση ή ολοκληρωμένες επίσημες μελέτες δημοσιευμένες σε αυτόν τον κατάλογο.",
          "Διατίθεται μια συνθετική, αποκλειστικά τοπική προεπισκόπηση λογισμικού για τη δοκιμή της δρομολόγησης και των οθονών επιβεβαίωσης. Δεν είναι μελέτη και δεν δέχεται δεδομένα συμμετεχόντων.",
        ],
      },
      {
        id: "research-publication-threshold",
        title: "Τι απαιτείται για να εμφανιστεί μια μελέτη",
        paragraphs: [
          "Μια πραγματική καταχώριση θα χρειαζόταν ακριβή κλειδωμένη έκδοση μελέτης, δίγλωσσα έγγραφα συμμετεχόντων, τα απαιτούμενα τεκμήρια διακυβέρνησης και ενεργοποιημένη λειτουργική διαδρομή.",
          "Η επιτυχία των αυτοματοποιημένων ελέγχων του αποθετηρίου αποτελεί μόνο τεχνικό τεκμήριο. Δεν υποκαθιστά την επιστημονική ή δεοντολογική αξιολόγηση, την αξιολόγηση ιδιωτικότητας ή προσβασιμότητας, ούτε τη λειτουργική αξιολόγηση.",
        ],
      },
      {
        id: "research-separation",
        title: "Η εκπαίδευση παραμένει ξεχωριστή",
        paragraphs: [
          "Η χρήση μιας εκπαιδευτικής ενότητας δεν εγγράφει κανέναν σε έρευνα και η εκπαιδευτική δραστηριότητα δεν επαναχρησιμοποιείται σιωπηρά ως ερευνητικό δεδομένο.",
          "Αν δημοσιευτεί αργότερα επίσημη στρατολόγηση, η συμμετοχή πρέπει να παραμένει ρητή επιλογή για τη συγκεκριμένη μελέτη.",
        ],
      },
    ],
    callout: {
      label: "Όριο",
      title: "Μόνο προεπισκόπηση λογισμικού",
      body: "Η συνδεδεμένη προεπισκόπηση χρησιμοποιεί συνθετικό δοκίμιο, παραμένει τοπική στη ροή του προγράμματος περιήγησης και δεν εγγράφει ερευνητικά δεδομένα. Το άνοιγμά της δεν αποτελεί συγκατάθεση ούτε συμμετοχή σε έρευνα.",
    },
  },
  evidence: {
    metadata: {
      title: "Πηγές, λογισμικό και ανοιχτά ερωτήματα | PsycheLab Open",
      description:
        "Εξετάστε πού βασίζονται τα εργαλεία, τι τεκμηριώνουν οι έλεγχοι λογισμικού και τι χρειάζεται ανεξάρτητη αξιολόγηση.",
    },
    eyebrow: "PsycheLab Open",
    title: "Πηγές, λογισμικό και ανοιχτά ερωτήματα",
    introduction:
      "Εξετάστε πού βασίζονται τα εργαλεία, τι τεκμηριώνουν οι έλεγχοι λογισμικού και τι χρειάζεται ανεξάρτητη αξιολόγηση.",
    status: "Επιμέλεια δημιουργού · Ανεξάρτητη ακαδημαϊκή αξιολόγηση εκκρεμεί",
    sections: [
      {
        id: "evidence-science",
        title: "Επιστημονική τεκμηρίωση",
        paragraphs: [
          "Οι πηγές στηρίζουν συγκεκριμένες μεθοδολογικές αρχές, με παραδοχές και εξαιρέσεις. Δεν επικυρώνουν κάθε κανόνα ούτε την αποτελεσματικότητα της εφαρμογής.",
        ],
      },
      {
        id: "evidence-software",
        title: "Επαλήθευση λογισμικού",
        paragraphs: [
          "Οι έλεγχοι καλύπτουν συγκεκριμένους κανόνες, υπολογισμούς, γλωσσική ισοδυναμία και συμπεριφορές διεπαφής. Ένας επιτυχής έλεγχος αφορά τη συγκεκριμένη συμπεριφορά και το περιβάλλον εκτέλεσης.",
        ],
      },
      {
        id: "evidence-learning",
        title: "Μαθησιακά αποτελέσματα",
        paragraphs: [
          "Δεν προβάλλεται ισχυρισμός μετρημένης βελτίωσης της μάθησης. Η προτεινόμενη αξιολόγηση συγκρίνει διαδραστική ανατροφοδότηση με ισοδύναμη στατική καθοδήγηση σε νέες περιπτώσεις χωρίς βοήθεια.",
        ],
      },
      {
        id: "evidence-review",
        title: "Αξιολόγηση και διορθώσεις",
        paragraphs: [
          "Επιμέλεια: Mark, φοιτητής και δημιουργός. Αναθεώρηση: 16 Σεπτεμβρίου 2026. Ανεξάρτητη ακαδημαϊκή αξιολόγηση: εκκρεμεί. Δεν υπονοείται υποστήριξη από διδάσκοντα.",
          "Για διορθώσεις, αναφέρετε το εργαλείο, τις επιλεγμένες τιμές, την αναμενόμενη συμπεριφορά και τη σχετική πηγή. Μην περιλαμβάνετε προσωπικές απαντήσεις ερωτηματολογίων.",
        ],
      },
    ],
    callout: {
      label: "Όρια",
      title: "Διαφορετικά είδη τεκμηρίων",
      body: "Οι βιβλιογραφικές πηγές, η ορθότητα του λογισμικού και η μαθησιακή αποτελεσματικότητα απαντούν σε διαφορετικά ερωτήματα.",
    },
  },
  people: {
    metadata: {
      title: "Ο άνθρωπος πίσω από το PsycheLab | PsycheLab Open",
      description:
        "Ο Mark δημιούργησε το PsycheLab παράλληλα με τις σπουδές ψυχολογίας του.",
    },
    eyebrow: "PsycheLab Open",
    title: "Ο άνθρωπος πίσω από το PsycheLab",
    introduction:
      "Ο Mark δημιούργησε το PsycheLab παράλληλα με τις σπουδές ψυχολογίας του.",
    status: "Φοιτητικό έργο · Χωρίς ισχυρισμό ακαδημαϊκής έγκρισης",
    sections: [
      {
        id: "people-creator",
        title: "Mark · Φοιτητής και δημιουργός",
        paragraphs: [
          "Επέλεξε τα μαθησιακά προβλήματα, αναζήτησε πηγές, σχεδίασε τις ροές, αποφάσισε τι θα υλοποιηθεί και το υλοποίησε.",
        ],
      },
      {
        id: "people-review",
        title: "Η ανεξάρτητη αξιολόγηση εκκρεμεί",
        paragraphs: [
          "Δεν δηλώνεται επώνυμος ακαδημαϊκός αξιολογητής ή θεσμική υποστήριξη. Η δημιουργία, η συνεισφορά στο λογισμικό και η ακαδημαϊκή αξιολόγηση είναι διαφορετικοί ρόλοι.",
        ],
      },
      {
        id: "people-responsibility",
        title: "Τι ζητά το έργο",
        paragraphs: [
          "Ουσιαστική ανατροφοδότηση σε ένα περιορισμένο σύνολο μεθοδολογικών κανόνων, δίγλωσσων περιπτώσεων, χρηστικότητας και ένα εφικτό σχέδιο μαθησιακής αξιολόγησης.",
        ],
      },
    ],
    callout: {
      label: "Όρια",
      title: "Ένα πρωτότυπο ανοιχτό στην κριτική",
      body: "Ένα λειτουργικό εργαλείο είναι αφετηρία αξιολόγησης, όχι απόδειξη επιστημονικής εγκυρότητας.",
    },
  },
  changelog: {
    metadata: {
      title: "Αλλαγές χρήσιμες για τη μάθηση | PsycheLab Open",
      description:
        "Χρονολογημένες αλλαγές στα εργαλεία και στην εμπειρία μάθησης. Οι εγγραφές αφορούν τον κώδικα και όχι επιβεβαίωση της δημοσιευμένης έκδοσης.",
    },
    eyebrow: "PsycheLab Open",
    title: "Αλλαγές χρήσιμες για τη μάθηση",
    introduction:
      "Χρονολογημένες αλλαγές στα εργαλεία και στην εμπειρία μάθησης. Οι εγγραφές αφορούν τον κώδικα και όχι επιβεβαίωση της δημοσιευμένης έκδοσης.",
    status: "16 Σεπτεμβρίου 2026 · Διορθώσεις ελέγχου",
    sections: [
      {
        id: "changelog-correctness",
        title: "16 Σεπτεμβρίου 2026 · Σαφέστερη μεθοδολογική ανατροφοδότηση",
        paragraphs: [
          "Η Κλίμακα Τεκμηρίων διαχωρίζει τις απαιτήσεις του ισχυρισμού από την υποστήριξη των τεκμηρίων. Ο ελεγκτής πηγών ξεκινά με άγνωστες κρίσεις και απαιτεί συνειδητή αξιολόγηση.",
          "Τα ανθεκτικά τυπικά σφάλματα δεν αλλάζουν τον συντελεστή. Η ανέφικτη στρατολόγηση εμφανίζεται ως μη εκτιμήσιμη στον προϋπολογισμό. Ο έλεγχος σχεδιασμού αντιμετωπίζει ισοδύναμα την άρνηση στα ελληνικά και στα αγγλικά.",
        ],
      },
      {
        id: "changelog-learning",
        title: "16 Σεπτεμβρίου 2026 · Συντομότερη διαδρομή εξάσκησης",
        paragraphs: [
          "Προστέθηκε άσκηση εξέτασης, αναδιατύπωσης και μεταφοράς, μαζί με σύντομη παρουσίαση για διδάσκοντες. Οι αναφορές σχεδιασμού προβάλλουν πρώτα τρεις κύριες ανησυχίες.",
        ],
      },
      {
        id: "changelog-design",
        title: "16 Σεπτεμβρίου 2026 · Φωτεινό και σκοτεινό θέμα",
        paragraphs: [
          "Κοινό οπτικό σύστημα με αναφορά στο Hex: άνετη τυπογραφία sans-serif, απαλές επιφάνειες και μοβ τονισμοί. Το θέμα ακολουθεί το σύστημα έως ότου αποθηκευτεί προτίμηση.",
        ],
      },
      {
        id: "changelog-transparency",
        title: "16 Σεπτεμβρίου 2026 · Σαφέστερα όρια",
        paragraphs: [
          "Ενημερώθηκε η περιγραφή του IPIP, αναγνωρίζεται ο δημιουργός και διαχωρίζονται οι επιστημονικές πηγές, οι έλεγχοι λογισμικού και η μάθηση.",
        ],
      },
    ],
    callout: {
      label: "Όρια",
      title: "Η ακαδημαϊκή αξιολόγηση είναι ξεχωριστό βήμα",
      body: "Οι αλλαγές δεν συνεπάγονται έγκριση μελέτης, επικύρωση εργαλείου ή μετρημένη βελτίωση της μάθησης.",
    },
  },
} as const satisfies LocalizedPublicDirectories;

const publicDirectories = Object.freeze({ en: english, el: greek });

export function getPublicDirectoryContent(
  locale: PublicDirectoryLocale,
  key: PublicDirectoryKey,
): PublicDirectoryContent {
  return publicDirectories[locale][key];
}
