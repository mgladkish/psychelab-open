# PsycheLab Open — Phase 0 Product Specification / Προδιαγραφή Προϊόντος Φάσης 0

| Field / Πεδίο | Value / Τιμή |
|---|---|
| Status / Κατάσταση | Phase 0 planning baseline; not an approved study protocol / Βάση σχεδιασμού Φάσης 0· δεν αποτελεί εγκεκριμένο ερευνητικό πρωτόκολλο |
| Product name / Όνομα προϊόντος | **PsycheLab Open** (provisional / προσωρινό) |
| Version / Έκδοση | 0.1 |
| Decision baseline / Βάση αποφάσεων | 2026-07-18 |
| Companion documents / Συνοδευτικά έγγραφα | `RESEARCH_PLATFORM_SPEC.md`, `TASKS.md`, `DECISION_LOG.md` |

## 1. Product summary / Σύνοψη προϊόντος

**EN.** PsycheLab Open is a bilingual, accessible web platform with two deliberately separate purposes:

1. a public education area that explains psychology and research methods in plain language; and
2. a formal research area in which a person may choose to review and explicitly opt in to a specific, governance-approved study.

The platform is not a health service. It does not diagnose, treat, triage, prescribe, or make clinical claims. Public examples and technical demonstrations use synthetic data and clearly fictional tasks. Formal research content, instruments, scoring rules, and protocols must be supplied by authorized investigators and approved through the applicable governance process; the product team must not invent them.

**EL.** Το PsycheLab Open είναι μια δίγλωσση και προσβάσιμη διαδικτυακή πλατφόρμα με δύο σκόπιμα διαχωρισμένους σκοπούς:

1. έναν δημόσιο χώρο εκπαίδευσης που εξηγεί την ψυχολογία και τις ερευνητικές μεθόδους με απλή γλώσσα· και
2. έναν επίσημο ερευνητικό χώρο όπου ένα άτομο μπορεί να εξετάσει και να επιλέξει ρητά τη συμμετοχή του σε συγκεκριμένη μελέτη που έχει εγκριθεί από τη διακυβέρνηση.

Η πλατφόρμα δεν είναι υπηρεσία υγείας. Δεν παρέχει διάγνωση, θεραπεία, διαλογή περιστατικών, συνταγογράφηση ή κλινικούς ισχυρισμούς. Τα δημόσια παραδείγματα και οι τεχνικές επιδείξεις χρησιμοποιούν συνθετικά δεδομένα και σαφώς φανταστικές εργασίες. Το επίσημο ερευνητικό περιεχόμενο, τα εργαλεία μέτρησης, οι κανόνες βαθμολόγησης και τα πρωτόκολλα παρέχονται από εξουσιοδοτημένους ερευνητές και εγκρίνονται μέσω της κατάλληλης διαδικασίας διακυβέρνησης· η ομάδα προϊόντος δεν τα επινοεί.

## 2. Product outcomes and non-goals / Αποτελέσματα και μη στόχοι

### 2.1 Intended outcomes / Επιδιωκόμενα αποτελέσματα

| Outcome ID | English | Ελληνικά |
|---|---|---|
| O-01 | Make trustworthy, sourced psychology education understandable without turning it into personalized advice. | Να καταστήσει την τεκμηριωμένη εκπαίδευση ψυχολογίας κατανοητή χωρίς να τη μετατρέπει σε εξατομικευμένη συμβουλή. |
| O-02 | Let prospective participants understand a study before making a free, specific, informed choice. | Να επιτρέπει στους υποψήφιους συμμετέχοντες να κατανοούν μια μελέτη πριν από μια ελεύθερη, συγκεκριμένη και ενημερωμένη επιλογή. |
| O-03 | Give authorized research teams a governed, auditable study lifecycle from draft to closure. | Να παρέχει στις εξουσιοδοτημένες ερευνητικές ομάδες έναν ελεγχόμενο και καταγεγραμμένο κύκλο ζωής μελέτης από το προσχέδιο έως το κλείσιμο. |
| O-04 | Make privacy, withdrawal, accessibility, bilingual parity, and human accountability visible product behavior. | Να καθιστά την ιδιωτικότητα, την αποχώρηση, την προσβασιμότητα, τη δίγλωσση ισοτιμία και την ανθρώπινη λογοδοσία ορατή συμπεριφορά του προϊόντος. |

### 2.2 Explicit non-goals / Ρητοί μη στόχοι

**EN.** PsycheLab Open will not, in the MVP:

- provide diagnosis, symptom interpretation, risk prediction, treatment, counseling, therapy, crisis response, or clinician matching;
- present educational interactions as validated tests or return individual scores, labels, profiles, or recommendations;
- invent, adapt, translate, validate, score, or claim permission to use a research instrument;
- infer consent from browsing, silence, a preselected box, or acceptance of general site terms;
- recruit from public browsing behavior, combine public analytics with research records, or sell/share participant data for advertising;
- allow generative AI to determine eligibility, consent validity, withdrawal, safety action, study approval, or participant-facing interpretation;
- serve as a substitute for ethics, legal, data-protection, scientific, accessibility, or security review.

**EL.** Το PsycheLab Open δεν θα παρέχει, στο MVP:

- διάγνωση, ερμηνεία συμπτωμάτων, πρόβλεψη κινδύνου, αγωγή, συμβουλευτική, θεραπεία, ανταπόκριση σε κρίση ή αντιστοίχιση με κλινικό επαγγελματία·
- εκπαιδευτικές αλληλεπιδράσεις ως επικυρωμένα τεστ ούτε ατομικές βαθμολογίες, ετικέτες, προφίλ ή συστάσεις·
- επινόηση, προσαρμογή, μετάφραση, επικύρωση ή βαθμολόγηση ερευνητικού εργαλείου ούτε ισχυρισμό άδειας χρήσης του·
- συναγωγή συγκατάθεσης από την περιήγηση, τη σιωπή, προεπιλεγμένο πλαίσιο ή αποδοχή γενικών όρων ιστοτόπου·
- στρατολόγηση από τη δημόσια συμπεριφορά περιήγησης, συνένωση δημόσιων αναλυτικών με ερευνητικά αρχεία ή πώληση/κοινοποίηση δεδομένων συμμετεχόντων για διαφήμιση·
- χρήση παραγωγικής ΤΝ για απόφαση επιλεξιμότητας, εγκυρότητας συγκατάθεσης, αποχώρησης, ενέργειας ασφάλειας, έγκρισης μελέτης ή ερμηνείας προς συμμετέχοντα·
- υποκατάσταση δεοντολογικού, νομικού, επιστημονικού, προσβασιμότητας, προστασίας δεδομένων ή ασφάλειας ελέγχου.

## 3. Foundational boundary: education is not research / Θεμελιώδες όριο: η εκπαίδευση δεν είναι έρευνα

