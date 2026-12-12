"use client";

import { useRef, useState } from "react";
import { ToolPageShell } from "@/components/tool-system";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type SupportedCase = Readonly<{
  title: string;
  scenario: string;
  claim: string;
  prompt: string;
  options: readonly string[];
  answer: number;
  explanation: string;
  rewriteHint: string;
  model: string;
  evidence: string;
}>;

const cases: Record<AppLocale, readonly SupportedCase[]> = {
  en: [
    {
      title: "When the items agree",
      scenario:
        "A fictional education team tries six questions about study confidence with one student sample. The questions have high internal consistency (Cronbach’s alpha = .94). The team has not examined whether the questions cover study confidence or relate to relevant external evidence.",
      claim:
        "“The high alpha proves that this is a valid measure of study confidence.”",
      prompt: "Which interpretation is best supported?",
      options: [
        "An alpha above .90 establishes validity for any use.",
        "The items cohere in this sample; the intended score interpretation still needs evidence.",
        "Internal consistency tells us nothing about measurement.",
      ],
      answer: 1,
      explanation:
        "Internal consistency concerns relationships among items in an administration. Validity concerns the evidence and theory supporting a particular interpretation and use of scores. Closely similar items can produce a high alpha while missing important parts of the intended concept. Alpha alone also does not establish that a scale measures just one dimension.",
      rewriteHint:
        "Describe what was observed, retain this sample, and state which interpretation remains unestablished.",
      model:
        "The six questions showed high internal consistency in this student sample. This alone does not establish that their scores represent study confidence for the proposed use.",
      evidence:
        "Next evidence: define the intended concept and use; examine content coverage, how students understand the questions, and relationships with relevant external variables. The needed evidence depends on the claim.",
    },
    {
      title: "When the scores repeat",
      scenario:
        "A fictional workplace-learning survey has alpha = .88 at a single administration. Its authors want to describe scores as stable over four weeks, but they have not administered the survey a second time.",
      claim:
        "“The high internal consistency shows that scores will be stable next month.”",
      prompt: "What evidence would address the stability claim?",
      options: [
        "Repeat measurement over a relevant interval, with conditions and expected change considered.",
        "Calculate internal consistency again from the same one-time responses.",
        "Translate the questions into another language.",
      ],
      answer: 0,
      explanation:
        "Internal consistency and test–retest reliability answer different questions. Test–retest evidence concerns repeated scores over a specified interval. The interval, administration conditions, practice effects, and genuine change matter. A correlation can describe whether people retain their relative ordering without showing that their absolute scores agree.",
      rewriteHint:
        "Separate consistency among items at one time from the untested claim about repeated scores.",
      model:
        "The survey showed high internal consistency at one administration. The stability of its scores over four weeks has not yet been examined.",
      evidence:
        "Next evidence: repeat the measure over the intended interval, justify whether the concept should be stable, and choose an analysis suited to relative stability or absolute agreement. Neither result establishes validity by itself.",
    },
    {
      title: "When the language changes",
      scenario:
        "A fictional public-policy team professionally translates a community-trust questionnaire from English into Greek and checks a back-translation. It now wants to compare average scores between language groups. It has no evidence about how the questions or scores function in those groups.",
      claim:
        "“The translation is accurate, so a score has the same meaning in both languages.”",
      prompt: "What is the strongest next judgement?",
      options: [
        "A professional translation guarantees comparable scores.",
        "Comparisons across languages can never be justified.",
        "Translation is one step; the proposed comparison needs evidence of equivalent measurement.",
      ],
      answer: 2,
      explanation:
        "Language accuracy does not establish equivalent score meaning. Cultural context, interpretation of questions, response processes, and measurement properties can differ. Adaptation needs relevant evidence in the intended groups; back-translation alone cannot settle those questions.",
      rewriteHint:
        "Acknowledge the translation work while limiting the claim about comparing group scores.",
      model:
        "The questionnaire has a professionally translated and back-translated Greek version. Equivalent score interpretation and comparisons between language groups have not yet been established.",
      evidence:
        "Next evidence: review cultural and content relevance, examine understanding with intended respondents, and investigate measurement equivalence for the planned comparison. For latent mean comparisons, this commonly includes an appropriate measurement-invariance analysis; a matching alpha is insufficient.",
    },
  ],
  el: [
    {
      title: "Όταν οι ερωτήσεις συμφωνούν",
      scenario:
        "Μια φανταστική ομάδα εκπαίδευσης δοκιμάζει έξι ερωτήσεις για την αυτοπεποίθηση στη μελέτη σε ένα δείγμα φοιτητών. Οι ερωτήσεις έχουν υψηλή εσωτερική συνέπεια (άλφα του Cronbach = 0,94). Η ομάδα δεν έχει εξετάσει αν καλύπτουν την έννοια ή αν συνδέονται με συναφή εξωτερικά στοιχεία.",
      claim:
        "«Το υψηλό άλφα αποδεικνύει ότι πρόκειται για έγκυρη μέτρηση της αυτοπεποίθησης στη μελέτη.»",
      prompt: "Ποια ερμηνεία υποστηρίζεται καλύτερα;",
      options: [
        "Άλφα πάνω από 0,90 τεκμηριώνει εγκυρότητα για κάθε χρήση.",
        "Οι ερωτήσεις παρουσιάζουν συνοχή στο δείγμα· η επιδιωκόμενη ερμηνεία των βαθμολογιών χρειάζεται ακόμη τεκμηρίωση.",
        "Η εσωτερική συνέπεια δεν δίνει καμία πληροφορία για τη μέτρηση.",
      ],
      answer: 1,
      explanation:
        "Η εσωτερική συνέπεια αφορά τις σχέσεις μεταξύ ερωτήσεων σε μία χορήγηση. Η εγκυρότητα αφορά τα στοιχεία και τη θεωρία που υποστηρίζουν συγκεκριμένη ερμηνεία και χρήση των βαθμολογιών. Πολύ παρόμοιες ερωτήσεις μπορεί να δίνουν υψηλό άλφα, παραλείποντας σημαντικές πλευρές της έννοιας. Το άλφα μόνο του δεν τεκμηριώνει ούτε ότι η κλίμακα μετρά μία μόνο διάσταση.",
      rewriteHint:
        "Περιγράψτε τι παρατηρήθηκε, διατηρήστε την αναφορά στο δείγμα και δηλώστε ποια ερμηνεία δεν έχει τεκμηριωθεί.",
      model:
        "Οι έξι ερωτήσεις παρουσίασαν υψηλή εσωτερική συνέπεια σε αυτό το δείγμα φοιτητών. Αυτό μόνο του δεν τεκμηριώνει ότι οι βαθμολογίες τους αποτυπώνουν την αυτοπεποίθηση στη μελέτη για την προτεινόμενη χρήση.",
      evidence:
        "Επόμενα στοιχεία: ορίστε την έννοια και τη χρήση· εξετάστε την κάλυψη του περιεχομένου, την κατανόηση των ερωτήσεων από τους φοιτητές και τις σχέσεις με συναφείς εξωτερικές μεταβλητές. Η απαιτούμενη τεκμηρίωση εξαρτάται από τον ισχυρισμό.",
    },
    {
      title: "Όταν οι βαθμολογίες επαναλαμβάνονται",
      scenario:
        "Ένα φανταστικό ερωτηματολόγιο μάθησης στον χώρο εργασίας έχει άλφα = 0,88 σε μία χορήγηση. Οι δημιουργοί θέλουν να περιγράψουν τις βαθμολογίες ως σταθερές για τέσσερις εβδομάδες, αλλά δεν έχουν χορηγήσει το ερωτηματολόγιο δεύτερη φορά.",
      claim:
        "«Η υψηλή εσωτερική συνέπεια δείχνει ότι οι βαθμολογίες θα είναι σταθερές τον επόμενο μήνα.»",
      prompt: "Ποια στοιχεία θα εξέταζαν τον ισχυρισμό περί σταθερότητας;",
      options: [
        "Επαναλαμβανόμενη μέτρηση σε κατάλληλο διάστημα, λαμβάνοντας υπόψη τις συνθήκες και την αναμενόμενη αλλαγή.",
        "Νέος υπολογισμός εσωτερικής συνέπειας από τις ίδιες απαντήσεις της μίας χορήγησης.",
        "Μετάφραση των ερωτήσεων σε άλλη γλώσσα.",
      ],
      answer: 0,
      explanation:
        "Η εσωτερική συνέπεια και η αξιοπιστία επαναληπτικών μετρήσεων απαντούν σε διαφορετικά ερωτήματα. Η δεύτερη αφορά επαναλαμβανόμενες βαθμολογίες σε συγκεκριμένο διάστημα. Το διάστημα, οι συνθήκες χορήγησης, η εξοικείωση και η πραγματική αλλαγή έχουν σημασία. Μια συσχέτιση μπορεί να περιγράφει τη διατήρηση της σχετικής κατάταξης χωρίς να δείχνει συμφωνία των απόλυτων βαθμολογιών.",
      rewriteHint:
        "Διαχωρίστε τη συνέπεια μεταξύ ερωτήσεων σε μία χρονική στιγμή από τον ανεξέταστο ισχυρισμό για επαναλαμβανόμενες βαθμολογίες.",
      model:
        "Το ερωτηματολόγιο παρουσίασε υψηλή εσωτερική συνέπεια σε μία χορήγηση. Η σταθερότητα των βαθμολογιών του σε διάστημα τεσσάρων εβδομάδων δεν έχει ακόμη εξεταστεί.",
      evidence:
        "Επόμενα στοιχεία: επαναλάβετε τη μέτρηση στο σχετικό διάστημα, αιτιολογήστε αν η έννοια αναμένεται να παραμένει σταθερή και επιλέξτε ανάλυση για σχετική σταθερότητα ή απόλυτη συμφωνία. Κανένα από τα δύο αποτελέσματα δεν τεκμηριώνει μόνο του εγκυρότητα.",
    },
    {
      title: "Όταν αλλάζει η γλώσσα",
      scenario:
        "Μια φανταστική ομάδα δημόσιας πολιτικής μεταφράζει επαγγελματικά ένα ερωτηματολόγιο εμπιστοσύνης στην κοινότητα από τα αγγλικά στα ελληνικά και ελέγχει την αντίστροφη μετάφραση. Θέλει να συγκρίνει τις μέσες βαθμολογίες των γλωσσικών ομάδων. Δεν διαθέτει στοιχεία για το πώς λειτουργούν οι ερωτήσεις ή οι βαθμολογίες στις ομάδες αυτές.",
      claim:
        "«Η μετάφραση είναι ακριβής, άρα μια βαθμολογία έχει το ίδιο νόημα και στις δύο γλώσσες.»",
      prompt: "Ποια είναι η καλύτερα τεκμηριωμένη κρίση;",
      options: [
        "Η επαγγελματική μετάφραση εγγυάται συγκρίσιμες βαθμολογίες.",
        "Οι συγκρίσεις μεταξύ γλωσσών δεν μπορούν ποτέ να τεκμηριωθούν.",
        "Η μετάφραση είναι ένα βήμα· η προτεινόμενη σύγκριση χρειάζεται στοιχεία ισοδύναμης μέτρησης.",
      ],
      answer: 2,
      explanation:
        "Η γλωσσική ακρίβεια δεν τεκμηριώνει ισοδύναμο νόημα των βαθμολογιών. Το πολιτισμικό πλαίσιο, η κατανόηση των ερωτήσεων, οι διαδικασίες απάντησης και οι ιδιότητες της μέτρησης μπορεί να διαφέρουν. Η προσαρμογή χρειάζεται κατάλληλα στοιχεία στις ομάδες ενδιαφέροντος· η αντίστροφη μετάφραση μόνη της δεν αρκεί.",
      rewriteHint:
        "Αναγνωρίστε τη μεταφραστική εργασία, περιορίζοντας τον ισχυρισμό για τη σύγκριση βαθμολογιών μεταξύ ομάδων.",
      model:
        "Το ερωτηματολόγιο διαθέτει επαγγελματικά μεταφρασμένη ελληνική έκδοση με αντίστροφη μετάφραση. Η ισοδύναμη ερμηνεία των βαθμολογιών και οι συγκρίσεις μεταξύ γλωσσικών ομάδων δεν έχουν ακόμη τεκμηριωθεί.",
      evidence:
        "Επόμενα στοιχεία: εξετάστε την πολιτισμική συνάφεια και το περιεχόμενο, διερευνήστε την κατανόηση από τα άτομα στα οποία απευθύνεται το εργαλείο και ελέγξτε την ισοδυναμία μέτρησης για τη σχεδιαζόμενη σύγκριση. Για σύγκριση μέσων λανθανουσών μεταβλητών, αυτό συνήθως περιλαμβάνει κατάλληλη ανάλυση αμεταβλητότητας της μέτρησης· παρόμοια άλφα δεν αρκούν.",
    },
  ],
};

