import {
  claimTypeDefinitions,
  evidenceTypeDefinitions,
} from "@/domain/evidence-ladder";

import type {
  ClaimSourceAuditorCategory,
  ClaimSourceAuditorLocale,
  ClaimSourceAuditorPageCopy,
  ClaimSourceAuditorRuleId,
  LocalizedText,
  WordingStrength,
} from "./types";

const text = (en: string, el: string): LocalizedText => ({ en, el });

const finding = (
  explanation: LocalizedText,
  nextQuestion: LocalizedText,
  uncertainty: LocalizedText,
) => ({ explanation, nextQuestion, uncertainty });

export type ClaimSourceFindingCopy = ReturnType<typeof finding>;

export const findingCopy: Readonly<
  Record<ClaimSourceAuditorRuleId, ClaimSourceFindingCopy>
> = {
  "CSA-CLAIM-ONE-SOURCE-DEFINITIVE": finding(
    text(
      "One supplied source record is being presented as proving or definitively establishing the claim. A single record can inform a claim without making it settled.",
      "Μία παρεχόμενη καταγραφή πηγής παρουσιάζεται σαν να αποδεικνύει ή να θεμελιώνει οριστικά τον ισχυρισμό. Μία πηγή μπορεί να ενημερώνει έναν ισχυρισμό χωρίς να τον καθιστά οριστικό.",
    ),
    text(
      "What independent studies, replications, or alternative explanations would need to be checked before using definitive wording?",
      "Ποιες ανεξάρτητες μελέτες, επαναλήψεις ή εναλλακτικές εξηγήσεις πρέπει να ελεγχθούν πριν χρησιμοποιηθεί οριστική διατύπωση;",
    ),
    text(
      "The auditor sees one structured source record only; it cannot assess the full literature or decide whether the claim is true.",
      "Ο ελεγκτής βλέπει μόνο μία δομημένη καταγραφή πηγής· δεν αξιολογεί ολόκληρη τη βιβλιογραφία ούτε αποφασίζει αν ο ισχυρισμός είναι αληθής.",
    ),
  ),
  "CSA-CLAIM-WORDING-EXCEEDS-RESULT": finding(
    text(
      "The selected wording is stronger or broader than a source record marked as only partially supportive, unclear, or not reported.",
      "Η επιλεγμένη διατύπωση είναι ισχυρότερη ή ευρύτερη από μια πηγή που σημειώνεται ως μερικώς υποστηρικτική, ασαφής ή μη αναφερόμενη.",
    ),
    text(
      "Which exact result, estimate, and limitation justify the chosen wording?",
      "Ποιο ακριβώς αποτέλεσμα, εκτίμηση και περιορισμός δικαιολογούν την επιλεγμένη διατύπωση;",
    ),
    text(
      "The comparison uses only the structured relationship state, not the semantics of any pasted sentence or excerpt.",
      "Η σύγκριση χρησιμοποιεί μόνο τη δομημένη κατάσταση σχέσης και όχι τη σημασιολογία επικολλημένης πρότασης ή αποσπάσματος.",
    ),
  ),
  "CSA-CLAIM-INCONCLUSIVE-AS-SUPPORT": finding(
    text(
      "A statistically inconclusive source state is being used for a stronger claim than a tentative description of what was observed.",
      "Μία στατιστικά ασαφής κατάσταση πηγής χρησιμοποιείται για ισχυρότερο ισχυρισμό από μια επιφυλακτική περιγραφή του τι παρατηρήθηκε.",
    ),
    text(
      "What estimate and uncertainty interval were reported, and what interpretations remain compatible with them?",
      "Ποια εκτίμηση και ποιο διάστημα αβεβαιότητας αναφέρθηκαν και ποιες ερμηνείες παραμένουν συμβατές με αυτά;",
    ),
    text(
      "Inconclusive does not mean no effect and does not mean the claim is false; it marks a limit on the supplied inference.",
      "Το ασαφές αποτέλεσμα δεν σημαίνει ούτε απουσία επίδρασης ούτε ότι ο ισχυρισμός είναι ψευδής· σηματοδοτεί όριο στο παρεχόμενο συμπέρασμα.",
    ),
  ),
  "CSA-CLAIM-CONTRADICTORY-AS-SUPPORT": finding(
    text(
      "The supplied source relationship contradicts the selected claim but is being treated as support for it.",
      "Η σχέση που αναφέρεται στην παρεχόμενη πηγή αντιφάσκει με τον επιλεγμένο ισχυρισμό αλλά αντιμετωπίζεται ως υποστήριξή του.",
    ),
    text(
      "Does the original report actually support the claim, or does it report a different direction, outcome, or population?",
      "Η αρχική αναφορά υποστηρίζει πράγματι τον ισχυρισμό ή αναφέρει διαφορετική κατεύθυνση, έκβαση ή πληθυσμό;",
    ),
    text(
      "Contradiction is treated as a structured selection; the auditor does not re-read or adjudicate the source.",
      "Η αντίφαση αντιμετωπίζεται ως δομημένη επιλογή· ο ελεγκτής δεν ξαναδιαβάζει ούτε κρίνει την πηγή.",
    ),
  ),
  "CSA-CAUSAL-WEAK-DESIGN": finding(
    text(
      "The claim asserts causation while the selected evidence type alone does not identify a causal effect: testimony, case report, cross-sectional, case-control, or qualitative evidence.",
      "Ο ισχυρισμός δηλώνει αιτιότητα ενώ ο επιλεγμένος τύπος τεκμηρίου από μόνος του δεν ταυτοποιεί αιτιώδη επίδραση: μαρτυρία, αναφορά περίπτωσης, συγχρονική, ασθενών-μαρτύρων ή ποιοτική τεκμηρίωση.",
    ),
    text(
      "What comparison, intervention, temporal design, or explicit identification strategy could distinguish causation from confounding or selection?",
      "Ποια σύγκριση, παρέμβαση, χρονικός σχεδιασμός ή ρητή στρατηγική ταυτοποίησης θα ξεχώριζε την αιτιότητα από τη σύγχυση ή την επιλογή;",
    ),
    text(
      "A design label is not a complete appraisal of implementation, measurement, attrition, or analysis.",
      "Η ετικέτα σχεδιασμού δεν αποτελεί πλήρη αξιολόγηση υλοποίησης, μέτρησης, αποχωρήσεων ή ανάλυσης.",
    ),
  ),
  "CSA-CAUSAL-TEMPORAL-ORDERING-MISSING": finding(
    text(
      "A causal claim is made even though temporal ordering is absent or unknown in the supplied record.",
      "Διατυπώνεται αιτιώδης ισχυρισμός παρότι η χρονική σειρά απουσιάζει ή είναι άγνωστη στην παρεχόμενη καταγραφή.",
    ),
    text(
      "Was the proposed cause measured or assigned before the outcome, and how was that timing established?",
      "Μετρήθηκε ή ανατέθηκε η προτεινόμενη αιτία πριν από την έκβαση και πώς τεκμηριώθηκε αυτή η χρονική σειρά;",
    ),
    text(
      "Temporal ordering is necessary for many causal interpretations but is not sufficient by itself.",
      "Η χρονική σειρά είναι απαραίτητη για πολλές αιτιώδεις ερμηνείες αλλά δεν επαρκεί από μόνη της.",
    ),
  ),
  "CSA-CAUSAL-NO-COMPARISON-COUNTERFACTUAL": finding(
    text(
      "A causal claim is made without supplied comparison, counterfactual, or identification support.",
      "Διατυπώνεται αιτιώδης ισχυρισμός χωρίς παρεχόμενη σύγκριση, αντιπαράδειγμα ή υποστήριξη ταυτοποίησης.",
    ),
    text(
      "Compared with what plausible counterfactual, and what assumptions make that comparison informative?",
      "Με τι εύλογο αντιπαράδειγμα γίνεται η σύγκριση και ποιες παραδοχές την καθιστούν ενημερωτική;",
    ),
    text(
      "The auditor flags missing structured support; it does not decide whether a particular natural experiment or adjustment is valid.",
      "Ο ελεγκτής επισημαίνει την απουσία δομημένης υποστήριξης· δεν αποφασίζει αν ένα συγκεκριμένο φυσικό πείραμα ή μια προσαρμογή είναι έγκυρη.",
    ),
  ),
  "CSA-CAUSAL-QUALIFIED-DESIGN-LIMITATIONS": finding(
    text(
      "Randomized or quasi-experimental evidence can improve causal interpretation, but the supplied record still has qualified limitations to check.",
      "Η τυχαιοποιημένη ή ημιπειραματική τεκμηρίωση μπορεί να βελτιώσει την αιτιώδη ερμηνεία, αλλά η παρεχόμενη καταγραφή εξακολουθεί να έχει περιορισμούς που χρειάζονται έλεγχο.",
    ),
    text(
      "What do attrition, implementation fidelity, outcome measurement, comparison construction, and scope of assignment leave uncertain?",
      "Τι αφήνουν αβέβαιο οι αποχωρήσεις, η πιστότητα υλοποίησης, η μέτρηση έκβασης, η κατασκευή της σύγκρισης και το πεδίο της ανάθεσης;",
    ),
    text(
      "This is a qualified caution, not automatic approval or rejection of a causal interpretation.",
      "Πρόκειται για επιφύλαξη με όρους και όχι για αυτόματη έγκριση ή απόρριψη της αιτιώδους ερμηνείας.",
    ),
  ),
  "CSA-PREDICTION-IN-SAMPLE-ASSOCIATION": finding(
    text(
      "A prediction claim is based on an association record without structured evidence that prediction was tested out of sample or prospectively.",
      "Ένας προβλεπτικός ισχυρισμός βασίζεται σε καταγραφή συσχέτισης χωρίς δομημένη ένδειξη ότι η πρόβλεψη ελέγχθηκε εκτός δείγματος ή προοπτικά.",
    ),
    text(
      "Was the prediction tested on held-out, future, or otherwise independent observations with a prespecified outcome?",
      "Ελέγχθηκε η πρόβλεψη σε δεδομένα που κρατήθηκαν εκτός, σε μελλοντικές ή σε ανεξάρτητες παρατηρήσεις με προκαθορισμένη έκβαση;",
    ),
    text(
      "An association can be useful for forecasting in one setting without establishing transportable predictive performance.",
      "Μία συσχέτιση μπορεί να είναι χρήσιμη για πρόβλεψη σε ένα πλαίσιο χωρίς να θεμελιώνει μεταφέρσιμη προβλεπτική επίδοση.",
    ),
  ),
  "CSA-ASSOCIATION-AS-CAUSATION": finding(
    text(
      "The claim asserts causation while the source record is structured as an association rather than a causal contrast.",
      "Ο ισχυρισμός δηλώνει αιτιότητα ενώ η πηγή είναι δομημένη ως συσχέτιση και όχι ως αιτιώδης αντίθεση.",
    ),
    text(
      "What alternative explanations, including reverse direction and confounding, remain open?",
      "Ποιες εναλλακτικές εξηγήσεις, συμπεριλαμβανομένης της αντίστροφης κατεύθυνσης και της σύγχυσης, παραμένουν ανοικτές;",
    ),
    text(
      "The structured record does not reveal whether additional design or adjustment information exists in the full report.",
      "Η δομημένη καταγραφή δεν δείχνει αν υπάρχουν πρόσθετες πληροφορίες σχεδιασμού ή προσαρμογής στην πλήρη αναφορά.",
    ),
  ),
  "CSA-LONGITUDINAL-NOT-NO-CONFOUNDING": finding(
    text(
      "Longitudinal ordering improves interpretation but does not by itself eliminate confounding, selection, or measurement alternatives.",
      "Η διαχρονική σειρά βελτιώνει την ερμηνεία αλλά από μόνη της δεν εξαλείφει τη σύγχυση, την επιλογή ή εναλλακτικές μετρήσεις.",
    ),
    text(
      "Which time-varying confounders, selection processes, and measurement changes were addressed?",
      "Ποιες μεταβαλλόμενες στον χρόνο συγχυτικές μεταβλητές, διαδικασίες επιλογής και αλλαγές μέτρησης αντιμετωπίστηκαν;",
    ),
    text(
      "Longitudinal evidence is not automatically causal evidence.",
      "Η διαχρονική τεκμηρίωση δεν είναι αυτόματα αιτιώδης τεκμηρίωση.",
    ),
  ),
  "CSA-PREVALENCE-SAMPLING-MISSING": finding(
    text(
      "A prevalence claim is made without relevant sampling information in the source record.",
      "Διατυπώνεται ισχυρισμός επιπολασμού χωρίς σχετικές πληροφορίες δειγματοληψίας στην καταγραφή της πηγής.",
    ),
    text(
      "How were people selected, what population was available to be sampled, and what nonresponse or coverage limits apply?",
      "Πώς επιλέχθηκαν οι άνθρωποι, ποιος πληθυσμός ήταν διαθέσιμος για δειγματοληψία και ποιοι περιορισμοί μη απόκρισης ή κάλυψης ισχύουν;",
    ),
    text(
      "A missing sampling detail is an information gap, not evidence that the estimate is biased or unbiased.",
      "Η απουσία λεπτομέρειας δειγματοληψίας είναι κενό πληροφορίας και όχι απόδειξη ότι η εκτίμηση είναι μεροληπτική ή αμερόληπτη.",
    ),
  ),
  "CSA-GENERALIZATION-NARROW-SAMPLE": finding(
    text(
      "A claim about a wider population is paired with a source whose sampling relevance is weak, unknown, or a narrow study sample.",
      "Ένας ισχυρισμός για ευρύτερο πληθυσμό συνδυάζεται με πηγή της οποίας η συνάφεια δειγματοληψίας είναι αδύναμη, άγνωστη ή περιορίζεται σε στενό δείγμα.",
    ),
    text(
      "Which sample features are shared with the target population, and which require separate evidence?",
      "Ποια χαρακτηριστικά του δείγματος είναι κοινά με τον πληθυσμό-στόχο και ποια χρειάζονται ξεχωριστή τεκμηρίωση;",
    ),
    text(
      "Generalization depends on the target and the sampling process, not on evidence type alone.",
      "Η γενίκευση εξαρτάται από τον στόχο και τη διαδικασία δειγματοληψίας, όχι μόνο από τον τύπο τεκμηρίου.",
    ),
  ),
  "CSA-GENERALIZATION-CONTEXT-MISMATCH": finding(
    text(
      "The claim travels across countries, cultures, languages, settings, or time while the structured context or timeframe match is missing or mismatched.",
      "Ο ισχυρισμός μεταφέρεται μεταξύ χωρών, πολιτισμών, γλωσσών, πλαισίων ή χρόνων ενώ η δομημένη αντιστοίχιση πλαισίου ή χρόνου απουσιάζει ή δεν ταιριάζει.",
    ),
    text(
      "What evidence shows that the construct, intervention, measurement, and social context remain comparable?",
      "Ποια τεκμήρια δείχνουν ότι η έννοια, η παρέμβαση, η μέτρηση και το κοινωνικό πλαίσιο παραμένουν συγκρίσιμα;",
    ),
    text(
      "A context mismatch may matter in either direction; this rule does not predict the size or direction of transport failure.",
      "Η ασυμφωνία πλαισίου μπορεί να έχει σημασία προς οποιαδήποτε κατεύθυνση· ο κανόνας δεν προβλέπει το μέγεθος ή την κατεύθυνση της αποτυχίας μεταφοράς.",
    ),
  ),
  "CSA-POPULATION-MISMATCH": finding(
    text(
      "The claim concerns a population or context that the source record marks as different from the studied population or context.",
      "Ο ισχυρισμός αφορά πληθυσμό ή πλαίσιο που η πηγή σημειώνει ως διαφορετικό από τον μελετημένο πληθυσμό ή πλαίσιο.",
    ),
    text(
      "Which additional sample, context, or measurement evidence supports moving from the studied group to the claimed group?",
      "Ποια πρόσθετη τεκμηρίωση δείγματος, πλαισίου ή μέτρησης υποστηρίζει τη μετάβαση από τη μελετημένη ομάδα στην ομάδα του ισχυρισμού;",
    ),
    text(
      "The auditor does not define the scientifically relevant population; it only compares the supplied match state.",
      "Ο ελεγκτής δεν ορίζει τον επιστημονικά σχετικό πληθυσμό· συγκρίνει μόνο την παρεχόμενη κατάσταση αντιστοίχισης.",
    ),
  ),
  "CSA-MECHANISM-NOT-DIRECTLY-MEASURED": finding(
    text(
      "A mechanism claim is made although the proposed mechanism was not directly measured in the source record.",
      "Διατυπώνεται ισχυρισμός για μηχανισμό παρότι ο προτεινόμενος μηχανισμός δεν μετρήθηκε άμεσα στην καταγραφή της πηγής.",
    ),
    text(
      "Which measure directly represents the proposed mechanism, and when was it measured relative to exposure and outcome?",
      "Ποια μέτρηση αντιπροσωπεύει άμεσα τον προτεινόμενο μηχανισμό και πότε έγινε σε σχέση με την έκθεση και την έκβαση;",
    ),
    text(
      "A mechanism may be plausible without being established; plausibility is not direct measurement.",
      "Ένας μηχανισμός μπορεί να είναι εύλογος χωρίς να έχει θεμελιωθεί· η ευλογοφάνεια δεν είναι άμεση μέτρηση.",
    ),
  ),
  "CSA-MECHANISM-INTERVENTION-ONLY": finding(
    text(
      "The mechanism is inferred only from an intervention changing an outcome, without direct mechanism measurement.",
      "Ο μηχανισμός συνάγεται μόνο επειδή μια παρέμβαση άλλαξε την έκβαση, χωρίς άμεση μέτρηση του μηχανισμού.",
    ),
    text(
      "Could the intervention affect the outcome through more than one pathway, and which pathway was measured directly?",
      "Θα μπορούσε η παρέμβαση να επηρεάζει την έκβαση μέσω περισσότερων από μίας οδών και ποια οδός μετρήθηκε άμεσα;",
    ),
    text(
      "An intervention effect can be informative about an outcome without uniquely identifying the mechanism.",
      "Η επίδραση μιας παρέμβασης μπορεί να ενημερώνει για μια έκβαση χωρίς να ταυτοποιεί μοναδικά τον μηχανισμό.",
    ),
  ),
  "CSA-MECHANISM-CONVERGING-QUALIFIED": finding(
    text(
      "Converging measures can strengthen a mechanism interpretation, but they still do not prove one unique mechanism.",
      "Οι συγκλίνουσες μετρήσεις μπορούν να ενισχύσουν μια ερμηνεία μηχανισμού, αλλά και πάλι δεν αποδεικνύουν έναν μοναδικό μηχανισμό.",
    ),
    text(
      "Are the measures genuinely independent, temporally aligned, and capable of separating the proposed mechanism from alternatives?",
      "Είναι οι μετρήσεις πραγματικά ανεξάρτητες, χρονικά ευθυγραμμισμένες και ικανές να ξεχωρίσουν τον προτεινόμενο μηχανισμό από τις εναλλακτικές;",
    ),
    text(
      "Convergence can narrow alternatives while leaving shared bias, expectancy, or common-cause explanations open.",
      "Η σύγκλιση μπορεί να περιορίζει εναλλακτικές και να αφήνει ανοικτές εξηγήσεις κοινής μεροληψίας, προσδοκίας ή κοινής αιτίας.",
    ),
  ),
  "CSA-EXPERIENCE-REPORT-AS-MECHANISM": finding(
    text(
      "A testimony or qualitative account may characterize reported experience, but it does not automatically establish an objective cause or biological mechanism.",
      "Μία μαρτυρία ή ποιοτική αναφορά μπορεί να χαρακτηρίζει την αναφερόμενη εμπειρία, αλλά δεν θεμελιώνει αυτόματα αντικειμενική αιτία ή βιολογικό μηχανισμό.",
    ),
    text(
      "Which part is a person's report, and what separate evidence measures a causal or biological process?",
      "Ποιο μέρος είναι αναφορά του ατόμου και ποια ξεχωριστή τεκμηρίωση μετρά μια αιτιώδη ή βιολογική διαδικασία;",
    ),
    text(
      "Reported experience is a legitimate object of description; the boundary concerns converting it into a different kind of claim.",
      "Η αναφερόμενη εμπειρία είναι θεμιτό αντικείμενο περιγραφής· το όριο αφορά τη μετατροπή της σε διαφορετικό είδος ισχυρισμού.",
    ),
  ),
  "CSA-EXPERIENCE-OBJECTIVE-ONLY": finding(
    text(
      "Physiological or behavioral evidence alone cannot be treated as a complete description of subjective experience.",
      "Η φυσιολογική ή συμπεριφορική τεκμηρίωση από μόνη της δεν μπορεί να θεωρηθεί πλήρης περιγραφή της υποκειμενικής εμπειρίας.",
    ),
    text(
      "Where is the person's reported or interpreted experience represented, and how is it distinguished from the objective measure?",
      "Πού αναπαρίσταται η αναφερόμενη ή ερμηνευμένη εμπειρία του ατόμου και πώς διακρίνεται από την αντικειμενική μέτρηση;",
    ),
    text(
      "Objective measures can be relevant without being interchangeable with first-person experience.",
      "Οι αντικειμενικές μετρήσεις μπορεί να είναι σχετικές χωρίς να είναι ανταλλάξιμες με την εμπειρία πρώτου προσώπου.",
    ),
  ),
  "CSA-ABSENCE-WEAK-PRECISION": finding(
    text(
      "An absence-of-effect claim is paired with weak or unclear precision, so the record does not make a no-effect conclusion informative by itself.",
      "Ένας ισχυρισμός απουσίας επίδρασης συνδυάζεται με αδύναμη ή ασαφή ακρίβεια, οπότε η καταγραφή δεν καθιστά από μόνη της ενημερωτικό το συμπέρασμα μη επίδρασης.",
    ),
    text(
      "How narrow is the uncertainty around effects that would matter in practice, and was the study able to detect them?",
      "Πόσο στενή είναι η αβεβαιότητα γύρω από επιδράσεις που θα είχαν πρακτική σημασία και μπορούσε η μελέτη να τις ανιχνεύσει;",
    ),
    text(
      "A non-significant result can be compatible with a range of effects; this is not a truth or equivalence verdict.",
      "Ένα μη στατιστικά σημαντικό αποτέλεσμα μπορεί να είναι συμβατό με εύρος επιδράσεων· δεν αποτελεί κρίση αλήθειας ή ισοδυναμίας.",
    ),
  ),
  "CSA-SIGNIFICANCE-WITHOUT-ESTIMATE": finding(
    text(
      "The estimate-and-uncertainty selection is not Yes, and precision is not marked Not applicable. Check what the source reports before interpreting the size or certainty of its result.",
      "Η επιλογή εκτίμησης και αβεβαιότητας δεν είναι Ναι και η ακρίβεια δεν έχει δηλωθεί ως μη εφαρμόσιμη. Ελέγξτε τι αναφέρει η πηγή πριν ερμηνεύσετε το μέγεθος ή τη βεβαιότητα του αποτελέσματος.",
    ),
    text(
      "What is the effect estimate, its uncertainty, and the smallest effect that would matter for this question?",
      "Ποια είναι η εκτίμηση επίδρασης, η αβεβαιότητά της και η μικρότερη επίδραση που θα είχε σημασία για αυτό το ερώτημα;",
    ),
    text(
      "The auditor cannot infer magnitude or practical importance from significance labels.",
      "Ο ελεγκτής δεν μπορεί να συναγάγει μέγεθος ή πρακτική σημασία από ετικέτες σημαντικότητας.",
    ),
  ),
  "CSA-DISCORDANT-SIGNIFICANCE-NOT-DIFFERENT": finding(
    text(
      "Different significance outcomes across studies are being used as proof that the underlying effects differ.",
      "Διαφορετικά αποτελέσματα σημαντικότητας μεταξύ μελετών χρησιμοποιούνται ως απόδειξη ότι οι υποκείμενες επιδράσεις διαφέρουν.",
    ),
    text(
      "Do the effect estimates and uncertainty intervals differ meaningfully, or only the thresholds crossed by each study?",
      "Διαφέρουν ουσιαστικά οι εκτιμήσεις και τα διαστήματα αβεβαιότητας ή μόνο τα κατώφλια που ξεπέρασε κάθε μελέτη;",
    ),
    text(
      "Significance discordance alone cannot establish heterogeneity or different real effects.",
      "Η ασυμφωνία σημαντικότητας από μόνη της δεν θεμελιώνει ετερογένεια ή διαφορετικές πραγματικές επιδράσεις.",
    ),
  ),
  "CSA-WIDE-UNCERTAINTY-AS-CERTAINTY": finding(
    text(
      "Wide or unclear uncertainty is represented with certain wording.",
      "Η ευρεία ή ασαφής αβεβαιότητα παρουσιάζεται με βέβαιη διατύπωση.",
    ),
    text(
      "Which plausible effect sizes remain within the reported uncertainty, and does the wording acknowledge them?",
      "Ποια εύλογα μεγέθη επίδρασης παραμένουν μέσα στην αναφερόμενη αβεβαιότητα και τα αναγνωρίζει η διατύπωση;",
    ),
    text(
      "The structured precision state does not reveal the exact interval or its statistical interpretation.",
      "Η δομημένη κατάσταση ακρίβειας δεν αποκαλύπτει το ακριβές διάστημα ή τη στατιστική ερμηνεία του.",
    ),
  ),
  "CSA-SOURCE-TITLE-ONLY": finding(
    text(
      "The claim is being evaluated from a title only; titles cannot show the supplied result, uncertainty, sample, or limitations.",
      "Ο ισχυρισμός αξιολογείται μόνο από τον τίτλο· οι τίτλοι δεν δείχνουν το παρεχόμενο αποτέλεσμα, την αβεβαιότητα, το δείγμα ή τους περιορισμούς.",
    ),
    text(
      "Can the abstract or results be checked before relying on this source for the claim?",
      "Μπορεί να ελεγχθεί η περίληψη ή τα αποτελέσματα πριν βασιστεί ο ισχυρισμός σε αυτή την πηγή;",
    ),
    text(
      "This is a source-use warning, not a judgment that the paper itself is poor.",
      "Πρόκειται για προειδοποίηση χρήσης πηγής και όχι για κρίση ότι η ίδια η εργασία είναι κακή.",
    ),
  ),
  "CSA-SOURCE-ABSTRACT-ONLY": finding(
    text(
      "Abstract-only use can be a useful first check but leaves the full results, analyses, and limitations unverified.",
      "Η χρήση μόνο της περίληψης μπορεί να είναι χρήσιμος πρώτος έλεγχος αλλά αφήνει μη επαληθευμένα τα πλήρη αποτελέσματα, τις αναλύσεις και τους περιορισμούς.",
    ),
    text(
      "What do the supplied results and limitations say beyond the abstract summary?",
      "Τι λένε τα παρεχόμενα αποτελέσματα και οι περιορισμοί πέρα από τη σύνοψη της περίληψης;",
    ),
    text(
      "Abstracts compress methods and uncertainty; caution is not automatic rejection.",
      "Οι περιλήψεις συμπυκνώνουν μεθόδους και αβεβαιότητα· η επιφύλαξη δεν είναι αυτόματη απόρριψη.",
    ),
  ),
  "CSA-SOURCE-DISCUSSION-UNSUPPORTED": finding(
    text(
      "The supplied source location is discussion-only while the results state is not reported or unclear, so the discussion claim is not anchored to supplied results.",
      "Η παρεχόμενη θέση της πηγής είναι μόνο η συζήτηση ενώ η κατάσταση αποτελεσμάτων δεν αναφέρεται ή είναι ασαφής, οπότε ο ισχυρισμός της συζήτησης δεν αγκυρώνεται σε παρεχόμενα αποτελέσματα.",
    ),
    text(
      "What exact result, estimate, and limitation in the results section supports the discussion statement?",
      "Ποιο ακριβώς αποτέλεσμα, εκτίμηση και περιορισμός στην ενότητα αποτελεσμάτων υποστηρίζει τη δήλωση της συζήτησης;",
    ),
    text(
      "Discussion language may offer interpretation, but this tool does not determine whether the full report supports it.",
      "Η γλώσσα της συζήτησης μπορεί να προσφέρει ερμηνεία, αλλά το εργαλείο δεν αποφασίζει αν η πλήρης αναφορά την υποστηρίζει.",
    ),
  ),
  "CSA-SOURCE-SECONDARY-AS-PRIMARY": finding(
    text(
      "A secondary source is being used as though it were the primary study record.",
      "Μία δευτερογενής πηγή χρησιμοποιείται σαν να ήταν η καταγραφή της πρωτογενούς μελέτης.",
    ),
    text(
      "Can the primary report be checked for its exact sample, measures, results, and limitations?",
      "Μπορεί να ελεγχθεί η πρωτογενής αναφορά για το ακριβές δείγμα, τις μετρήσεις, τα αποτελέσματα και τους περιορισμούς;",
    ),
    text(
      "A secondary source may be accurate or useful; this rule concerns the level of source being represented.",
      "Μία δευτερογενής πηγή μπορεί να είναι ακριβής ή χρήσιμη· ο κανόνας αφορά το επίπεδο της πηγής όπως παρουσιάζεται.",
    ),
  ),
  "CSA-SOURCE-LIMITATIONS-UNKNOWN": finding(
    text(
      "Important limitations have not been checked or are unknown in the supplied source record.",
      "Δεν έχουν ελεγχθεί σημαντικοί περιορισμοί ή είναι άγνωστοι στην παρεχόμενη καταγραφή της πηγής.",
    ),
    text(
      "Where does the original report describe sampling, measurement, attrition, analysis, and scope limitations?",
      "Πού περιγράφει η αρχική αναφορά τους περιορισμούς δειγματοληψίας, μέτρησης, αποχωρήσεων, ανάλυσης και πεδίου;",
    ),
    text(
      "Unknown limitations are an information gap, not proof that limitations are present or absent.",
      "Οι άγνωστοι περιορισμοί είναι κενό πληροφορίας και όχι απόδειξη ότι υπάρχουν ή απουσιάζουν περιορισμοί.",
    ),
  ),
  "CSA-SOURCE-RESULT-NOT-REPORTED": finding(
    text(
      "The source record does not report a clear relationship, so the auditor cannot treat it as structured support for the claim.",
      "Η καταγραφή της πηγής δεν αναφέρει σαφή σχέση, οπότε ο ελεγκτής δεν μπορεί να την αντιμετωπίσει ως δομημένη υποστήριξη του ισχυρισμού.",
    ),
    text(
      "What did the results actually report, including direction, estimate, uncertainty, and outcomes examined?",
      "Τι ανέφεραν πράγματι τα αποτελέσματα, συμπεριλαμβανομένων κατεύθυνσης, εκτίμησης, αβεβαιότητας και εξεταζόμενων εκβάσεων;",
    ),
    text(
      "Not reported is different from no effect, no evidence, or contradiction.",
      "Το «δεν αναφέρεται» διαφέρει από απουσία επίδρασης, απουσία τεκμηρίου ή αντίφαση.",
    ),
  ),
  "CSA-CUMULATIVE-ONE-SOURCE-SETTLED": finding(
    text(
      "One primary study or single source record is being represented as settled consensus or cumulative evidence.",
      "Μία πρωτογενής μελέτη ή μία καταγραφή πηγής παρουσιάζεται ως οριστική συναίνεση ή σωρευτική τεκμηρίωση.",
    ),
    text(
      "Which independent sources and findings that disagree or qualify the result have been checked?",
      "Ποιες ανεξάρτητες πηγές και ποια ευρήματα που διαφωνούν ή περιορίζουν το αποτέλεσμα έχουν ελεγχθεί;",
    ),
    text(
      "One record cannot show the full cumulative pattern, even when its result is informative.",
      "Μία καταγραφή δεν μπορεί να δείξει ολόκληρο το σωρευτικό μοτίβο, ακόμη κι αν το αποτέλεσμά της είναι ενημερωτικό.",
    ),
  ),
  "CSA-CUMULATIVE-ONE-REPLICATION-FINAL": finding(
    text(
      "One replication is being treated as the final answer rather than as one additional piece of cumulative evidence.",
      "Μία επανάληψη αντιμετωπίζεται ως τελική απάντηση αντί ως ένα ακόμη μέρος σωρευτικής τεκμηρίωσης.",
    ),
    text(
      "How consistent are independent replications across samples, settings, measures, and analysis choices?",
      "Πόσο συνεπείς είναι οι ανεξάρτητες επαναλήψεις μεταξύ δειγμάτων, πλαισίων, μετρήσεων και επιλογών ανάλυσης;",
    ),
    text(
      "A replication can update a pattern without resolving every source of uncertainty.",
      "Μία επανάληψη μπορεί να ενημερώσει ένα μοτίβο χωρίς να επιλύσει κάθε πηγή αβεβαιότητας.",
    ),
  ),
  "CSA-CUMULATIVE-SYNTHESIS-NOT-DECISIVE": finding(
    text(
      "A systematic review or meta-analysis is being treated as automatically decisive despite uncertainty, inconsistency, or weak included studies.",
      "Μία συστηματική ανασκόπηση ή μετα-ανάλυση αντιμετωπίζεται ως αυτόματα αποφασιστική παρά την αβεβαιότητα, την ασυνέπεια ή τις αδύναμες συμπεριλαμβανόμενες μελέτες.",
    ),
    text(
      "What do risk of bias, heterogeneity, study similarity, publication bias, and sensitivity analyses show?",
      "Τι δείχνουν ο κίνδυνος μεροληψίας, η ετερογένεια, η ομοιότητα μελετών, η μεροληψία δημοσίευσης και οι αναλύσεις ευαισθησίας;",
    ),
    text(
      "Synthesis can organize and sometimes increase precision around biased or mismatched studies; it does not automatically remove those problems.",
      "Η σύνθεση μπορεί να οργανώσει και μερικές φορές να αυξήσει την ακρίβεια γύρω από μεροληπτικές ή ασύμβατες μελέτες· δεν αφαιρεί αυτόματα αυτά τα προβλήματα.",
    ),
  ),
  "CSA-CUMULATIVE-SUPPORT-NOT-TRUTH": finding(
    text(
      "Additional independent corroboration can increase cumulative support while still leaving the truth of the claim open to further evidence.",
      "Πρόσθετη ανεξάρτητη επιβεβαίωση μπορεί να αυξήσει τη σωρευτική υποστήριξη ενώ αφήνει την αλήθεια του ισχυρισμού ανοικτή σε περαιτέρω τεκμήρια.",
    ),
    text(
      "What limitations, disagreements, and alternative explanations remain across the independent sources?",
      "Ποιοι περιορισμοί, διαφωνίες και εναλλακτικές εξηγήσεις παραμένουν μεταξύ των ανεξάρτητων πηγών;",
    ),
    text(
      "Cumulative support is not a numerical score, pass/fail result, truth verdict, or source-quality ranking.",
      "Η σωρευτική υποστήριξη δεν είναι αριθμητική βαθμολογία, αποτέλεσμα επιτυχίας/αποτυχίας, κρίση αλήθειας ή κατάταξη ποιότητας πηγής.",
    ),
  ),
};