| Dimension / Διάσταση | Public education / Δημόσια εκπαίδευση | Formal opt-in research / Επίσημη έρευνα με ρητή συμμετοχή |
|---|---|---|
| Entry / Είσοδος | Open browsing; no research enrollment / Ανοικτή περιήγηση· καμία εγγραφή σε έρευνα | A clearly labeled study page followed by a deliberate “Review participation” action / Σαφώς επισημασμένη σελίδα μελέτης και σκόπιμη ενέργεια «Εξέταση συμμετοχής» |
| Purpose / Σκοπός | General education and research literacy / Γενική εκπαίδευση και ερευνητικός γραμματισμός | The purposes stated in one approved study version / Οι σκοποί που δηλώνονται σε μία εγκεκριμένη έκδοση μελέτης |
| Identity / Ταυτότητα | No account required for core content / Δεν απαιτείται λογαριασμός για το βασικό περιεχόμενο | Study-specific participant/session identity with data minimization / Ταυτότητα συμμετέχοντα/συνεδρίας ανά μελέτη με ελαχιστοποίηση δεδομένων |
| Data / Δεδομένα | Essential operational logs and cookie-free aggregate pageviews on reviewed public routes; richer application analytics require separate review and consent where applicable / Απαραίτητα λειτουργικά αρχεία και συγκεντρωτικές προβολές σελίδας χωρίς cookies σε ελεγμένες δημόσιες διαδρομές· πλουσιότερα αναλυτικά εφαρμογής απαιτούν χωριστό έλεγχο και συναίνεση όπου εφαρμόζεται | Only approved fields, lawful basis, retention, access, and export policy for that study / Μόνο εγκεκριμένα πεδία, νομική βάση, διατήρηση, πρόσβαση και πολιτική εξαγωγής της συγκεκριμένης μελέτης |
| Interaction / Αλληλεπίδραση | Synthetic, fictional demonstrations; no individual interpretation / Συνθετικές, φανταστικές επιδείξεις· καμία ατομική ερμηνεία | Investigator-supplied, approved tasks/instruments; faithful versioning / Εργασίες/εργαλεία που παρέχονται από ερευνητή και έχουν εγκριθεί· πιστή έκδοση |
| Result / Αποτέλεσμα | Educational explanation only / Μόνο εκπαιδευτική εξήγηση | No participant-facing result unless explicitly approved in the protocol and governance record / Κανένα αποτέλεσμα προς συμμετέχοντα εκτός αν εγκρίνεται ρητά στο πρωτόκολλο και στο αρχείο διακυβέρνησης |
| Exit / Έξοδος | Leave the page; standard pageviews set no analytics preference cookie / Έξοδος από τη σελίδα· οι τυπικές προβολές σελίδας δεν ορίζουν cookie προτίμησης αναλυτικών | Pause, decline before enrollment, or invoke the study withdrawal flow / Παύση, άρνηση πριν από την εγγραφή ή χρήση της ροής αποχώρησης της μελέτης |

**Mandatory product controls / Υποχρεωτικοί έλεγχοι προϊόντος**

- **PB-01 — Visual and navigational separation / Οπτικός και πλοηγικός διαχωρισμός:** `/learn` and `/research` use persistent area labels, distinct headers, and a boundary notice. A study task cannot be embedded in an education article.
- **PB-02 — No implicit conversion / Καμία σιωπηρή μετατροπή:** reading or using an educational demo never creates a participant record and never pre-fills a study response.
- **PB-03 — Purpose-separated telemetry / Τηλεμετρία διαχωρισμένη κατά σκοπό:** public aggregate pageviews and study events use separate route boundaries, namespaces, access policies, retention schedules, and identifiers. Public pageviews carry no research response or common person-level identifier; custom application analytics remain disabled pending separate approval.
- **PB-04 — Explicit gate / Ρητή πύλη:** research data collection begins only after the active consent version is presented, comprehension requirements defined by the approved protocol are met, and the person records an affirmative action.
- **PB-05 — Search boundary / Όριο αναζήτησης:** public search and external search engines may index approved education and public study-summary pages only; participant, researcher, admin, consent-session, task, and debrief-personalized routes are excluded.

## 4. Users, roles, and jobs / Χρήστες, ρόλοι και ανάγκες

| Role / Ρόλος | Primary job in English | Κύρια ανάγκη στα Ελληνικά |
|---|---|---|
| Public learner / Δημόσιος αναγνώστης | Learn what a concept or research method means, its limits, and where the information came from. | Να μάθει τι σημαίνει μια έννοια ή μέθοδος έρευνας, ποια είναι τα όριά της και από πού προέρχεται η πληροφορία. |
| Prospective participant / Υποψήφιος συμμετέχων | Compare a study’s purpose, activities, time, data use, contacts, foreseeable burdens, benefits statement, withdrawal terms, and debrief before deciding. | Να συγκρίνει σκοπό, δραστηριότητες, χρόνο, χρήση δεδομένων, επαφές, προβλέψιμες επιβαρύνσεις, δήλωση οφέλους, όρους αποχώρησης και ενημέρωση ολοκλήρωσης πριν αποφασίσει. |
| Enrolled participant / Εγγεγραμμένος συμμετέχων | Complete, pause, resume, review consent, change permitted preferences, withdraw, and receive the approved debrief. | Να ολοκληρώνει, διακόπτει προσωρινά, συνεχίζει, επανεξετάζει τη συγκατάθεση, αλλάζει επιτρεπτές προτιμήσεις, αποχωρεί και λαμβάνει την εγκεκριμένη ενημέρωση ολοκλήρωσης. |
| Researcher / Ερευνητής | Configure an approved study faithfully, preview it, submit amendments, monitor operations, and export only authorized data. | Να διαμορφώνει πιστά μια εγκεκριμένη μελέτη, να την προεπισκοπεί, να υποβάλλει τροποποιήσεις, να παρακολουθεί τη λειτουργία και να εξάγει μόνο εξουσιοδοτημένα δεδομένα. |
| Governance reviewer / Ελεγκτής διακυβέρνησης | Review evidence, versions, translations, data plans, accessibility, and unresolved conditions before activation. | Να ελέγχει τεκμήρια, εκδόσεις, μεταφράσεις, σχέδια δεδομένων, προσβασιμότητα και εκκρεμείς όρους πριν από την ενεργοποίηση. |
| Platform administrator / Διαχειριστής πλατφόρμας | Manage access, approved configuration, incidents, retention jobs, feature flags, and audit evidence without silently editing study content. | Να διαχειρίζεται πρόσβαση, εγκεκριμένη διαμόρφωση, περιστατικά, εργασίες διατήρησης, σημαίες λειτουργιών και τεκμήρια ελέγχου χωρίς σιωπηρή επεξεργασία περιεχομένου μελέτης. |
| Privacy/security/support staff / Προσωπικό ιδιωτικότητας, ασφάλειας και υποστήριξης | Fulfil scoped requests and incidents with least privilege and a traceable case record. | Να διεκπεραιώνει οριοθετημένα αιτήματα και περιστατικά με ελάχιστα δικαιώματα και ιχνηλάσιμο αρχείο υπόθεσης. |

## 5. Information architecture and screens / Αρχιτεκτονική πληροφορίας και οθόνες

### 5.1 Public education screens / Οθόνες δημόσιας εκπαίδευσης

| Screen ID | Screen / Οθόνη | Minimum content / Ελάχιστο περιεχόμενο |
|---|---|---|
| EDU-01 | Home / Αρχική | Purpose, two-area boundary, featured reviewed education, language switcher, accessibility and privacy links; no “assessment” framing. / Σκοπός, όριο δύο χώρων, επιλεγμένη ελεγμένη εκπαίδευση, επιλογή γλώσσας, σύνδεσμοι προσβασιμότητας και ιδιωτικότητας· χωρίς πλαισίωση «αξιολόγησης». |
| EDU-02 | Learn index / Ευρετήριο μάθησης | Topic and method filters, review date, source status, plain-language summaries. / Φίλτρα θέματος και μεθόδου, ημερομηνία ελέγχου, κατάσταση πηγών, περιλήψεις απλής γλώσσας. |
| EDU-03 | Article / Άρθρο | Learning goals, content, limits/uncertainty, citations, author/reviewer, version, reviewed date, correction link, related terms. / Μαθησιακοί στόχοι, περιεχόμενο, όρια/αβεβαιότητα, παραπομπές, συντάκτης/ελεγκτής, έκδοση, ημερομηνία ελέγχου, σύνδεσμος διόρθωσης, σχετικοί όροι. |
| EDU-04 | Glossary and methods / Γλωσσάρι και μέθοδοι | Bilingual definitions, examples, limitations, cross-links. / Δίγλωσσοι ορισμοί, παραδείγματα, περιορισμοί, διασυνδέσεις. |
| EDU-05 | Synthetic demo / Συνθετική επίδειξη | Persistent “fictional demonstration” label, generated sample data, explanation of a technical concept, reset control, no score/profile/diagnostic language, no research persistence. / Μόνιμη ένδειξη «φανταστική επίδειξη», παραγόμενα δείγματα δεδομένων, εξήγηση τεχνικής έννοιας, επαναφορά, χωρίς βαθμολογία/προφίλ/διαγνωστική γλώσσα και χωρίς ερευνητική αποθήκευση. |
| EDU-06 | Trust pages / Σελίδες εμπιστοσύνης | Editorial policy, research boundary, privacy, accessibility, AI disclosure, corrections, governance contacts. / Πολιτική σύνταξης, όριο έρευνας, ιδιωτικότητα, προσβασιμότητα, γνωστοποίηση ΤΝ, διορθώσεις, επαφές διακυβέρνησης. |

