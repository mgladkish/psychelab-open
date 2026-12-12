import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { getPublicDirectoryContent } from "@/content/public-directories";
import { localizedMetadata } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import styles from "./research.module.css";

type ResearchDirectoryPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: ResearchDirectoryPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return localizedMetadata({
    locale,
    path: "/research",
    title:
      locale === "el"
        ? "Κατευθύνσεις πτυχιακής Honors | PsycheLab Open"
        : "Honors thesis directions | PsycheLab Open",
    description:
      locale === "el"
        ? "Τρεις προτεινόμενες μελέτες στη μεθοδολογία, την κατανόηση της μέτρησης και την αλληλεπίδραση ανθρώπου–υπολογιστή, με σαφή κριτήρια αξιολόγησης."
        : "Three proposed studies in research methods, measurement literacy, and human–computer interaction, with clear evaluation plans.",
  });
}

export default async function ResearchDirectoryPage({
  params,
}: ResearchDirectoryPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const el = locale === "el";
  const boundary = getPublicDirectoryContent(locale, "research");
  const directions = [
    {
      id: "methods-transfer",
      discipline: el ? "Μεθοδολογία × Μάθηση" : "Research methods × Learning",
      status: el ? "Ισχυρότερο σημείο εκκίνησης" : "Strongest starting point",
      title: el
        ? "Μεταφέρεται η ανατροφοδότηση σε μια νέα περίπτωση;"
        : "Does feedback transfer to a new case?",
      purpose: el
        ? "Μια χρήσιμη εκπαιδευτική παρέμβαση βοηθά τον φοιτητή να συλλογίζεται και όταν το εργαλείο απουσιάζει. Αυτή η κατεύθυνση αξιοποιεί το υπάρχον εργαλείο ερευνητικού σχεδιασμού."
        : "A useful teaching intervention helps students reason when the tool is no longer there. This direction builds on the existing research-design tool.",
      outcome: el
        ? "Ποιότητα εντοπισμού ενός σχεδιαστικού προβλήματος, εξήγησης και αναδιατύπωσης του ισχυρισμού σε νέες περιπτώσεις χωρίς βοήθεια, με προκαθορισμένη κλίμακα βαθμολόγησης."
        : "Quality of problem identification, explanation, and claim revision on new unassisted cases, scored with a predefined rubric.",
      comparator: el
        ? "Διαδραστική ανατροφοδότηση έναντι στατικής καθοδήγησης με ισοδύναμο περιεχόμενο και παρόμοιο χρόνο εξάσκησης."
        : "Interactive feedback versus static guidance with equivalent content and comparable practice time.",
      readiness: el
        ? "Το Research Design Adversary λειτουργεί ως εκπαιδευτικό πρωτότυπο. Εκκρεμούν ανεξάρτητος έλεγχος των κανόνων και αξιολόγηση της μάθησης."
        : "Research Design Adversary is a working teaching prototype. Independent rule review and learning evaluation remain pending.",
      next: el
        ? "Περιορίστε τη μελέτη σε ένα σύνολο μεθοδολογικών σφαλμάτων· σχεδιάστε ισοδύναμες περιπτώσεις και ελέγξτε τη συμφωνία των αξιολογητών."
        : "Narrow the study to one family of methods errors; develop matched cases and check agreement between scorers.",
      href: "/tools/research-design-adversary",
      link: el ? "Εξετάστε το εργαλείο" : "Inspect the tool",
    },
    {
      id: "measurement-literacy",
      discipline: el ? "Ψυχομετρία × Εκπαίδευση" : "Psychometrics × Education",
      status: el ? "Νέα εκπαιδευτική συνεισφορά" : "New teaching contribution",
      title: el
        ? "Μπορούμε να εντοπίσουμε έναν αδύναμο ισχυρισμό μέτρησης;"
        : "Can students spot a weak measurement claim?",
      purpose: el
        ? "Συνδέστε την αξιοπιστία, την εγκυρότητα και τα στοιχεία για τον συγκεκριμένο πληθυσμό με αποφάσεις ερμηνείας. Η συνεισφορά είναι η κατανόηση της μέτρησης, με συνθετικές περιλήψεις μελετών."
        : "Connect reliability, validity, and population-specific evidence to decisions about interpretation. The contribution is measurement literacy, using synthetic study summaries.",
      outcome: el
        ? "Ακρίβεια και αιτιολόγηση της κρίσης για το αν τα διαθέσιμα στοιχεία στηρίζουν έναν ισχυρισμό μέτρησης σε άγνωστη περίπτωση."
        : "Accuracy and justification of whether the available evidence supports a measurement claim in an unfamiliar case.",
      comparator: el
        ? "Διαδραστικά αντιπαραδείγματα και αναθεώρηση απάντησης έναντι στατικής καθοδήγησης με το ίδιο περιεχόμενο."
        : "Interactive counterexamples and answer revision versus static guidance covering the same content.",
      readiness: el
        ? "Το εργαστήριο ισχυρισμών μέτρησης περιλαμβάνει συνθετικές περιπτώσεις, ανεξάρτητη εφαρμογή και κριτήρια αυτοελέγχου. Εκκρεμεί αξιολόγηση της μάθησης."
        : "Measurement Claims Clinic includes synthetic cases, independent transfer, and a self-review rubric. Learning evaluation remains to be developed.",
      next: el
        ? "Ελέγξτε ακαδημαϊκά τις περιπτώσεις και τα κριτήρια βαθμολόγησης· διαχωρίστε την εφαρμογή μιας έννοιας από την απλή ανάκληση του ορισμού της."
        : "Obtain academic review of the cases and scoring rubric; distinguish applying a concept from recalling its definition.",
      href: "/learn/measurement-claims-clinic",
      link: el ? "Ανοίξτε το εργαστήριο" : "Open the clinic",
    },
    {
      id: "calibrated-reliance",
      discipline: el
        ? "Αλληλεπίδραση ανθρώπου–υπολογιστή × Κρίση"
        : "Human–computer interaction × Judgement",
      status: el ? "Επέκταση αλληλεπίδρασης" : "Interface research extension",
      title: el
        ? "Πότε αξίζει να ακολουθήσουμε μια σύσταση;"
        : "When should a student follow a recommendation?",
      purpose: el
        ? "Εξετάστε αν οι ορατές αιτιολογήσεις βοηθούν τους χρήστες να διακρίνουν χρήσιμες από εσφαλμένες μεθοδολογικές συμβουλές. Οι σταθερές, προκαθορισμένες συμβουλές επιτρέπουν μια ελεγχόμενη σύγκριση."
        : "Test whether inspectable rationales help people distinguish useful from flawed methods advice. Fixed, scripted advice makes the comparison controllable.",
      outcome: el
        ? "Κατάλληλη αποδοχή χρήσιμων και απόρριψη εσφαλμένων συμβουλών, με χωριστή καταγραφή των δύο τύπων κρίσης."
        : "Appropriate acceptance of helpful advice and rejection of flawed advice, with both kinds of judgement reported separately.",
      comparator: el
        ? "Η ίδια σύσταση με ορατή αιτιολόγηση έναντι σύντομης σύστασης, σε περιπτώσεις με σωστές και εσφαλμένες συμβουλές."
        : "The same recommendation with an inspectable rationale versus a concise recommendation, across correct and incorrect advice cases.",
      readiness: el
        ? "Το υπάρχον εργαλείο παρέχει ορατές αιτιολογήσεις. Η πειραματική παραλλαγή, οι ελεγχόμενες συμβουλές και η ενημέρωση μετά τη μελέτη χρειάζονται ανάπτυξη και έλεγχο."
        : "The existing tool exposes rule rationales. Experimental variants, controlled advice, and debriefing materials still need development and review.",
      next: el
        ? "Προσδιορίστε ένα μόνο χαρακτηριστικό διεπαφής και το επιθυμητό μοτίβο χρήσης των συμβουλών. Η βασική μελέτη μπορεί να γίνει χωρίς παραγωγική AI."
        : "Specify one interface feature and the intended reliance pattern. The core study can run without generative AI.",
      href: "/tools/research-design-adversary",
      link: el
        ? "Εξετάστε τις αιτιολογήσεις"
        : "Inspect the current rationales",
    },
  ];

  return (
    <div className={`ui-site-page ${styles["page"]}`}>
      <header className={styles["hero"]}>
        <div>
          <p className="eyebrow">
            {el
              ? "Πτυχιακή Honors · Προτεινόμενες κατευθύνσεις"
              : "Honors thesis · Proposed directions"}
          </p>
          <h1>
            {el ? "Εστιασμένο ερώτημα." : "A focused question."}{" "}
            <em>{el ? "Χρήσιμη συνεισφορά." : "A useful contribution."}</em>
          </h1>
          <p className={styles["introduction"]}>
            {el
              ? "Τρεις πιθανές μελέτες που συνδέουν την ψυχολογία, τον σχεδιασμό αλληλεπίδρασης και τη μάθηση. Κοινός στόχος: ένα σαφές ερώτημα, μια δίκαιη σύγκριση και ένα αποτέλεσμα που αξίζει να μετρηθεί."
              : "Three potential studies connecting psychology, interaction design, and learning. Each starts with a clear question, a fair comparison, and an outcome worth measuring."}
          </p>
          <div className="ui-action-group">
            <Link
              className="instrument-button instrument-button--primary"
              href="/tour"
            >
              {el
                ? "Δείτε τη σύντομη παρουσίαση"
                : "Take the short walkthrough"}
            </Link>
            <Link className={styles["textLink"]} href="/evidence">
              {el ? "Εξετάστε την τεκμηρίωση" : "Inspect the evidence"}
              <span aria-hidden="true"> →</span>
            </Link>
          </div>
        </div>
        <aside
          className={styles["startingPoint"]}
          aria-labelledby="starting-point-title"
        >
          <p className="tech-label">{el ? "Αφετηρία" : "Starting point"}</p>
          <h2 id="starting-point-title">
            {el
              ? "Επιλέξτε το ερώτημα. Μετά, το εργαλείο."
              : "Choose the question. Then the tool."}
          </h2>
          <p>
            {el
              ? "Η μεταφορά μεθοδολογικού συλλογισμού είναι η πιο άμεση επιλογή. Η κατανόηση της μέτρησης προσφέρει νέο εκπαιδευτικό υλικό· η κατάλληλη χρήση συμβουλών ανοίγει μια ερευνητική διαδρομή στην αλληλεπίδραση ανθρώπου–υπολογιστή."
              : "Methods transfer is the most immediate option. Measurement literacy adds new teaching material; calibrated reliance opens an HCI research direction."}
          </p>
          <p className={styles["smallNote"]}>
            {el
              ? "Κριτήρια επιλογής: χρησιμότητα, διακριτή συνεισφορά και εφικτό εύρος για πτυχιακή."
              : "Selection criteria: usefulness, a distinct contribution, and a scope that fits an undergraduate thesis."}
          </p>
        </aside>
      </header>

      <section aria-labelledby="directions-title">
        <div className={styles["sectionHeading"]}>
          <p className="tech-label">
            {el ? "Ερευνητικές επιλογές" : "Research options"}
          </p>
          <h2 id="directions-title">
            {el
              ? "Τρία ερωτήματα προς αξιολόγηση"
              : "Three questions to evaluate"}
          </h2>
          <p>
            {el
              ? "Προτάσεις για συζήτηση με επιβλέποντα. Η ύπαρξη ενός λειτουργικού πρωτοτύπου δεν τεκμηριώνει εκπαιδευτική αποτελεσματικότητα."
              : "Proposals for discussion with a supervisor. A working prototype does not establish educational effectiveness."}
          </p>
        </div>
        <div className={styles["directions"]}>
          {directions.map((direction) => (
            <article
              key={direction.id}
              id={direction.id}
              className={styles["direction"]}
              aria-labelledby={`${direction.id}-title`}
            >
              <div className={styles["directionHeading"]}>
                <p className="tech-label">{direction.discipline}</p>
                <h3 id={`${direction.id}-title`}>{direction.title}</h3>
                <p>{direction.purpose}</p>
                <p className={styles["readinessLabel"]}>{direction.status}</p>
              </div>
              <dl className={styles["studyPlan"]}>
                <div>
                  <dt>{el ? "Κύριο αποτέλεσμα" : "Primary outcome"}</dt>
                  <dd>{direction.outcome}</dd>
                </div>
                <div>
                  <dt>{el ? "Σύγκριση" : "Comparator"}</dt>
                  <dd>{direction.comparator}</dd>
                </div>
                <div>
                  <dt>{el ? "Ετοιμότητα εργαλείου" : "Module readiness"}</dt>
                  <dd>
                    {direction.readiness}
                    <Link className={styles["textLink"]} href={direction.href}>
                      {direction.link}
                      <span aria-hidden="true"> →</span>
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt>{el ? "Επόμενο βήμα" : "Next step"}</dt>
                  <dd>{direction.next}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section
        className={styles["supervision"]}
        aria-labelledby="supervision-title"
      >
        <div className={styles["sectionHeading"]}>
          <p className="tech-label">
            {el ? "Από την ιδέα στη μελέτη" : "From idea to study"}
          </p>
          <h2 id="supervision-title">
            {el
              ? "Η επίβλεψη ακολουθεί το ερώτημα."
              : "Supervision follows the question."}
          </h2>
          <p>
            {el
              ? "Επιλέξτε επιβλέποντα με βάση τις απαιτήσεις της μελέτης: πειραματικό σχεδιασμό και μάθηση, ψυχομετρία ή αξιολόγηση αλληλεπίδρασης. Ένας δεύτερος σύμβουλος μπορεί να συμπληρώνει την τεχνογνωσία όπου το επιτρέπει το πρόγραμμα."
              : "Seek supervision around what the study needs: experimental design and learning, psychometrics, or interaction evaluation. A second adviser may complement that expertise where the programme allows."}
          </p>
        </div>
        <ol className={styles["steps"]}>
          <li>
            <span className="tech-label">{el ? "Βήμα 1" : "Step 1"}</span>
            <h3>{el ? "Ορίστε τη συνεισφορά" : "Define the contribution"}</h3>
            <p>
              {el
                ? "Ετοιμάστε μια σελίδα με ερώτημα, βασική βιβλιογραφία, κύριο αποτέλεσμα, σύγκριση και εφικτό πλάνο δείγματος. Η ικανοποίηση χρήστη μπορεί να είναι δευτερεύον αποτέλεσμα."
                : "Prepare one page with the question, key literature, primary outcome, comparator, and a feasible sampling plan. User satisfaction can be a secondary outcome."}
            </p>
          </li>
          <li>
            <span className="tech-label">{el ? "Βήμα 2" : "Step 2"}</span>
            <h3>{el ? "Ελέγξτε τη μέτρηση" : "Review the measurement"}</h3>
            <p>
              {el
                ? "Συμφωνήστε περιπτώσεις, κριτήρια βαθμολόγησης και σχέδιο ανάλυσης. Προβλέψτε τυφλή βαθμολόγηση όπου είναι εφικτή και δηλώστε τις αναλύσεις εκ των προτέρων."
                : "Agree cases, scoring criteria, and an analysis plan. Plan blinded scoring where feasible and specify analyses in advance."}
            </p>
          </li>
          <li>
            <span className="tech-label">{el ? "Βήμα 3" : "Step 3"}</span>
            <h3>{el ? "Οργανώστε την πιλοτική μελέτη" : "Plan the pilot"}</h3>
            <p>
              {el
                ? "Ελέγξτε φόρτο, προσβασιμότητα και κατανόηση. Προχωρήστε σε συμμετέχοντες μόνο μετά τις απαιτούμενες εγκρίσεις, την ενημέρωση και τον καθορισμό διαχείρισης δεδομένων."
                : "Check burden, accessibility, and comprehension. Involve participants only after the required approvals, participant materials, and data arrangements are in place."}
            </p>
          </li>
        </ol>
      </section>

      <details className={styles["broaderDirections"]}>
        <summary>
          {el
            ? "Πέρα από αυτές τις τρεις κατευθύνσεις"
            : "Beyond these three directions"}
        </summary>
        <p>
          {el
            ? "Η πτυχιακή δεν χρειάζεται να περιοριστεί στα υπάρχοντα εργαλεία ή σε συγκεκριμένους διδάσκοντες. Η απόδοση νου σε συστήματα AI, η αξιοπιστία διαφορετικών πηγών συμβουλών και η ερμηνεία μέτρησης σε διαφορετικά πολιτισμικά πλαίσια είναι επιπλέον θέματα προς διερεύνηση. Καθένα χρειάζεται ξεχωριστή βιβλιογραφική θεμελίωση, κατάλληλο μέτρο και περιορισμένο πειραματικό σχεδιασμό."
            : "The thesis need not be limited to existing tools or particular faculty. Mind attribution to AI systems, the credibility of different advice sources, and interpretation of measurement across cultural contexts are further topics to explore. Each needs its own literature base, suitable outcome measure, and bounded study design."}
        </p>
      </details>

      <section
        className={styles["boundary"]}
        aria-labelledby="research-availability-title"
      >
        <div>
          <p className="tech-label">
            {el ? "Τρέχουσα κατάσταση" : "Current status"}
          </p>
          <h2 id="research-availability-title">{boundary.title}</h2>
          <p className={styles["smallNote"]}>{boundary.status}</p>
        </div>
        <div>
          <p>{boundary.sections[0]?.paragraphs[0]}</p>
          <p>
            {el
              ? "Η χρήση ενός εκπαιδευτικού εργαλείου δεν αποτελεί συμμετοχή σε έρευνα. Οι απαντήσεις εξάσκησης δεν επαναχρησιμοποιούνται σιωπηρά ως ερευνητικά δεδομένα."
              : "Using a teaching tool is not research participation. Practice answers are not silently reused as research data."}
          </p>
          <p>{boundary.callout.body}</p>
          <Link className={styles["textLink"]} href="/research-preview">
            {el
              ? "Άνοιγμα της συνθετικής προεπισκόπησης λογισμικού →"
              : "Open the synthetic software preview →"}
          </Link>
        </div>
      </section>
    </div>
  );
}