const pageCopy: Record<ClaimSourceAuditorLocale, ClaimSourceAuditorPageCopy> = {
  en: {
    eyebrow: "Public learning · structured inference",
    title: "Claim–Source Auditor",
    introduction:
      "Check whether one written claim is stronger, broader, or more certain than one structured source record supports.",
    status: "Local-only educational tool · no score · no truth verdict",
    boundaryTitle: "What this tool does not decide",
    boundaryBody:
      "It does not decide whether a claim is true, whether a paper is scientifically valid, whether misconduct occurred, whether a quotation was interpreted correctly, or whether a citation should be accepted. It checks structured claim–source fit only.",
    formTitle: "Describe the claim and source",
    formHelp:
      "Choose structured states from the original report. Optional text is displayed only; this tool does not semantically analyse pasted wording.",
    claimLegend: "Claim",
    sourceLegend: "Source record",
    claimTypeLabel: "Claim type",
    wordingStrengthLabel: "Wording strength",
    scopeLabel: "Claim scope",
    claimChecksLabel: "What the claim asserts",
    populationMatchLabel: "Population/context match",
    outcomeMatchLabel: "Outcome/construct match",
    timeframeMatchLabel: "Timeframe match",
    sourceTypeLabel: "Evidence type",
    sourceKindLabel: "Source level",
    sourceLocationLabel: "Source location used",
    relationshipLabel: "Reported relationship",
    estimateLabel: "Estimate and uncertainty reported",
    precisionLabel: "Precision",
    significanceComparisonLabel: "Comparison of significance across studies",
    samplingLabel: "Sampling relevance",
    temporalOrderingLabel: "Temporal ordering",
    comparisonLabel: "Comparison or counterfactual support",
    mechanismMeasuredLabel: "Mechanism directly measured",
    replicationLabel: "Replication or independent corroboration",
    limitationsLabel: "Important limitations disclosed",
    claimTextLabel: "Claim text (optional display only)",
    citationLabel: "Source citation label (optional display only)",
    excerptLabel: "Short source excerpt (optional display only)",
    optionalTextHelp:
      "Bounded text stays in this page's browser memory and never affects rule triggering.",
    evaluate: "Evaluate claim–source fit",
    reset: "Reset all fields",
    validation:
      "Choose a value for each required structured field before evaluating.",
    resultsTitle: "Claim–source fit summary",
    resultIntro:
      "The findings below are deterministic prompts for checking the original report. They are not a score, pass/fail result, approval, or truth judgement.",
    selectedClaimLabel: "Claim",
    selectedSourceLabel: "Source",
    supportTitle: "What the source may support",
    exceedsTitle: "Where the claim exceeds the source",
    informationTitle: "Information still needed",
    questionsTitle: "Questions to check in the original report",
    cautiousTitle: "A more cautious interpretation pattern",
    educationalPattern:
      "Educational pattern only; not an authoritative rewrite.",
    findingsTitle: "Structured findings",
    noFindings:
      "No additional structured mismatch was triggered by these selections. Continue checking the original report and its context.",
    severityLabels: {
      "information-needed": "Information needed",
      caution: "Caution",
      "major-claim-source-mismatch": "Major claim–source mismatch",
    },
    examplesTitle: "Fictional examples",
    examplesBody:
      "These five examples are synthetic teaching cases. Loading one uses the same deterministic evaluator as the form.",
    useExample: "Use example",
    displayOnlyLabel: "Display-only text",
    notAnalysedLabel:
      "Not semantically analysed; it never affects rule triggering.",
    labels: {
      wording: {
        descriptive: "Descriptive",
        tentative: "Tentative or possible",
        associated: "Associated with",
        predictive: "Predicts",
        causal: "Causes or changes",
        mechanistic: "Explains through a mechanism",
        "broad-generalization": "Generalizes broadly",
        definitive: "Proves or definitively establishes",
      },
      scope: {
        "studied-sample": "Studied sample and context",
        "wider-population": "Wider population or context",
      },
      match: {
        match: "Match",
        mismatch: "Mismatch",
        unknown: "Unknown",
        "not-applicable": "Not applicable",
      },
      evidenceState: {
        yes: "Yes",
        no: "No",
        unknown: "Unknown",
        "not-applicable": "Not applicable",
      },
      sourceLocation: {
        unknown: "Unknown / not yet assessed",
        "title-only": "Title only",
        abstract: "Abstract",
        results: "Results",
        discussion: "Discussion",
        "full-report": "Full report",
        "secondary-summary": "Secondary summary",
      },
      relationship: {
        supports: "Supports",
        "partially-supports": "Partially supports",
        "statistically-inconclusive": "Statistically inconclusive",
        contradicts: "Contradicts",
        "not-reported": "Not reported",
        unclear: "Unclear",
      },
      precision: {
        "reasonably-informative": "Reasonably informative",
        weak: "Weak",
        unclear: "Unclear",
        "not-applicable": "Not applicable",
      },
      significanceComparison: {
        "not-compared": "Not compared",
        "different-significance-only": "Different significance only",
        "estimates-differ": "Estimates differ",
        unknown: "Unknown",
      },
      sourceKind: {
        unknown: "Unknown / not yet assessed",
        "primary-study": "Primary study",
        "secondary-source": "Secondary source",
      },
    },
    claimChecks: {
      causation: "The claim asserts causation",
      mechanism: "The claim asserts a mechanism",
      absence: "The claim asserts absence of an effect",
      settled: "The claim presents one source as settled",
      cumulative: "The claim presents the source as cumulative evidence",
    },
  },
  el: {
    eyebrow: "Δημόσια μάθηση · δομημένα συμπεράσματα",
    title: "Ελεγκτής Ισχυρισμού–Πηγής",
    introduction:
      "Ελέγξτε αν ένας γραπτός ισχυρισμός είναι ισχυρότερος, ευρύτερος ή πιο βέβαιος από ό,τι υποστηρίζει μία δομημένη καταγραφή πηγής.",
    status:
      "Τοπικό εκπαιδευτικό εργαλείο · χωρίς βαθμολογία · χωρίς κρίση αλήθειας",
    boundaryTitle: "Τι δεν αποφασίζει αυτό το εργαλείο",
    boundaryBody:
      "Δεν αποφασίζει αν ένας ισχυρισμός είναι αληθής, αν μια εργασία είναι επιστημονικά έγκυρη, αν συνέβη παράπτωμα, αν ένα απόσπασμα ερμηνεύτηκε σωστά ή αν μια παραπομπή πρέπει να γίνει αποδεκτή. Ελέγχει μόνο την αντιστοίχιση δομημένου ισχυρισμού–πηγής.",
    formTitle: "Περιγράψτε τον ισχυρισμό και την πηγή",
    formHelp:
      "Επιλέξτε δομημένες καταστάσεις από την αρχική αναφορά. Το προαιρετικό κείμενο εμφανίζεται μόνο· το εργαλείο δεν αναλύει σημασιολογικά επικολλημένη διατύπωση.",
    claimLegend: "Ισχυρισμός",
    sourceLegend: "Καταγραφή πηγής",
    claimTypeLabel: "Είδος ισχυρισμού",
    wordingStrengthLabel: "Ισχύς διατύπωσης",
    scopeLabel: "Εμβέλεια ισχυρισμού",
    claimChecksLabel: "Τι δηλώνει ο ισχυρισμός",
    populationMatchLabel: "Αντιστοίχιση πληθυσμού/πλαισίου",
    outcomeMatchLabel: "Αντιστοίχιση έκβασης/έννοιας",
    timeframeMatchLabel: "Αντιστοίχιση χρονικού πλαισίου",
    sourceTypeLabel: "Είδος τεκμηρίου",
    sourceKindLabel: "Επίπεδο πηγής",
    sourceLocationLabel: "Χρησιμοποιούμενη θέση πηγής",
    relationshipLabel: "Αναφερόμενη σχέση",
    estimateLabel: "Αναφέρεται εκτίμηση και αβεβαιότητα",
    precisionLabel: "Ακρίβεια",
    significanceComparisonLabel: "Σύγκριση σημαντικότητας μεταξύ μελετών",
    samplingLabel: "Συνάφεια δειγματοληψίας",
    temporalOrderingLabel: "Χρονική σειρά",
    comparisonLabel: "Υποστήριξη σύγκρισης ή αντιπαραδείγματος",
    mechanismMeasuredLabel: "Μετρήθηκε άμεσα ο μηχανισμός",
    replicationLabel: "Επανάληψη ή ανεξάρτητη επιβεβαίωση",
    limitationsLabel: "Αναφέρονται σημαντικοί περιορισμοί",
    claimTextLabel: "Κείμενο ισχυρισμού (προαιρετική εμφάνιση μόνο)",
    citationLabel: "Ετικέτα παραπομπής (προαιρετική εμφάνιση μόνο)",
    excerptLabel: "Σύντομο απόσπασμα πηγής (προαιρετική εμφάνιση μόνο)",
    optionalTextHelp:
      "Το περιορισμένο κείμενο μένει στη μνήμη του φυλλομετρητή αυτής της σελίδας και δεν επηρεάζει ποτέ την ενεργοποίηση κανόνων.",
    evaluate: "Έλεγχος αντιστοίχισης ισχυρισμού–πηγής",
    reset: "Επαναφορά όλων των πεδίων",
    validation:
      "Επιλέξτε τιμή σε κάθε απαιτούμενο δομημένο πεδίο πριν από τον έλεγχο.",
    resultsTitle: "Σύνοψη αντιστοίχισης ισχυρισμού–πηγής",
    resultIntro:
      "Τα παρακάτω ευρήματα είναι ντετερμινιστικές υπενθυμίσεις για τον έλεγχο της αρχικής αναφοράς. Δεν είναι βαθμολογία, αποτέλεσμα επιτυχίας/αποτυχίας, έγκριση ή κρίση αλήθειας.",
    selectedClaimLabel: "Ισχυρισμός",
    selectedSourceLabel: "Πηγή",
    supportTitle: "Τι μπορεί να υποστηρίζει η πηγή",
    exceedsTitle: "Πού ο ισχυρισμός ξεπερνά την πηγή",
    informationTitle: "Πληροφορίες που χρειάζονται ακόμη",
    questionsTitle: "Ερωτήσεις για έλεγχο στην αρχική αναφορά",
    cautiousTitle: "Μοτίβο πιο επιφυλακτικής ερμηνείας",
    educationalPattern:
      "Μόνο εκπαιδευτικό μοτίβο· όχι αυθεντική διόρθωση του κειμένου.",
    findingsTitle: "Δομημένα ευρήματα",
    noFindings:
      "Δεν ενεργοποιήθηκε πρόσθετη δομημένη ασυμφωνία από αυτές τις επιλογές. Συνεχίστε να ελέγχετε την αρχική αναφορά και το πλαίσιό της.",
    severityLabels: {
      "information-needed": "Χρειάζονται πληροφορίες",
      caution: "Επιφύλαξη",
      "major-claim-source-mismatch": "Μεγάλη ασυμφωνία ισχυρισμού–πηγής",
    },
    examplesTitle: "Φανταστικά παραδείγματα",
    examplesBody:
      "Αυτά τα πέντε παραδείγματα είναι συνθετικές εκπαιδευτικές περιπτώσεις. Η φόρτωση χρησιμοποιεί τον ίδιο ντετερμινιστικό ελεγκτή με τη φόρμα.",
    useExample: "Χρήση παραδείγματος",
    displayOnlyLabel: "Κείμενο μόνο για εμφάνιση",
    notAnalysedLabel:
      "Δεν αναλύεται σημασιολογικά και δεν επηρεάζει ποτέ την ενεργοποίηση κανόνων.",
    labels: {
      wording: {
        descriptive: "Περιγραφική",
        tentative: "Επιφυλακτική ή πιθανή",
        associated: "Συσχετίζεται με",
        predictive: "Προβλέπει",
        causal: "Προκαλεί ή αλλάζει",
        mechanistic: "Εξηγεί μέσω μηχανισμού",
        "broad-generalization": "Γενικεύει ευρέως",
        definitive: "Αποδεικνύει ή θεμελιώνει οριστικά",
      },
      scope: {
        "studied-sample": "Μελετημένο δείγμα και πλαίσιο",
        "wider-population": "Ευρύτερος πληθυσμός ή πλαίσιο",
      },
      match: {
        match: "Αντιστοιχεί",
        mismatch: "Δεν αντιστοιχεί",
        unknown: "Άγνωστο",
        "not-applicable": "Δεν εφαρμόζεται",
      },
      evidenceState: {
        yes: "Ναι",
        no: "Όχι",
        unknown: "Άγνωστο",
        "not-applicable": "Δεν εφαρμόζεται",
      },
      sourceLocation: {
        unknown: "Άγνωστο / δεν έχει αξιολογηθεί",
        "title-only": "Μόνο τίτλος",
        abstract: "Περίληψη",
        results: "Αποτελέσματα",
        discussion: "Συζήτηση",
        "full-report": "Πλήρης αναφορά",
        "secondary-summary": "Δευτερογενής σύνοψη",
      },
      relationship: {
        supports: "Υποστηρίζει",
        "partially-supports": "Υποστηρίζει μερικώς",
        "statistically-inconclusive": "Στατιστικά ασαφές",
        contradicts: "Αντιφάσκει",
        "not-reported": "Δεν αναφέρεται",
        unclear: "Ασαφές",
      },
      precision: {
        "reasonably-informative": "Επαρκώς ενημερωτική",
        weak: "Αδύναμη",
        unclear: "Ασαφής",
        "not-applicable": "Δεν εφαρμόζεται",
      },
      significanceComparison: {
        "not-compared": "Δεν συγκρίθηκε",
        "different-significance-only": "Διαφέρει μόνο η σημαντικότητα",
        "estimates-differ": "Διαφέρουν οι εκτιμήσεις",
        unknown: "Άγνωστο",
      },
      sourceKind: {
        unknown: "Άγνωστο / δεν έχει αξιολογηθεί",
        "primary-study": "Πρωτογενής μελέτη",
        "secondary-source": "Δευτερογενής πηγή",
      },
    },
    claimChecks: {
      causation: "Ο ισχυρισμός δηλώνει αιτιότητα",
      mechanism: "Ο ισχυρισμός δηλώνει μηχανισμό",
      absence: "Ο ισχυρισμός δηλώνει απουσία επίδρασης",
      settled: "Ο ισχυρισμός παρουσιάζει μία πηγή ως οριστική",
      cumulative: "Ο ισχυρισμός παρουσιάζει την πηγή ως σωρευτική τεκμηρίωση",
    },
  },
};