### 5.2 Participant research screens / Ερευνητικές οθόνες συμμετέχοντα

| Screen ID | Screen / Οθόνη | Minimum content / Ελάχιστο περιεχόμενο |
|---|---|---|
| PAR-01 | Public study directory / Δημόσιος κατάλογος μελετών | Only approved recruitment summaries; status, language, broad inclusion information, time estimate, site/investigator, approval reference, contact. / Μόνο εγκεκριμένες περιλήψεις στρατολόγησης· κατάσταση, γλώσσα, γενικές πληροφορίες ένταξης, εκτίμηση χρόνου, φορέας/ερευνητής, αναφορά έγκρισης, επαφή. |
| PAR-02 | Study details / Λεπτομέρειες μελέτης | Approved purpose, activities, data categories, retention summary, foreseeable burdens, benefits statement without guarantee, compensation if applicable, contacts, withdrawal preview, version date. / Εγκεκριμένος σκοπός, δραστηριότητες, κατηγορίες δεδομένων, περίληψη διατήρησης, προβλέψιμες επιβαρύνσεις, δήλωση οφέλους χωρίς εγγύηση, αποζημίωση αν ισχύει, επαφές, προεπισκόπηση αποχώρησης, ημερομηνία έκδοσης. |
| PAR-03 | Eligibility / Επιλεξιμότητα | Only approved, necessary, non-diagnostic eligibility questions; explanation of handling and what happens on ineligibility. / Μόνο εγκεκριμένες, αναγκαίες και μη διαγνωστικές ερωτήσεις επιλεξιμότητας· εξήγηση χειρισμού και συνέπειας μη επιλεξιμότητας. |
| PAR-04 | Consent / Συγκατάθεση | Active version, layered summary and full text, required/optional choices, contacts, comprehension step if approved, download/print, affirmative record, no preselected choices. / Ενεργή έκδοση, διαβαθμισμένη περίληψη και πλήρες κείμενο, υποχρεωτικές/προαιρετικές επιλογές, επαφές, βήμα κατανόησης αν έχει εγκριθεί, λήψη/εκτύπωση, θετική καταγραφή, χωρίς προεπιλογές. |
| PAR-05 | Task runner / Εκτέλεση εργασιών | Approved content version, progress without coercive language, save/pause/resume as allowed, validation, accessibility, support link, neutral exit. / Εγκεκριμένη έκδοση περιεχομένου, πρόοδος χωρίς πιεστική γλώσσα, αποθήκευση/παύση/συνέχιση όπου επιτρέπεται, επικύρωση, προσβασιμότητα, σύνδεσμος υποστήριξης, ουδέτερη έξοδος. |
| PAR-06 | Participation controls / Έλεγχοι συμμετοχής | Study status, consent receipt/version, optional preference controls, withdrawal action and consequences, contact route. / Κατάσταση μελέτης, απόδειξη/έκδοση συγκατάθεσης, έλεγχοι προαιρετικών προτιμήσεων, ενέργεια και συνέπειες αποχώρησης, οδός επαφής. |
| PAR-07 | Debrief / Ενημέρωση ολοκλήρωσης | Approved debrief version, timing/release condition, study explanation, any approved disclosure, contacts, withdrawal reminder, accessible copy. / Εγκεκριμένη έκδοση ενημέρωσης, χρόνος/συνθήκη διάθεσης, εξήγηση μελέτης, τυχόν εγκεκριμένη γνωστοποίηση, επαφές, υπενθύμιση αποχώρησης, προσβάσιμο αντίγραφο. |

### 5.3 Researcher workspace / Χώρος εργασίας ερευνητή

- **RES-01 Study dashboard / Πίνακας μελέτης:** lifecycle state, approved version, recruitment state, unresolved conditions, operational counts with small-cell suppression where required, upcoming expiry/retention milestones.
- **RES-02 Study builder / Δημιουργία μελέτης:** structured metadata, approved eligibility logic, investigator-supplied task/content import, data-field manifest, language variants, preview. It contains no invented instrument library and no default scoring model.
- **RES-03 Consent and debrief versions / Εκδόσεις συγκατάθεσης και ενημέρωσης:** immutable published versions, comparison view, effective date, translation status, approval evidence, re-consent plan.
- **RES-04 Workflow preview / Προεπισκόπηση ροής:** test all branches with synthetic test identities and synthetic responses; test records are visibly marked and excluded from research exports.
- **RES-05 Amendment submission / Υποβολή τροποποίησης:** change summary, affected fields/tasks/text, risk impact, required evidence, requested activation date; no self-approval.
- **RES-06 Operations monitor / Παρακολούθηση λειτουργίας:** completion/error trends, consent-version distribution, withdrawals, incidents, missing debriefs; no unapproved participant profiling.
- **RES-07 Data access/export / Πρόσβαση και εξαγωγή:** permissioned, purpose-bound export request, field preview, pseudonymization state, approval/expiry, watermark/manifest, auditable download.
- **RES-08 Closure and archive / Κλείσιμο και αρχειοθέτηση:** stop recruitment, participant/debrief checks, retention schedule, archive package, destruction/retention confirmation.

### 5.4 Governance and administrator workspace / Χώρος διακυβέρνησης και διαχείρισης

- **ADM-01 Review queue / Ουρά ελέγχου:** studies and amendments by status, assigned reviewers, conditions, due dates, conflict declaration.
- **ADM-02 Review dossier / Φάκελος ελέγχου:** protocol and approval references, data plan, consent/debrief, translations, accessibility, recruitment, instrument license/authorization evidence supplied by the study team, security classification, decisions.
- **ADM-03 Roles and access / Ρόλοι και πρόσβαση:** organization/study scopes, least-privilege templates, approvals, expiry, access review, emergency access with reason and alert.
- **ADM-04 Audit and evidence / Έλεγχος και τεκμήρια:** immutable event search, actor/action/time/object/version/reason, case export, access boundaries.
- **ADM-05 Privacy and retention / Ιδιωτικότητα και διατήρηση:** rights-request cases, withdrawal jobs, retention/destruction queue, legal hold visibility, failure/retry evidence.
- **ADM-06 Incident center / Κέντρο περιστατικών:** severity, containment, affected scope, notification decision, actions, lessons, closure approval.
- **ADM-07 Platform content and SEO / Περιεχόμενο και SEO:** education review workflow, bilingual parity, citations, canonical/hreflang preview, index controls, correction history.
- **ADM-08 Feature and AI controls / Έλεγχοι λειτουργιών και ΤΝ:** global, organization, study, and user-level state; allowed use, model/provider/version, data-handling disclosure, human owner, rollback/kill switch.

## 6. Functional requirements / Λειτουργικές απαιτήσεις

