import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HomeProductStage } from "@/components/home-product-stage";
import { WebsiteStructuredData } from "@/components/website-structured-data";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Meta.home" });
  return localizedMetadata({
    locale,
    title: t("title"),
    description: t("description"),
  });
}
export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const el = locale === "el";
  const tools = [
    {
      href: "/tools/research-design-adversary",
      tag: el ? "ΣΧΕΔΙΑΣΜΟΣ" : "STUDY DESIGN",
      title: el ? "Βρείτε το αδύναμο σημείο." : "Find the weak point.",
      body: el
        ? "Εξετάστε τους ισχυρισμούς, τις μετρήσεις και τις εναλλακτικές εξηγήσεις της πρότασής σας."
        : "Work through your proposal’s claims, measures, and alternative explanations.",
      action: el ? "Ελέγξτε τον σχεδιασμό σας" : "Review a study design",
    },
    {
      href: "/learn/evidence-ladder",
      tag: el ? "ΤΕΚΜΗΡΙΑ" : "EVIDENCE",
      title: el
        ? "Ταιριάξτε τον ισχυρισμό με τα τεκμήρια."
        : "Give your claim the right support.",
      body: el
        ? "Δείτε τι μπορεί να υποστηρίξει κάθε είδος τεκμηρίων και τι παραμένει άγνωστο."
        : "Explore what different kinds of evidence can support, and what remains unknown.",
      action: el ? "Εξερευνήστε τα τεκμήρια" : "Explore the evidence ladder",
    },
    {
      href: "/tools/specification-curve-builder",
      tag: el ? "ΑΝΑΛΥΣΗ" : "ANALYSIS",
      title: el
        ? "Δείτε τι αλλάζει το συμπέρασμα."
        : "See what changes the conclusion.",
      body: el
        ? "Αλλάξτε τις επιλογές ανάλυσης σε συνθετικά δεδομένα και συγκρίνετε πραγματικές εκτιμήσεις OLS."
        : "Change analysis choices in synthetic data and compare actual OLS estimates.",
      action: el
        ? "Ανοίξτε το εργαστήριο ανάλυσης"
        : "Open the sensitivity lab",
    },
  ];
  return (
    <>
      <WebsiteStructuredData locale={locale} />
      <div className="ui-site-page psyche-home">
        <section className="psyche-hero" aria-labelledby="home-title">
          <p className="eyebrow psyche-hero__eyebrow">
            {el
              ? "Ψυχολογία, μέσα από την πράξη"
              : "Psychology, through practice"}
          </p>
          <h1 id="home-title">
            {el ? (
              <>
                <em>
                  Κατανοήστε τις μεθόδους.
                  <span className="psyche-hero__spark" aria-hidden="true">
                    ✳
                  </span>
                </em>
                <br />
                Ελέγξτε τον σχεδιασμό σας.
              </>
            ) : (
              <>
                <em>
                  A little more curiosity.
                  <span className="psyche-hero__spark" aria-hidden="true">
                    ✳
                  </span>
                </em>
                <br />A stronger study.
              </>
            )}
          </h1>
          <p>
            {el
              ? "Εξασκηθείτε στον ερευνητικό σχεδιασμό, συνδέστε τους ισχυρισμούς με τα τεκμήρια και δείτε πώς οι επιλογές ανάλυσης αλλάζουν τα συμπεράσματα."
              : "Find the weak point in a study before you write it. Practise research design, match claims to evidence, and explore how analysis choices change conclusions."}
          </p>
          <div className="ui-action-group">
            <a
              href="#try-example"
              className="instrument-button instrument-button--primary"
            >
              {el
                ? "Δοκιμάστε μια άσκηση τριών λεπτών"
                : "Try a three-minute example"}
            </a>
            <Link
              href="/modules"
              className="instrument-button instrument-button--secondary"
            >
              {el ? "Εξερευνήστε τα εργαλεία" : "Explore the tools"}
            </Link>
          </div>
          <p className="psyche-hero__note">
            {el
              ? "Δωρεάν εξερεύνηση · Χωρίς λογαριασμό · Ελληνικά και English"
              : "Free to explore · No account needed · English & Ελληνικά"}
          </p>
        </section>
        <HomeProductStage locale={locale} />
        <div
          className="psyche-principles"
          aria-label={el ? "Η προσέγγισή μας" : "Our approach"}
        >
          <span>
            {el ? "Περιέργεια, με μέθοδο." : "Curiosity, with a method."}
          </span>
          <p>
            {el ? "Σαφείς επιλογές" : "Explicit choices"}
            <i aria-hidden="true">✳</i>
            {el ? "Ορατό σκεπτικό" : "Visible reasoning"}
            <i aria-hidden="true">✳</i>
            {el ? "Χώρος για αμφιβολία" : "Room for uncertainty"}
          </p>
        </div>
        <section className="psyche-tools" aria-labelledby="home-tools-title">
          <div className="psyche-section-heading">
            <p className="eyebrow">
              {el
                ? "Από την απορία στη διερεύνηση"
                : "From wondering to working it out"}
            </p>
            <h2 id="home-tools-title">
              {el
                ? "Χώρος για πιο προσεκτική σκέψη."
                : "Room to think more carefully."}
            </h2>
            <p>
              {el
                ? "Ξεκινήστε από το ερώτημα που έχετε μπροστά σας."
                : "Start with the question in front of you."}
            </p>
          </div>
          <div className="psyche-tool-grid">
            {tools.map((tool, index) => (
              <article key={tool.href}>
                <div
                  className={`method-graphic method-graphic--${index}`}
                  aria-hidden="true"
                >
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <p className="tech-label">{tool.tag}</p>
                <h3>{tool.title}</h3>
                <p>{tool.body}</p>
                <Link className="ui-text-link" href={tool.href}>
                  {tool.action} <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
          <Link className="ui-text-link" href="/modules">
            {el
              ? "Όλα τα εργαλεία και οι ασκήσεις"
              : "All tools and learning exercises"}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        </section>
        <section
          className="psyche-research-invitation"
          aria-labelledby="research-invitation-title"
        >
          <div className="research-orbit" aria-hidden="true">
            <span>?</span>
            <i />
            <i />
            <i />
          </div>
          <div>
            <p className="eyebrow">
              {el
                ? "ΕΝΑ ΕΡΩΤΗΜΑ ΑΞΙΖΕΙ ΝΑ ΜΕΛΕΤΗΘΕΙ"
                : "A QUESTION WORTH STUDYING"}
            </p>
            <h2 id="research-invitation-title">
              {el ? (
                <>
                  Μπορούμε να μάθουμε
                  <br />
                  <em>να σκεφτόμαστε καλύτερα;</em>
                </>
              ) : (
                <>
                  Can we learn
                  <br />
                  <em>to think better?</em>
                </>
              )}
            </h2>
            <p>
              {el
                ? "Το PsycheLab είναι και ένα ανοιχτό ερευνητικό ερώτημα. Εξερευνήστε ιδέες διεπιστημονικών πτυχιακών εργασιών για τη μάθηση, τη μέτρηση και τον τρόπο που χρησιμοποιούμε την ανατροφοδότηση."
                : "PsycheLab is also an open research question. Explore multidisciplinary thesis ideas about learning, measurement, and how we use feedback."}
            </p>
            <Link
              className="instrument-button instrument-button--primary"
              href="/research"
            >
              {el
                ? "Εξερευνήστε τις ερευνητικές ιδέες"
                : "Explore the research ideas"}{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
        <section className="psyche-origin" aria-labelledby="origin-title">
          <div>
            <p className="eyebrow">
              {el ? "Ένα φοιτητικό εγχείρημα" : "A student-built project"}
            </p>
            <h2 id="origin-title">
              {el
                ? "Οι μέθοδοι γίνονται σαφέστερες όταν τις χρησιμοποιούμε."
                : "Methods make more sense when you use them."}
            </h2>
          </div>
          <div>
            <p>
              {el
                ? "Ο Mark δημιούργησε το PsycheLab μέσα από τις σπουδές ψυχολογίας του: έναν χώρο όπου οι δύσκολες μεθοδολογικές έννοιες γίνονται συγκεκριμένες επιλογές, διαφανής ανατροφοδότηση και ευκαιρίες για εξάσκηση."
                : "Mark created PsycheLab during his psychology studies: a place to turn difficult methodological concepts into concrete choices, transparent feedback, and opportunities to practise."}
            </p>
            <p>
              {el
                ? "Ανεξάρτητη ακαδημαϊκή αξιολόγηση και τεκμήρια μαθησιακού οφέλους εκκρεμούν."
                : "Independent academic review and evidence of learning benefit are still pending."}
            </p>
            <div className="ui-inline-links">
              <Link href="/about">
                {el ? "Η ιστορία του έργου" : "The project story"}
              </Link>
              <Link href="/evidence">
                {el ? "Πηγές και τεκμηρίωση" : "Sources & evidence"}
              </Link>
              <Link href="/tour">
                {el ? "Σύντομη παρουσίαση" : "Faculty walkthrough"}
              </Link>
            </div>
          </div>
        </section>
        <aside className="psyche-scope" aria-labelledby="scope-title">
          <strong id="scope-title">
            {el ? "Τι προσφέρει το PsycheLab" : "What PsycheLab offers"}
          </strong>
          <p>
            {el
              ? "Ασκήσεις μεθοδολογίας, εργαλεία σχεδιασμού και σαφώς επισημασμένες επιδείξεις. Το αγγλικό IPIP υπολογίζει ακατέργαστα αθροίσματα μέσα στη σελίδα, χωρίς νόρμες, διάγνωση ή συμβουλές. Καμία ερευνητική μελέτη δεν στρατολογεί."
              : "Methods-learning exercises, research-planning tools, and clearly labelled demonstrations. The English IPIP example calculates raw scores within the page, without norm-based interpretation, diagnosis, or advice. No research study is recruiting."}
          </p>
          <Link href="/privacy">
            {el ? "Πώς λειτουργεί το απόρρητο" : "How privacy works"}
          </Link>
        </aside>
      </div>
    </>
  );
}