const copy = {
  en: {
    area: "Education · Measurement literacy",
    title: "Measurement Claims Clinic",
    introduction:
      "What does the evidence let you say about a measure? Inspect three fictional claims, rewrite each one, then review a fresh case without the worked examples.",
    status:
      "Author-curated teaching prototype · Independent academic and Greek-language review pending. Learning effectiveness has not been evaluated.",
    label: "Three supported cases, then an independent case",
    stages: [
      "Item consistency",
      "Stability over time",
      "Language equivalence",
      "Try independently",
    ],
    synthetic: "All cases and numerical results are synthetic.",
    check: "Check my reasoning",
    choose: "Choose an interpretation to reveal the explanation.",
    supported: "This interpretation keeps the claim within the evidence.",
    reconsider: "Compare your interpretation with the evidence limit.",
    rewrite: "Write a more careful claim",
    rewriteHelp:
      "Write a response before opening the worked comparison. Your wording is not automatically graded.",
    reveal: "Compare with a careful claim",
    model: "One defensible wording",
    next: "Continue to the next case",
    startTransfer: "Begin the independent case",
    transferTitle: "A new case: a museum learning claim",
    transferCase:
      "A fictional museum team reports alpha = .91 for an English visitor-learning questionnaire and .90 for a professionally translated Greek version. Responses were collected once in each group. No other measurement evidence is reported.",
    transferClaim:
      "“Our scores are stable and directly comparable across languages, so group differences show how much visitors learned.”",
    transferPrompt:
      "Review the brochure’s claim. Explain what the reported evidence supports, what remains uncertain, write a defensible alternative, and identify the next evidence you would seek. Work independently; the examples and source notes are hidden during this case.",
    transferLabel: "Your independent review and revised claim",
    transferHelp:
      "Write your review before finishing. The self-review rubric appears only after you finish; your prose receives no automated score.",
    finish: "Finish and reveal the self-review rubric",
    complete:
      "Exercise complete. Your response has not been automatically graded.",
    rubricTitle: "Self-review rubric",
    rubricIntro:
      "Compare your review with these four criteria. They describe the reasoning to look for, not a personal score.",
    rubric: [
      "Distinguish internal consistency from validity: the reported alphas concern item relationships in the samples; they do not establish that score differences represent learning.",
      "Identify the missing time evidence: one administration cannot establish stability. A repeated-measure design needs a relevant interval, suitable conditions, and an analysis matched to stability or agreement.",
      "Limit the language comparison: translation and similar alphas do not establish equivalent score meaning. The proposed group comparison needs relevant adaptation and measurement-equivalence evidence.",
      "Rewrite within the evidence and propose a relevant next step: retain the two samples and the observed internal consistency, suspend unsupported conclusions, and connect each proposed study to a specific missing claim.",
    ],
    nextLink: "Explore the Honors research directions",
    reset: "Start again and clear answers",
    local:
      "Write only about these fictional cases. Answers stay in this page’s memory; nothing is submitted or saved. Reset clears them. This is practice, with no personal assessment or research enrollment.",
    sourcesTitle: "Sources behind the distinctions",
    sourcesNote:
      "These sources support the measurement concepts. They do not validate this teaching activity or the fictional questionnaires. Source titles are shown in their original language.",
    standards:
      "AERA, APA & NCME (2014), Standards for Educational and Psychological Testing. Chapters 1–2 distinguish validity evidence for intended interpretations and uses from reliability/precision.",
    itc: "International Test Commission, The ITC Guidelines for Translating and Adapting Tests (Second Edition). Guidance on adaptation and evidence for use across linguistic and cultural settings.",
  },
  el: {
    area: "Εκπαίδευση · Γραμματισμός στη μέτρηση",
    title: "Εργαστήριο ισχυρισμών μέτρησης",
    introduction:
      "Τι σας επιτρέπουν να πείτε τα στοιχεία για μια μέτρηση; Εξετάστε τρεις φανταστικούς ισχυρισμούς, αναδιατυπώστε τον καθένα και έπειτα αξιολογήστε μια νέα περίπτωση χωρίς τα λυμένα παραδείγματα.",
    status:
      "Εκπαιδευτικό πρωτότυπο με επιμέλεια δημιουργού · Εκκρεμεί ανεξάρτητη ακαδημαϊκή και γλωσσική αξιολόγηση της ελληνικής έκδοσης. Η μαθησιακή αποτελεσματικότητα δεν έχει αξιολογηθεί.",
    label: "Τρεις περιπτώσεις με καθοδήγηση και μία ανεξάρτητη",
    stages: [
      "Συνέπεια ερωτήσεων",
      "Σταθερότητα στον χρόνο",
      "Γλωσσική ισοδυναμία",
      "Ανεξάρτητη δοκιμή",
    ],
    synthetic:
      "Όλες οι περιπτώσεις και τα αριθμητικά αποτελέσματα είναι συνθετικά.",
    check: "Έλεγχος του συλλογισμού μου",
    choose: "Επιλέξτε μια ερμηνεία για να εμφανιστεί η εξήγηση.",
    supported:
      "Αυτή η ερμηνεία περιορίζει τον ισχυρισμό στα διαθέσιμα στοιχεία.",
    reconsider: "Συγκρίνετε την ερμηνεία σας με τα όρια των στοιχείων.",
    rewrite: "Γράψτε έναν πιο προσεκτικό ισχυρισμό",
    rewriteHelp:
      "Γράψτε μια απάντηση πριν ανοίξετε τη σύγκριση. Η διατύπωσή σας δεν βαθμολογείται αυτόματα.",
    reveal: "Σύγκριση με έναν προσεκτικό ισχυρισμό",
    model: "Μια τεκμηριώσιμη διατύπωση",
    next: "Συνέχεια στην επόμενη περίπτωση",
    startTransfer: "Έναρξη της ανεξάρτητης περίπτωσης",
    transferTitle: "Νέα περίπτωση: ένας ισχυρισμός μάθησης σε μουσείο",
    transferCase:
      "Μια φανταστική ομάδα μουσείου αναφέρει άλφα = 0,91 για ένα αγγλικό ερωτηματολόγιο μάθησης επισκεπτών και 0,90 για μια επαγγελματικά μεταφρασμένη ελληνική έκδοση. Οι απαντήσεις συλλέχθηκαν μία φορά σε κάθε ομάδα. Δεν αναφέρονται άλλα στοιχεία για τη μέτρηση.",
    transferClaim:
      "«Οι βαθμολογίες μας είναι σταθερές και άμεσα συγκρίσιμες μεταξύ γλωσσών, άρα οι διαφορές μεταξύ ομάδων δείχνουν πόσο έμαθαν οι επισκέπτες.»",
    transferPrompt:
      "Εξετάστε τον ισχυρισμό του φυλλαδίου. Εξηγήστε τι υποστηρίζουν τα στοιχεία και τι παραμένει αβέβαιο, γράψτε μια τεκμηριώσιμη εναλλακτική και προσδιορίστε τα επόμενα στοιχεία που θα αναζητούσατε. Εργαστείτε ανεξάρτητα· τα παραδείγματα και οι σημειώσεις πηγών αποκρύπτονται σε αυτή την περίπτωση.",
    transferLabel:
      "Η ανεξάρτητη αξιολόγηση και ο αναδιατυπωμένος ισχυρισμός σας",
    transferHelp:
      "Γράψτε την αξιολόγησή σας πριν ολοκληρώσετε. Τα κριτήρια αυτοελέγχου εμφανίζονται μόνο μετά την ολοκλήρωση· το κείμενό σας δεν λαμβάνει αυτόματη βαθμολογία.",
    finish: "Ολοκλήρωση και εμφάνιση κριτηρίων αυτοελέγχου",
    complete:
      "Η άσκηση ολοκληρώθηκε. Η απάντησή σας δεν βαθμολογήθηκε αυτόματα.",
    rubricTitle: "Κριτήρια αυτοελέγχου",
    rubricIntro:
      "Συγκρίνετε την αξιολόγησή σας με αυτά τα τέσσερα κριτήρια. Περιγράφουν τον ζητούμενο συλλογισμό, όχι μια προσωπική βαθμολογία.",
    rubric: [
      "Διακρίνετε την εσωτερική συνέπεια από την εγκυρότητα: τα άλφα αφορούν σχέσεις μεταξύ ερωτήσεων στα δείγματα· δεν τεκμηριώνουν ότι οι διαφορές βαθμολογιών αποτυπώνουν μάθηση.",
      "Εντοπίστε την έλλειψη χρονικών στοιχείων: μία χορήγηση δεν τεκμηριώνει σταθερότητα. Ο σχεδιασμός επαναλαμβανόμενων μετρήσεων χρειάζεται κατάλληλο διάστημα, συνθήκες και ανάλυση για σταθερότητα ή συμφωνία.",
      "Περιορίστε τη γλωσσική σύγκριση: η μετάφραση και τα παρόμοια άλφα δεν τεκμηριώνουν ισοδύναμο νόημα βαθμολογιών. Η σύγκριση ομάδων χρειάζεται συναφή στοιχεία προσαρμογής και ισοδυναμίας μέτρησης.",
      "Αναδιατυπώστε εντός των ορίων των στοιχείων και προτείνετε σχετικό επόμενο βήμα: διατηρήστε τα δύο δείγματα και την παρατηρημένη εσωτερική συνέπεια, αναστείλετε ατεκμηρίωτα συμπεράσματα και συνδέστε κάθε προτεινόμενη μελέτη με συγκεκριμένο κενό τεκμηρίωσης.",
    ],
    nextLink: "Εξερευνήστε τις ερευνητικές κατευθύνσεις Honors",
    reset: "Από την αρχή και διαγραφή απαντήσεων",
    local:
      "Γράψτε μόνο για αυτές τις φανταστικές περιπτώσεις. Οι απαντήσεις μένουν στη μνήμη της σελίδας· δεν υποβάλλονται ούτε αποθηκεύονται. Η επανεκκίνηση τις διαγράφει. Πρόκειται για εξάσκηση, χωρίς προσωπική αξιολόγηση ή εγγραφή σε έρευνα.",
    sourcesTitle: "Πηγές για τις διακρίσεις",
    sourcesNote:
      "Οι πηγές υποστηρίζουν τις έννοιες της μέτρησης. Δεν επικυρώνουν αυτή την εκπαιδευτική δραστηριότητα ή τα φανταστικά ερωτηματολόγια. Οι τίτλοι πηγών εμφανίζονται στην αρχική τους γλώσσα.",
    standards:
      "AERA, APA & NCME (2014), Standards for Educational and Psychological Testing. Τα κεφάλαια 1–2 διακρίνουν την τεκμηρίωση εγκυρότητας για τις προβλεπόμενες ερμηνείες και χρήσεις από την αξιοπιστία/ακρίβεια.",
    itc: "International Test Commission, The ITC Guidelines for Translating and Adapting Tests (Second Edition). Καθοδήγηση για την προσαρμογή και την τεκμηρίωση χρήσης σε διαφορετικά γλωσσικά και πολιτισμικά πλαίσια.",
  },
};