| ID | Requirement / Απαίτηση | Verification / Επαλήθευση |
|---|---|---|
| FR-01 | Every page exposes a persistent EN/EL switch and preserves equivalent route context; missing translations block publication for required participant-facing material. / Κάθε σελίδα διαθέτει μόνιμη εναλλαγή EN/EL και διατηρεί το αντίστοιχο πλαίσιο διαδρομής· ελλιπείς μεταφράσεις εμποδίζουν τη δημοσίευση υποχρεωτικού υλικού προς συμμετέχοντα. | Route parity and publish-block tests / Δοκιμές ισοτιμίας διαδρομών και αποκλεισμού δημοσίευσης |
| FR-02 | Public education publication requires author, independent reviewer, sources, limitations, version, review date, and correction route. / Η δημοσίευση δημόσιας εκπαίδευσης απαιτεί συντάκτη, ανεξάρτητο ελεγκτή, πηγές, περιορισμούς, έκδοση, ημερομηνία επανεξέτασης και οδό διόρθωσης. | Content schema and workflow tests / Δοκιμές σχήματος περιεχομένου και ροής |
| FR-03 | Synthetic demos must carry non-removable labels and never write to research tables or emit research events. / Οι συνθετικές επιδείξεις φέρουν μη αφαιρούμενη ένδειξη και δεν γράφουν ποτέ σε ερευνητικούς πίνακες ούτε εκπέμπουν ερευνητικά συμβάντα. | UI, network, and storage test / Δοκιμή διεπαφής, δικτύου και αποθήκευσης |
| FR-04 | Only a governance-approved study version may move to recruiting; activation requires all hard-gate evidence listed in `RESEARCH_PLATFORM_SPEC.md`. / Μόνο έκδοση μελέτης εγκεκριμένη από τη διακυβέρνηση μπορεί να περάσει σε στρατολόγηση· η ενεργοποίηση απαιτεί όλα τα τεκμήρια υποχρεωτικής πύλης του `RESEARCH_PLATFORM_SPEC.md`. | State-machine tests and approval audit / Δοκιμές μηχανής καταστάσεων και έλεγχος έγκρισης |
| FR-05 | Consent is study-specific and versioned; the record includes participant/session pseudonym, study/version, language, presented document hash, required and optional choices, timestamp, and affirmative action. / Η συγκατάθεση είναι συγκεκριμένη και εκδομένη ανά μελέτη· η εγγραφή περιλαμβάνει ψευδώνυμο συμμετέχοντα/συνεδρίας, μελέτη/έκδοση, γλώσσα, αποτύπωμα παρουσιασμένου εγγράφου, υποχρεωτικές και προαιρετικές επιλογές, χρόνο και θετική ενέργεια. | Record-schema and replay test / Δοκιμή σχήματος εγγραφής και αναπαραγωγής |
| FR-06 | A material amendment creates a new immutable version and an explicit governance decision; affected participants are paused or re-consented according to the approved transition plan. / Ουσιώδης τροποποίηση δημιουργεί νέα αμετάβλητη έκδοση και ρητή απόφαση διακυβέρνησης· οι επηρεαζόμενοι συμμετέχοντες τίθενται σε παύση ή επανασυναινούν σύμφωνα με το εγκεκριμένο σχέδιο μετάβασης. | Version diff and transition tests / Δοκιμές διαφορών έκδοσης και μετάβασης |
| FR-07 | Participants can reach withdrawal in no more than three purposeful actions from participation controls; the UI states what can be stopped, deleted, retained, or may already be irreversibly anonymized, using approved wording. / Οι συμμετέχοντες φθάνουν στην αποχώρηση με έως τρεις σκόπιμες ενέργειες από τους ελέγχους συμμετοχής· η διεπαφή δηλώνει τι μπορεί να σταματήσει, διαγραφεί, διατηρηθεί ή έχει ήδη ανωνυμοποιηθεί μη αναστρέψιμα, με εγκεκριμένη διατύπωση. | Usability and lifecycle job test / Δοκιμή χρηστικότητας και εργασίας κύκλου ζωής |
| FR-08 | The approved debrief is released on the configured event/time, recorded, downloadable, and recoverable if delivery fails. / Η εγκεκριμένη ενημέρωση ολοκλήρωσης διατίθεται στο ρυθμισμένο συμβάν/χρόνο, καταγράφεται, λαμβάνεται και ανακτάται αν αποτύχει η παράδοση. | Release, retry, and receipt tests / Δοκιμές διάθεσης, επανάληψης και απόδειξης |
| FR-09 | Research data export requires an active scoped role, approved purpose, field allowlist, expiry, and audit event; direct bulk export is denied by default. / Η εξαγωγή ερευνητικών δεδομένων απαιτεί ενεργό οριοθετημένο ρόλο, εγκεκριμένο σκοπό, λίστα επιτρεπτών πεδίων, λήξη και συμβάν ελέγχου· η άμεση μαζική εξαγωγή απορρίπτεται εξ ορισμού. | Authorization matrix and negative tests / Πίνακας εξουσιοδότησης και αρνητικές δοκιμές |
| FR-10 | Every privileged mutation records actor, role, action, object, before/after version references, time, reason/case, and outcome in an append-only audit trail. / Κάθε προνομιούχος μεταβολή καταγράφει δράστη, ρόλο, ενέργεια, αντικείμενο, αναφορές πριν/μετά, χρόνο, αιτία/υπόθεση και αποτέλεσμα σε αρχείο μόνο προσθήκης. | Audit completeness test / Δοκιμή πληρότητας ελέγχου |
| FR-11 | AI is optional, off by default for participant-facing and study functions, and disableable at global, organization, study, and user levels without loss of a core workflow. / Η ΤΝ είναι προαιρετική, απενεργοποιημένη εξ ορισμού για λειτουργίες συμμετέχοντα και μελέτης και απενεργοποιείται σε επίπεδο πλατφόρμας, οργανισμού, μελέτης και χρήστη χωρίς απώλεια βασικής ροής. | Four-level kill-switch and fallback tests / Δοκιμές τεσσάρων επιπέδων απενεργοποίησης και εναλλακτικής ροής |
| FR-12 | Participant/research/admin routes use role-aware authentication, session expiry, re-authentication for sensitive actions, and denial logging; public education remains usable without an account. / Οι διαδρομές συμμετέχοντα/έρευνας/διαχείρισης χρησιμοποιούν έλεγχο ταυτότητας ανά ρόλο, λήξη συνεδρίας, επανέλεγχο για ευαίσθητες ενέργειες και καταγραφή άρνησης· η δημόσια εκπαίδευση παραμένει διαθέσιμη χωρίς λογαριασμό. | Auth/session test suite / Σειρά δοκιμών ταυτότητας/συνεδρίας |

## 7. Content and safety policy / Πολιτική περιεχομένου και ασφάλειας

**EN.** All participant- and public-facing copy must be factual, neutral, comprehensible, and reviewed in both languages. It must distinguish evidence from uncertainty, avoid guaranteed benefit, avoid coercive urgency, and never imply that a user’s interaction reveals a condition or personal psychological truth. A visible notice explains that the platform is informational/research infrastructure, not a health or emergency service. Where governance determines that contextual support information is appropriate, the page displays approved, locale-appropriate contact information without presenting the platform itself as crisis response.

