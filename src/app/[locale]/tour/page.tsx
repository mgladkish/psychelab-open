import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { localizedMetadata } from "@/i18n/metadata";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return localizedMetadata({
    locale,
    path: "/tour",
    title:
      locale === "el"
        ? "Σύντομη παρουσίαση | PsycheLab"
        : "Faculty walkthrough | PsycheLab",
    description:
      locale === "el"
        ? "Μια σύντομη, εστιασμένη παρουσίαση των εκπαιδευτικών εργαλείων."
        : "A short, focused demonstration of PsycheLab’s teaching tools.",
  });
}
export default async function TourPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const el = locale === "el";
  const stops = [
    {
      path: "/tools/research-design-adversary",
      title: el
        ? "Εξετάστε έναν αδύναμο σχεδιασμό"
        : "Inspect a weak study design",
      body: el
        ? "Φορτώστε το αδύναμο παράδειγμα και αξιολογήστε το. Εξετάστε τις τρεις κύριες ανησυχίες και ακολουθήστε έναν σύνδεσμο προς το σχετικό πεδίο. Μετά συγκρίνετε το ισχυρότερο παράδειγμα: μηδενικά ευρήματα σημαίνουν μόνο ότι δεν ενεργοποιήθηκαν οι συγκεκριμένοι κανόνες."
        : "Load and evaluate the weak example. Inspect the three priority concerns and follow a link back to the relevant input. Then compare the stronger example: zero findings means only that these rules did not trigger.",
    },
    {
      path: "/tools/specification-curve-builder",
      title: el
        ? "Δείτε την ευαισθησία μιας ανάλυσης"
        : "Explore sensitivity in an actual analysis",
      body: el
        ? "Χρησιμοποιήστε το εργαστήριο συνθετικών δεδομένων. Συγκρίνετε κλασικά και HC3 τυπικά σφάλματα: η εκτίμηση OLS μένει ίδια. Πρόκειται για περιγραφική ανάλυση ευαισθησίας, όχι για πλήρη κοινή συμπερασματολογία όλων των προδιαγραφών."
        : "Use the synthetic-data lab. Compare classical and HC3 standard errors: the OLS estimate stays the same. This is descriptive sensitivity analysis, not full joint inference across specifications.",
    },
    {
      path: "/learn/open-measures-lab",
      title: el
        ? "Προαιρετικά: εξετάστε την προέλευση του IPIP"
        : "Optional: inspect the IPIP provenance dossier",
      body: el
        ? "Ελέγξτε τις πηγές, τα δικαιώματα, τις αλλαγές στις οδηγίες και τα όρια ερμηνείας. Για επίδειξη, χρησιμοποιήστε μόνο συνθετικές απαντήσεις. Η αγγλική έκδοση δίνει ακατέργαστα αθροίσματα· η ελληνική χορήγηση παραμένει μη διαθέσιμη."
        : "Inspect the sources, permissions, changed instructions, and interpretation limits. Use synthetic answers for a demonstration. The English example gives raw sums; Greek administration remains unavailable.",
    },
  ];
  return (
    <div className="ui-site-page">
      <header className="ui-editorial-hero">
        <p className="eyebrow">
          {el
            ? "Για διδάσκοντες και επιβλέποντες"
            : "For faculty and thesis supervisors"}
        </p>
        <h1>
          {el
            ? "Τρία εργαλεία. Ένα συγκεκριμένο ερώτημα."
            : "Three tools. One focused question."}
        </h1>
        <p>
          {el
            ? "Μπορεί η διαφανής ανατροφοδότηση να βελτιώσει τον μεθοδολογικό συλλογισμό; Μια σύντομη επίδειξη, περίπου 5–8 λεπτών."
            : "Can transparent feedback improve methodological reasoning? A focused demonstration, about 5–8 minutes."}
        </p>
      </header>
      <ol className="tour-list">
        {stops.map((stop, index) => (
          <li key={stop.path}>
            <p className="tech-label">
              {el ? "Στάση" : "Stop"} {index + 1}
            </p>
            <h2>{stop.title}</h2>
            <p>{stop.body}</p>
            <Link
              className="instrument-button instrument-button--secondary"
              href={stop.path}
            >
              {el ? "Ανοίξτε το εργαλείο" : "Open the tool"}
            </Link>
          </li>
        ))}
      </ol>
      <section className="psyche-scope">
        <h2>{el ? "Τι χρειάζεται αξιολόγηση" : "What needs evaluation"}</h2>
        <p>
          {el
            ? "Οι κανόνες χρειάζονται ανεξάρτητη ακαδημαϊκή αξιολόγηση. Η προτεινόμενη μελέτη συγκρίνει το διαδραστικό εργαλείο με ισοδύναμη στατική καθοδήγηση, με νέες περιπτώσεις χωρίς βοήθεια, προκαθορισμένη κλίμακα βαθμολόγησης και, όπου είναι εφικτό, τυφλή αξιολόγηση."
            : "The rules need independent academic review. The proposed study compares interactive feedback with equivalent static guidance, using new unassisted cases, a predefined scoring rubric, and blinded scoring where feasible."}
        </p>
        <Link href="/evidence">
          {el
            ? "Εξετάστε πηγές και εκκρεμότητες"
            : "Inspect sources and open questions"}
        </Link>
      </section>
      <details className="psyche-scope">
        <summary>
          {el ? "Παράρτημα: μελλοντικές ιδέες" : "Appendix: future directions"}
        </summary>
        <p>
          {el
            ? "Η ετοιμότητα προγράμματος και οι ευρύτερες ερευνητικές ροές είναι εκπαιδευτικές επιδείξεις ή μελλοντικές προτάσεις, όχι ενεργές μελέτες."
            : "Programme readiness and broader research workflows are demonstrations or future proposals, not live studies."}
        </p>
        <Link href="/learn/programme-readiness-demonstrator">
          {el
            ? "Επίδειξη ετοιμότητας προγράμματος"
            : "Programme readiness demonstration"}
        </Link>
      </details>
    </div>
  );
}