export function MeasurementClaimsClinic({ locale }: { locale: AppLocale }) {
  const t = copy[locale];
  const [stage, setStage] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [rewrite, setRewrite] = useState("");
  const [showModel, setShowModel] = useState(false);
  const [transfer, setTransfer] = useState("");
  const [finished, setFinished] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const currentCase = cases[locale][stage];
  const isTransfer = stage === cases[locale].length;

  function moveTo(next: number) {
    setStage(next);
    setAnswer(null);
    setChecked(false);
    setRewrite("");
    setShowModel(false);
    setExpanded(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function reset() {
    setTransfer("");
    setFinished(false);
    moveTo(0);
  }

  return (
    <ToolPageShell locale={locale}>
      <header className="ui-editorial-hero">
        <p className="eyebrow">{t.area}</p>
        <h1>{t.title}</h1>
        <p>{t.introduction}</p>
        <p className="lesson-help">{t.status}</p>
      </header>
      <section
        className="lesson-workbench"
        aria-labelledby="measurement-case-title"
      >
        <div className="lesson-workbench__bar">
          <span>{t.label}</span>
          <span>PsycheLab</span>
        </div>
        <div className="lesson-workbench__layout">
          <ol className="lesson-workbench__steps" aria-label={t.label}>
            {t.stages.map((label, index) => (
              <li
                key={label}
                aria-current={stage === index ? "step" : undefined}
              >
                <span>{index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <div className="lesson-workbench__body">
            <p className="lesson-help">{t.synthetic}</p>
            <h2 id="measurement-case-title" ref={heading} tabIndex={-1}>
              {isTransfer ? t.transferTitle : currentCase?.title}
            </h2>
            {!isTransfer && currentCase && (
              <>
                <p>{currentCase.scenario}</p>
                <blockquote>{currentCase.claim}</blockquote>
                <fieldset className="lesson-options">
                  <legend>{currentCase.prompt}</legend>
                  {currentCase.options.map((option, index) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="measurement-interpretation"
                        checked={answer === index}
                        onChange={() => {
                          setAnswer(index);
                          setChecked(false);
                          setShowModel(false);
                        }}
                      />
                      {option}
                    </label>
                  ))}
                </fieldset>
                <button
                  type="button"
                  className="instrument-button instrument-button--primary"
                  disabled={answer === null}
                  onClick={() => setChecked(true)}
                >
                  {t.check}
                </button>
                {answer === null && <p className="lesson-help">{t.choose}</p>}
                {checked && (
                  <>
                    <div className="lesson-feedback" role="status">
                      <strong>
                        {answer === currentCase.answer
                          ? t.supported
                          : t.reconsider}
                      </strong>
                      <p>{currentCase.explanation}</p>
                    </div>
                    <label
                      className="lesson-text-label"
                      htmlFor="measurement-rewrite"
                    >
                      {t.rewrite}
                    </label>
                    <p id="measurement-rewrite-hint" className="lesson-help">
                      {currentCase.rewriteHint} {t.rewriteHelp}
                    </p>
                    <textarea
                      id="measurement-rewrite"
                      value={rewrite}
                      maxLength={3000}
                      rows={expanded ? 12 : 5}
                      style={{ resize: "none" }}
                      aria-describedby="measurement-rewrite-hint"
                      onChange={(event) => setRewrite(event.target.value)}
                    />
                    <button
                      type="button"
                      className="lesson-reset"
                      aria-expanded={expanded}
                      aria-controls="measurement-rewrite"
                      onClick={() => setExpanded(!expanded)}
                    >
                      {locale === "el"
                        ? expanded
                          ? "Μείωση πεδίου γραφής"
                          : "Μεγέθυνση πεδίου γραφής"
                        : expanded
                          ? "Reduce writing area"
                          : "Expand writing area"}
                    </button>
                    <button
                      type="button"
                      className="instrument-button instrument-button--primary"
                      disabled={!rewrite.trim()}
                      onClick={() => setShowModel(true)}
                    >
                      {t.reveal}
                    </button>
                    {showModel && (
                      <div className="lesson-feedback" role="status">
                        <strong>{t.model}</strong>
                        <p>{currentCase.model}</p>
                        <p>{currentCase.evidence}</p>
                        <button
                          type="button"
                          className="instrument-button instrument-button--secondary"
                          onClick={() => moveTo(stage + 1)}
                        >
                          {stage === cases[locale].length - 1
                            ? t.startTransfer
                            : t.next}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {isTransfer && (
              <>
                <p>{t.transferCase}</p>
                <blockquote>{t.transferClaim}</blockquote>
                <p>{t.transferPrompt}</p>
                <label
                  className="lesson-text-label"
                  htmlFor="measurement-transfer"
                >
                  {t.transferLabel}
                </label>
                <p id="measurement-transfer-hint" className="lesson-help">
                  {t.transferHelp}
                </p>
                <textarea
                  id="measurement-transfer"
                  value={transfer}
                  maxLength={6000}
                  rows={expanded ? 18 : 8}
                  style={{ resize: "none" }}
                  aria-describedby="measurement-transfer-hint"
                  readOnly={finished}
                  onChange={(event) => setTransfer(event.target.value)}
                />
                <button
                  type="button"
                  className="lesson-reset"
                  aria-expanded={expanded}
                  aria-controls="measurement-transfer"
                  onClick={() => setExpanded(!expanded)}
                >
                  {locale === "el"
                    ? expanded
                      ? "Μείωση πεδίου γραφής"
                      : "Μεγέθυνση πεδίου γραφής"
                    : expanded
                      ? "Reduce writing area"
                      : "Expand writing area"}
                </button>
                <button
                  type="button"
                  className="instrument-button instrument-button--primary"
                  disabled={!transfer.trim() || finished}
                  onClick={() => setFinished(true)}
                >
                  {t.finish}
                </button>
                {finished && (
                  <section
                    className="lesson-feedback"
                    aria-labelledby="measurement-rubric-title"
                  >
                    <p role="status">
                      <strong>{t.complete}</strong>
                    </p>
                    <h3 id="measurement-rubric-title">{t.rubricTitle}</h3>
                    <p>{t.rubricIntro}</p>
                    <ul>
                      {t.rubric.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <Link className="ui-text-link" href="/research">
                      {t.nextLink}
                    </Link>
                  </section>
                )}
              </>
            )}
            <button type="button" className="lesson-reset" onClick={reset}>
              {t.reset}
            </button>
          </div>
        </div>
        <p className="lesson-workbench__privacy">{t.local}</p>
      </section>
      {(!isTransfer || finished) && (
        <section
          className="psyche-scope"
          aria-labelledby="measurement-sources-title"
        >
          <h2 id="measurement-sources-title">{t.sourcesTitle}</h2>
          <p>{t.sourcesNote}</p>
          <ul>
            <li>
              <a href="https://www.testingstandards.net/open-access-files.html">
                {t.standards}
              </a>
            </li>
            <li>
              <a href="https://www.intestcom.org/files/guideline_test_adaptation_2ed.pdf">
                {t.itc}
              </a>
            </li>
          </ul>
        </section>
      )}
    </ToolPageShell>
  );
}