**EL.** Όλο το κείμενο προς συμμετέχοντες και κοινό πρέπει να είναι πραγματολογικό, ουδέτερο, κατανοητό και ελεγμένο και στις δύο γλώσσες. Διακρίνει τα τεκμήρια από την αβεβαιότητα, αποφεύγει εγγυημένο όφελος και πιεστική επείγουσα γλώσσα και δεν υπονοεί ποτέ ότι μια αλληλεπίδραση αποκαλύπτει πάθηση ή προσωπική ψυχολογική αλήθεια. Ορατή ειδοποίηση εξηγεί ότι η πλατφόρμα αποτελεί πληροφοριακή/ερευνητική υποδομή και όχι υπηρεσία υγείας ή έκτακτης ανάγκης. Όπου η διακυβέρνηση κρίνει κατάλληλες πληροφορίες υποστήριξης πλαισίου, η σελίδα εμφανίζει εγκεκριμένα, τοπικά κατάλληλα στοιχεία επικοινωνίας χωρίς να παρουσιάζει την πλατφόρμα ως ανταπόκριση σε κρίση.

### Instrument and protocol integrity / Ακεραιότητα εργαλείων και πρωτοκόλλων

- The platform stores and renders only material supplied by an authorized study team and tied to approval/licensing evidence. / Η πλατφόρμα αποθηκεύει και εμφανίζει μόνο υλικό που παρέχεται από εξουσιοδοτημένη ομάδα μελέτης και συνδέεται με τεκμήρια έγκρισης/άδειας.
- No team member may fill a missing item, translation, scoring key, cutoff, branch, safety rule, or debrief statement by “best guess.” / Κανένα μέλος ομάδας δεν συμπληρώνει ελλιπές στοιχείο, μετάφραση, κλείδα βαθμολόγησης, όριο, διακλάδωση, κανόνα ασφάλειας ή δήλωση ενημέρωσης με «καλύτερη εικασία».
- Missing or ambiguous protocol content is a blocking governance issue. / Ελλιπές ή αμφίσημο περιεχόμενο πρωτοκόλλου αποτελεί ζήτημα που εμποδίζει την έγκριση.
- Technical fixtures use conspicuous synthetic identifiers and are excluded from production research datasets. / Τα τεχνικά δεδομένα δοκιμής χρησιμοποιούν εμφανή συνθετικά αναγνωριστικά και εξαιρούνται από παραγωγικά ερευνητικά σύνολα.

## 8. AI policy / Πολιτική ΤΝ

**EN.** AI is an optional assistive feature, not a dependency or decision-maker. Phase 0 permits only design exploration with synthetic or public, non-sensitive content. An MVP AI feature may be considered later only after a separate approved use case, data-protection/security review, evaluation plan, disclosure, human accountability, provider/model/version record, and non-AI fallback exist. Raw participant data, direct identifiers, consent records, and unpublished instruments must not be sent to an AI provider under the baseline scope.

**EL.** Η ΤΝ είναι προαιρετική υποστηρικτική λειτουργία, όχι εξάρτηση ή φορέας απόφασης. Η Φάση 0 επιτρέπει μόνο διερεύνηση σχεδιασμού με συνθετικό ή δημόσιο, μη ευαίσθητο περιεχόμενο. Μια λειτουργία ΤΝ στο MVP μπορεί να εξεταστεί αργότερα μόνο μετά από ξεχωριστά εγκεκριμένη περίπτωση χρήσης, έλεγχο προστασίας δεδομένων/ασφάλειας, σχέδιο αξιολόγησης, γνωστοποίηση, ανθρώπινη λογοδοσία, καταγραφή παρόχου/μοντέλου/έκδοσης και εναλλακτική χωρίς ΤΝ. Ακατέργαστα δεδομένα συμμετεχόντων, άμεσα αναγνωριστικά, εγγραφές συγκατάθεσης και μη δημοσιευμένα εργαλεία δεν αποστέλλονται σε πάροχο ΤΝ στο βασικό πεδίο.

**Prohibited decisions / Απαγορευμένες αποφάσεις:** study approval, scientific validity, eligibility, capacity or consent validity, withdrawal outcome, adverse-event handling, risk classification, re-identification, participant scoring/interpretation, or sanctions against a user.

## 9. Privacy and security baseline / Βάση ιδιωτικότητας και ασφάλειας

| Control area / Πεδίο ελέγχου | Baseline / Βάση |
|---|---|
| Data minimization / Ελαχιστοποίηση | Each study declares every field, purpose, source, sensitivity, lawful basis, retention, recipients, and whether optional; undeclared fields are rejected. / Κάθε μελέτη δηλώνει κάθε πεδίο, σκοπό, πηγή, ευαισθησία, νομική βάση, διατήρηση, αποδέκτες και αν είναι προαιρετικό· αδήλωτα πεδία απορρίπτονται. |
| Separation / Διαχωρισμός | Contact/identity mapping is separated from response data; study pseudonyms are not reused across studies; public analytics cannot resolve a participant. / Η αντιστοίχιση επαφής/ταυτότητας χωρίζεται από τα δεδομένα απαντήσεων· τα ψευδώνυμα δεν επαναχρησιμοποιούνται μεταξύ μελετών· τα δημόσια αναλυτικά δεν μπορούν να ταυτοποιήσουν συμμετέχοντα. |
| Encryption / Κρυπτογράφηση | TLS in transit, managed encryption at rest, documented key ownership/rotation, secret manager, no secrets in code or logs. / TLS κατά τη μεταφορά, διαχειριζόμενη κρυπτογράφηση σε αποθήκευση, τεκμηριωμένη κυριότητα/εναλλαγή κλειδιών, διαχείριση μυστικών, κανένα μυστικό σε κώδικα ή αρχεία καταγραφής. |
| Access / Πρόσβαση | Least privilege, MFA for privileged roles, organization/study scope, periodic recertification, rapid revocation, and controlled emergency access. / Ελάχιστα δικαιώματα, MFA για προνομιούχους ρόλους, όριο οργανισμού/μελέτης, περιοδική επαναπιστοποίηση, ταχεία ανάκληση και ελεγχόμενη επείγουσα πρόσβαση. |
| Retention and deletion / Διατήρηση και διαγραφή | Configured per approved study; automated jobs are previewable, idempotent, retryable, evidenced, and respect documented legal holds. / Ρυθμίζονται ανά εγκεκριμένη μελέτη· οι αυτοματοποιημένες εργασίες προεπισκοπούνται, είναι ιδιοδύναμες, επαναλήψιμες, τεκμηριωμένες και σέβονται καταγεγραμμένη νομική δέσμευση. |
| Logging / Καταγραφή | Logs exclude response bodies, consent text, credentials, and unnecessary identifiers; access to logs is scoped and audited. / Τα αρχεία εξαιρούν σώματα απαντήσεων, κείμενο συγκατάθεσης, διαπιστευτήρια και περιττά αναγνωριστικά· η πρόσβαση είναι οριοθετημένη και ελέγχεται. |
| Resilience / Ανθεκτικότητα | Backups, restore tests, recovery objectives, dependency inventory, vulnerability management, rate limiting, monitoring, and incident playbooks are required before live research. / Αντίγραφα, δοκιμές επαναφοράς, στόχοι ανάκαμψης, απογραφή εξαρτήσεων, διαχείριση ευπαθειών, περιορισμός ρυθμού, παρακολούθηση και σχέδια περιστατικών απαιτούνται πριν από ζωντανή έρευνα. |
| Rights and requests / Δικαιώματα και αιτήματα | Verified, scoped request workflow with deadlines, identity-minimizing verification, action log, review, and response; study-specific limits are explained. / Επαληθευμένη και οριοθετημένη ροή αιτημάτων με προθεσμίες, επαλήθευση ελάχιστης ταυτότητας, αρχείο ενεργειών, έλεγχο και απάντηση· εξηγούνται οι περιορισμοί ανά μελέτη. |

The final legal basis, controller/processor roles, notices, retention periods, hosting region, and cross-border transfer controls are governance decisions for each deployment and study; this specification does not assert them. / Η τελική νομική βάση, οι ρόλοι υπευθύνου/εκτελούντος, οι ενημερώσεις, οι περίοδοι διατήρησης, η περιοχή φιλοξενίας και οι έλεγχοι διασυνοριακής μεταφοράς αποτελούν αποφάσεις διακυβέρνησης ανά εγκατάσταση και μελέτη· η παρούσα προδιαγραφή δεν τα προδικάζει.