export function getPageCopy(
  locale: ClaimSourceAuditorLocale,
): ClaimSourceAuditorPageCopy {
  return pageCopy[locale];
}

export const wordingLabels: Record<
  ClaimSourceAuditorLocale,
  Record<WordingStrength, string>
> = {
  en: pageCopy.en.labels.wording,
  el: pageCopy.el.labels.wording,
};

export const categoryLabels: Record<
  ClaimSourceAuditorLocale,
  Record<ClaimSourceAuditorCategory, string>
> = {
  en: {
    "claim-strength": "Claim strength",
    "design-and-inference": "Design and inference",
    "population-and-context": "Population and context",
    measurement: "Measurement",
    "precision-and-uncertainty": "Precision and uncertainty",
    "source-use": "Source use",
    "cumulative-evidence": "Cumulative evidence",
  },
  el: {
    "claim-strength": "Ισχύς ισχυρισμού",
    "design-and-inference": "Σχεδιασμός και συμπερασματολογία",
    "population-and-context": "Πληθυσμός και πλαίσιο",
    measurement: "Μέτρηση",
    "precision-and-uncertainty": "Ακρίβεια και αβεβαιότητα",
    "source-use": "Χρήση πηγής",
    "cumulative-evidence": "Σωρευτική τεκμηρίωση",
  },
};

export { claimTypeDefinitions, evidenceTypeDefinitions };