## 10. Accessibility, language, and inclusive design / Προσβασιμότητα, γλώσσα και συμπεριληπτικός σχεδιασμός

- Target WCAG 2.2 AA for public, participant, researcher, and admin journeys; include keyboard-only, screen-reader, zoom/reflow, focus, contrast, error, motion, and time-limit tests. / Στόχος WCAG 2.2 AA για δημόσιες, συμμετοχικές, ερευνητικές και διαχειριστικές ροές· δοκιμές πληκτρολογίου, αναγνώστη οθόνης, μεγέθυνσης/αναδίπλωσης, εστίασης, αντίθεσης, σφαλμάτων, κίνησης και χρονικών ορίων.
- English and Greek are first-class locales with semantic language tags, locale-appropriate formats, searchable Unicode, and independent human review. / Αγγλικά και Ελληνικά είναι ισότιμες γλώσσες με σημασιολογικές ετικέτες, τοπικές μορφές, αναζητήσιμο Unicode και ανεξάρτητο ανθρώπινο έλεγχο.
- Participant material cannot fall back silently to another language. / Το υλικό συμμετέχοντα δεν μεταπίπτει σιωπηρά σε άλλη γλώσσα.
- Reading level, jargon expansion, short summaries, and full-detail layers are tested with users; simplification must not remove material consent information. / Το αναγνωστικό επίπεδο, η επεξήγηση όρων, οι σύντομες περιλήψεις και τα πλήρη επίπεδα δοκιμάζονται με χρήστες· η απλοποίηση δεν αφαιρεί ουσιώδεις πληροφορίες συγκατάθεσης.
- No color-only status, forced animation, manipulative countdown, or participation streak. / Καμία κατάσταση μόνο με χρώμα, υποχρεωτική κίνηση, χειριστική αντίστροφη μέτρηση ή «σειρά» συμμετοχής.

## 11. Public discovery and SEO / Δημόσια ανακάλυψη και SEO

**Indexable / Ευρετηριάσιμο:** approved education pages, glossary/method pages, trust pages, and governance-approved public study summaries. Each has unique bilingual title/description, canonical URL, reciprocal `hreflang` (`en`, `el`, and an intentional `x-default`), valid structured data where truthful, source/review metadata, sitemap membership, and meaningful internal links.

**Never index / Ποτέ ευρετηριάσιμο:** eligibility, consent, participant task, account, withdrawal, personalized debrief, researcher/admin, preview, test, export, incident, and audit routes. Enforce authenticated access where appropriate, `noindex`, sitemap exclusion, non-guessable object authorization, and cache controls; `robots.txt` alone is insufficient.

**Quality constraints / Περιορισμοί ποιότητας:** no doorway pages, automated topic farms, hidden text, fabricated authorship, fabricated citations, diagnostic keyword targeting, or AI-generated publication without the same human editorial review. SEO metrics must not influence study eligibility, recruitment pressure, consent presentation, or research data collection.

## 12. Operational success measures / Λειτουργικοί δείκτες επιτυχίας

These measures evaluate the platform, not participants and not scientific outcomes. / Οι δείκτες αξιολογούν την πλατφόρμα, όχι τους συμμετέχοντες ούτε επιστημονικά αποτελέσματα.

| Measure / Δείκτης | MVP target / Στόχος MVP |
|---|---|
| Boundary integrity / Ακεραιότητα ορίου | 100% of tested education sessions create no research record; zero shared person-level identifier across areas. / 100% των δοκιμασμένων εκπαιδευτικών συνεδριών δεν δημιουργεί ερευνητική εγγραφή· μηδενικό κοινό προσωπικό αναγνωριστικό. |
| Consent reproducibility / Αναπαραγωγιμότητα συγκατάθεσης | 100% sampled consent records reproduce the exact presented approved version, language, choices, and time. / 100% των δειγματοληπτικών εγγραφών αναπαράγει την ακριβή εγκεκριμένη έκδοση, γλώσσα, επιλογές και χρόνο. |
| Withdrawal handling / Χειρισμός αποχώρησης | 100% of test cases reach a deterministic recorded outcome; no new task data after effective withdrawal. / 100% των δοκιμών καταλήγει σε καθορισμένο καταγεγραμμένο αποτέλεσμα· κανένα νέο δεδομένο εργασίας μετά την ισχύ αποχώρησης. |
| Bilingual parity / Δίγλωσση ισοτιμία | 100% required pages and participant artifacts pass parity and independent review before publication. / 100% των απαιτούμενων σελίδων και τεκμηρίων συμμετέχοντα περνά έλεγχο ισοτιμίας και ανεξάρτητο έλεγχο. |
| Accessibility / Προσβασιμότητα | Zero known critical/serious issues in gated journeys; all acceptance journeys keyboard- and screen-reader-completable. / Μηδέν γνωστά κρίσιμα/σοβαρά ζητήματα στις ελεγχόμενες ροές· όλες ολοκληρώνονται με πληκτρολόγιο και αναγνώστη οθόνης. |
| Privileged audit coverage / Κάλυψη προνομιούχου ελέγχου | 100% of privileged mutation test cases emit complete audit events. / 100% των δοκιμών προνομιούχων μεταβολών εκπέμπει πλήρη συμβάντα ελέγχου. |
| AI independence / Ανεξαρτησία από ΤΝ | 100% of core acceptance journeys succeed with all AI controls disabled. / 100% των βασικών ροών αποδοχής επιτυγχάνει με όλους τους ελέγχους ΤΝ απενεργοποιημένους. |

No target is set for consent rate, completion rate, time-on-page, or response pattern because optimizing those can conflict with free choice and research integrity. Operational dropout/error signals may be reviewed only in aggregate with approved safeguards. / Δεν τίθεται στόχος για ποσοστό συγκατάθεσης, ολοκλήρωσης, χρόνο στη σελίδα ή μοτίβο απαντήσεων, επειδή η βελτιστοποίησή τους μπορεί να συγκρούεται με την ελεύθερη επιλογή και την ερευνητική ακεραιότητα. Λειτουργικά σήματα εγκατάλειψης/σφάλματος εξετάζονται μόνο συγκεντρωτικά με εγκεκριμένες δικλείδες.

## 13. MVP scope and explicit cuts / Πεδίο MVP και ρητές περικοπές

### 13.1 MVP includes / Το MVP περιλαμβάνει

1. Reviewed bilingual public education publishing, glossary, citations, corrections, and one clearly synthetic non-persistent technical demo. / Ελεγμένη δίγλωσση δημοσίευση εκπαίδευσης, γλωσσάρι, παραπομπές, διορθώσεις και μία σαφώς συνθετική μη μόνιμη τεχνική επίδειξη.
2. A public directory for governance-approved study summaries. / Δημόσιο κατάλογο εγκεκριμένων περιλήψεων μελετών.
3. One low-complexity, minimal-risk pilot configuration using only investigator-supplied and governance-approved content; the classification and permission must be confirmed by the responsible bodies. / Μία πιλοτική διαμόρφωση χαμηλής πολυπλοκότητας και ελάχιστου κινδύνου με αποκλειστικά περιεχόμενο που παρέχεται από ερευνητή και εγκρίνεται από τη διακυβέρνηση· ο χαρακτηρισμός και η άδεια επιβεβαιώνονται από τα αρμόδια όργανα.
4. Study-specific eligibility, consent/versioning, task flow, pause/resume where approved, withdrawal, debrief, and closure. / Επιλεξιμότητα, συγκατάθεση/εκδόσεις, ροή εργασίας, παύση/συνέχιση όπου εγκρίνεται, αποχώρηση, ενημέρωση ολοκλήρωσης και κλείσιμο ανά μελέτη.
5. Researcher builder/preview/amendment/monitor/export/closure screens and admin review/access/audit/privacy/retention/incident controls. / Οθόνες ερευνητή για δημιουργία/προεπισκόπηση/τροποποίηση/παρακολούθηση/εξαγωγή/κλείσιμο και διαχειριστικούς ελέγχους έγκρισης/πρόσβασης/ελέγχου/ιδιωτικότητας/διατήρησης/περιστατικών.
6. English and Greek parity, WCAG 2.2 AA target, security baseline, audit trail, and manually supervised retention/withdrawal jobs. / Ισοτιμία Αγγλικών και Ελληνικών, στόχο WCAG 2.2 AA, βάση ασφάλειας, αρχείο ελέγχου και χειροκίνητα εποπτευόμενες εργασίες διατήρησης/αποχώρησης.

### 13.2 Explicitly cut from MVP / Ρητά εκτός MVP

| Cut / Περικοπή | Reason / Αιτιολογία | Reconsideration gate / Πύλη επανεξέτασης |
|---|---|---|
| Native mobile apps and offline research / Εγγενείς εφαρμογές και έρευνα εκτός σύνδεσης | Consent/version sync and device-data risk / Κίνδυνος συγχρονισμού συγκατάθεσης/εκδόσεων και δεδομένων συσκευής | Post-pilot threat/privacy review and proven need / Μετά τον πιλότο, έλεγχος απειλών/ιδιωτικότητας και αποδεδειγμένη ανάγκη |
| Wearables, sensors, passive tracking, audio/video, geolocation / Φορετές συσκευές, αισθητήρες, παθητική παρακολούθηση, ήχος/βίντεο, γεωεντοπισμός | Disproportionate sensitivity and operational complexity / Δυσανάλογη ευαισθησία και λειτουργική πολυπλοκότητα | Separate protocol, DPIA-equivalent review, security design, and approval / Ξεχωριστό πρωτόκολλο, αντίστοιχος έλεγχος DPIA, σχεδιασμός ασφάλειας και έγκριση |
| Minors or dependent populations / Ανήλικοι ή εξαρτώμενοι πληθυσμοί | Additional assent, guardian, capacity, and safeguarding requirements / Πρόσθετες απαιτήσεις συναίνεσης ανηλίκου, κηδεμόνα, ικανότητας και προστασίας | Dedicated governance and legal design / Εξειδικευμένος σχεδιασμός διακυβέρνησης και νομικός έλεγχος |
| Clinical trials, clinical decision support, diagnosis, treatment, or emergency response / Κλινικές δοκιμές, κλινική υποστήριξη απόφασης, διάγνωση, θεραπεία ή επείγουσα ανταπόκριση | Outside product purpose and assurance model / Εκτός σκοπού προϊόντος και μοντέλου διασφάλισης | Not on current roadmap / Δεν βρίσκεται στον τρέχοντα οδικό χάρτη |
| Open marketplace or self-service public study launch / Ανοικτή αγορά ή αυτοεξυπηρετούμενη δημόσια εκκίνηση μελέτης | Governance and quality risk / Κίνδυνος διακυβέρνησης και ποιότητας | Mature accreditation, review capacity, and abuse controls / Ώριμη πιστοποίηση, ικανότητα ελέγχου και έλεγχοι κατάχρησης |
| Platform-created instruments, translations, norms, scoring, cutoffs, or protocol logic / Εργαλεία, μεταφράσεις, νόρμες, βαθμολόγηση, όρια ή λογική πρωτοκόλλου που δημιουργούνται από την πλατφόρμα | Scientific, permission, and participant-harm risk / Επιστημονικός κίνδυνος, κίνδυνος άδειας και βλάβης συμμετέχοντα | Never without investigator supply, authorization evidence, and formal approval / Ποτέ χωρίς παροχή ερευνητή, τεκμήρια εξουσιοδότησης και επίσημη έγκριση |
| Automated AI chat, personalization, eligibility, scoring, interpretation, moderation, or approval / Αυτοματοποιημένη συνομιλία ΤΝ, εξατομίκευση, επιλεξιμότητα, βαθμολόγηση, ερμηνεία, εποπτεία ή έγκριση | Opacity, error, privacy, and undue-influence risk / Κίνδυνος αδιαφάνειας, σφάλματος, ιδιωτικότητας και αθέμιτης επιρροής | Separate use-case decision and controls in Section 8 / Ξεχωριστή απόφαση περίπτωσης χρήσης και έλεγχοι Ενότητας 8 |
| Real-time collaboration, custom analysis notebooks, public datasets, federated research, and external developer API / Συνεργασία σε πραγματικό χρόνο, προσαρμοσμένα σημειωματάρια ανάλυσης, δημόσια σύνολα, ομοσπονδιακή έρευνα και εξωτερικό API | Not required to validate core lifecycle / Δεν απαιτούνται για επικύρωση του βασικού κύκλου ζωής | Post-pilot demand, data-governance, and threat review / Μετά τον πιλότο, ζήτηση, διακυβέρνηση δεδομένων και έλεγχος απειλών |
| Payments beyond a manually governed pilot process / Πληρωμές πέρα από χειροκίνητα ελεγχόμενη πιλοτική διαδικασία | Identity, tax, coercion, fraud, and reconciliation complexity / Πολυπλοκότητα ταυτότητας, φορολογίας, πίεσης, απάτης και συμφωνίας | Separate compensation service design and approval / Ξεχωριστός σχεδιασμός και έγκριση υπηρεσίας αποζημίωσης |

## 14. Product acceptance criteria / Κριτήρια αποδοχής προϊόντος

The MVP is not ready for a live pilot until every criterion below has evidence and an accountable approver. / Το MVP δεν είναι έτοιμο για ζωντανό πιλότο μέχρι κάθε κριτήριο να έχει τεκμήρια και υπεύθυνο εγκριτή.

| AC ID | Concrete criterion / Συγκεκριμένο κριτήριο |
|---|---|
| AC-P01 | From a clean browser, a reviewer can browse all core EN/EL education content and the synthetic demo without account creation; inspection confirms no participant record, research cookie, research event, or cross-area identifier was created. / Από καθαρό πρόγραμμα περιήγησης, ο ελεγκτής περιηγείται σε όλο το βασικό EN/EL εκπαιδευτικό περιεχόμενο και τη συνθετική επίδειξη χωρίς λογαριασμό· ο έλεγχος επιβεβαιώνει ότι δεν δημιουργήθηκε εγγραφή συμμετέχοντα, ερευνητικό cookie, ερευνητικό συμβάν ή κοινό αναγνωριστικό. |
| AC-P02 | Every indexable page passes bilingual metadata, canonical/hreflang, source/reviewer/version, sitemap, and structured-data validation; every protected or sensitive route is absent from the sitemap, returns correct access control, and emits `noindex` and private/no-store caching as applicable. / Κάθε ευρετηριάσιμη σελίδα περνά έλεγχο δίγλωσσων μεταδεδομένων, canonical/hreflang, πηγής/ελεγκτή/έκδοσης, sitemap και δομημένων δεδομένων· κάθε προστατευμένη ή ευαίσθητη διαδρομή απουσιάζει από το sitemap, εφαρμόζει σωστό έλεγχο πρόσβασης και εκπέμπει `noindex` και ιδιωτική/no-store προσωρινή αποθήκευση όπου απαιτείται. |
| AC-P03 | A non-approved study and a study missing any hard-gate artifact cannot become discoverable or collect data through UI, API, scheduled job, or administrator override; each denial is audited. / Μη εγκεκριμένη μελέτη και μελέτη με ελλιπές τεκμήριο υποχρεωτικής πύλης δεν μπορεί να γίνει ανακαλύψιμη ούτε να συλλέξει δεδομένα μέσω UI, API, προγραμματισμένης εργασίας ή παράκαμψης διαχειριστή· κάθε άρνηση καταγράφεται. |
| AC-P04 | For both EN and EL, the pilot journey reproduces the approved study summary, eligibility, consent, task, withdrawal, and debrief versions byte-for-byte or by approved canonical rendering; no unpublished draft can be served. / Για EN και EL, η πιλοτική ροή αναπαράγει τις εγκεκριμένες εκδόσεις περίληψης, επιλεξιμότητας, συγκατάθεσης, εργασίας, αποχώρησης και ενημέρωσης κατά byte ή μέσω εγκεκριμένης κανονικής απόδοσης· κανένα αδημοσίευτο προσχέδιο δεν προβάλλεται. |
| AC-P05 | Consent negative tests prove that silence, timeout, back navigation, general terms acceptance, an optional-choice refusal, or an API replay does not create valid study consent; affirmative records pass the complete schema in FR-05. / Αρνητικές δοκιμές αποδεικνύουν ότι σιωπή, λήξη χρόνου, πίσω πλοήγηση, αποδοχή γενικών όρων, άρνηση προαιρετικής επιλογής ή επανάληψη API δεν δημιουργούν έγκυρη συγκατάθεση· οι θετικές εγγραφές πληρούν το FR-05. |
| AC-P06 | When a material amendment is activated, new participants see only the new version; affected existing participants follow the approved pause/re-consent transition; old consent and response provenance remains immutable and queryable. / Με ενεργοποίηση ουσιώδους τροποποίησης, νέοι συμμετέχοντες βλέπουν μόνο τη νέα έκδοση· οι υπάρχοντες ακολουθούν την εγκεκριμένη μετάβαση παύσης/επανασυγκατάθεσης· η προέλευση παλιάς συγκατάθεσης και απαντήσεων παραμένει αμετάβλητη και αναζητήσιμη. |
| AC-P07 | Withdrawal tests cover stop-future-contact, stop-new-data, delete/pseudonymize eligible data, required retention, irreversible anonymization, failed job, retry, and legal-hold scenarios; the participant receives the approved case-specific confirmation and no task data is accepted after the effective point. / Οι δοκιμές αποχώρησης καλύπτουν διακοπή επαφής, διακοπή νέων δεδομένων, διαγραφή/ψευδωνυμοποίηση επιλέξιμων δεδομένων, υποχρεωτική διατήρηση, μη αναστρέψιμη ανωνυμοποίηση, αποτυχία, επανάληψη και νομική δέσμευση· ο συμμετέχων λαμβάνει την εγκεκριμένη επιβεβαίωση και κανένα δεδομένο εργασίας δεν γίνεται δεκτό μετά το σημείο ισχύος. |
| AC-P08 | All defined participant endings—including completion, withdrawal, ineligibility, investigator stop, and timed release—lead to the correct approved debrief or approved explanation; failed delivery appears in an actionable admin queue. / Όλες οι ορισμένες λήξεις—ολοκλήρωση, αποχώρηση, μη επιλεξιμότητα, διακοπή ερευνητή και χρονική διάθεση—οδηγούν στη σωστή εγκεκριμένη ενημέρωση ή εξήγηση· αποτυχημένη παράδοση εμφανίζεται σε διαχειριστική ουρά ενεργειών. |
| AC-P09 | A role/tenant/study authorization matrix is tested with allowed and denied cases for every researcher/admin endpoint; cross-study and cross-organization object references return no data, and all privileged mutations have complete audit events. / Πίνακας εξουσιοδότησης ρόλου/οργανισμού/μελέτης δοκιμάζεται με επιτρεπτές και απορριπτέες περιπτώσεις για κάθε endpoint· διασταυρούμενες αναφορές δεν επιστρέφουν δεδομένα και όλες οι προνομιούχες μεταβολές έχουν πλήρη συμβάντα ελέγχου. |
| AC-P10 | Independent accessibility review and usability sessions in EN and EL find no unresolved critical/serious barrier in the core journeys; remediation evidence and accepted minor exceptions are documented. / Ανεξάρτητος έλεγχος προσβασιμότητας και συνεδρίες χρηστικότητας σε EN και EL δεν βρίσκουν ανεπίλυτο κρίσιμο/σοβαρό εμπόδιο στις βασικές ροές· τεκμηριώνονται διορθώσεις και αποδεκτές μικρές εξαιρέσεις. |
| AC-P11 | Security evidence includes threat model, dependency/secret scanning, authorization tests, penetration test of the pilot scope, backup restore exercise, incident tabletop, log-scrubbing test, and closure of all critical/high findings or explicit risk acceptance by named governance owners. / Τα τεκμήρια ασφάλειας περιλαμβάνουν μοντέλο απειλών, σάρωση εξαρτήσεων/μυστικών, δοκιμές εξουσιοδότησης, δοκιμή διείσδυσης πιλότου, άσκηση επαναφοράς, επιτραπέζια άσκηση περιστατικού, δοκιμή καθαρισμού αρχείων και κλείσιμο όλων των κρίσιμων/υψηλών ευρημάτων ή ρητή αποδοχή από ονομασμένους υπεύθυνους. |
| AC-P12 | With all AI flags disabled at every level, all AC-P01–AC-P11 core journeys remain available; inspection confirms no request is made to an AI service. / Με όλες τις σημαίες ΤΝ απενεργοποιημένες σε κάθε επίπεδο, όλες οι βασικές ροές AC-P01–AC-P11 παραμένουν διαθέσιμες· ο έλεγχος επιβεβαιώνει ότι δεν γίνεται αίτημα σε υπηρεσία ΤΝ. |
| AC-P13 | No production study content, instrument, translation, scoring rule, cutoff, branch, or protocol is synthetic or platform-invented; every such artifact resolves to investigator provenance, permission where applicable, governance approval, and an immutable version. / Κανένα παραγωγικό περιεχόμενο, εργαλείο, μετάφραση, κανόνας βαθμολόγησης, όριο, διακλάδωση ή πρωτόκολλο δεν είναι συνθετικό ή επινοημένο από την πλατφόρμα· κάθε τεκμήριο συνδέεται με προέλευση ερευνητή, άδεια όπου ισχύει, έγκριση διακυβέρνησης και αμετάβλητη έκδοση. |

## 15. Dependencies and open validation / Εξαρτήσεις και ανοικτή επικύρωση

Before implementation commitments, Phase 0 must validate: accountable sponsoring organization; governance bodies and escalation paths; target jurisdictions; controller/processor roles; hosting constraints; participant population; translation ownership; accessibility testing capacity; incident response ownership; research data classification; and the existence of an authorized pilot protocol and materials. These are tracked in `TASKS.md`; no default is silently assumed. / Πριν από δεσμεύσεις υλοποίησης, η Φάση 0 πρέπει να επικυρώσει: υπεύθυνο οργανισμό χορηγό, όργανα διακυβέρνησης και κλιμάκωση, δικαιοδοσίες, ρόλους υπευθύνου/εκτελούντος, περιορισμούς φιλοξενίας, πληθυσμό συμμετεχόντων, κυριότητα μετάφρασης, ικανότητα δοκιμών προσβασιμότητας, κυριότητα ανταπόκρισης σε περιστατικά, ταξινόμηση ερευνητικών δεδομένων και ύπαρξη εξουσιοδοτημένου πιλοτικού πρωτοκόλλου και υλικών. Παρακολουθούνται στο `TASKS.md`· καμία προεπιλογή δεν θεωρείται σιωπηρά.
