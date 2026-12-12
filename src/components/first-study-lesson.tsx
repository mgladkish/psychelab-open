"use client";

import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

const copy = {
  en: {
    label: "A three-minute methods exercise",
    title: "What can this study really tell us?",
    study:
      "A one-time survey finds that students who use social media more also report more anxiety.",
    claim: "“Social media causes anxiety.”",
    prompt: "What is the main problem with this conclusion?",
    options: [
      "A survey can never tell us anything useful.",
      "An association alone cannot establish cause and effect.",
      "The conclusion is sound if the sample is large enough.",
    ],
    check: "Check my reasoning",
    choose: "Choose an answer to compare your reasoning.",
    correct: "You found the key limitation.",
    retry: "Look at what the design can establish.",
    explanation:
      "Both variables were measured at one time. We cannot establish which came first, and other factors could explain the association. A larger sample improves precision; it does not resolve those design limits.",
    rewrite: "Rewrite the claim without overstating the evidence",
    rewriteHint: "Keep the population and describe the observed association.",
    reveal: "Compare with a careful claim",
    model:
      "In this student sample, greater reported social-media use was associated with greater reported anxiety.",
    transfer: "Now try a different case",
    transferCase:
      "A one-time survey finds that students who sleep longer report better grades. A headline says: “More sleep improves grades.”",
    transferPrompt:
      "Explain what the design cannot establish and write a more careful headline. Try this without returning to the worked example.",
    transferLabel: "Your independent explanation and revised headline",
    finish: "Finish the exercise",
    complete:
      "Exercise complete. Your explanation has not been automatically graded.",
    rubric:
      "Self-check: did you distinguish association from causation, mention timing or another possible explanation, and keep your headline within the observed sample? Workload, for example, could affect both sleep and grades.",
    next: "Open the research-design tool",
    reset: "Start again",
    local:
      "Your answers stay in this page and disappear when you leave. This is practice, not a research study.",
    stages: ["Inspect", "Revise", "Try independently"],
  },
  el: {
    label: "Μια άσκηση μεθοδολογίας τριών λεπτών",
    title: "Τι μπορεί να μας πει αυτή η μελέτη;",
    study:
      "Μια συγχρονική έρευνα βρίσκει ότι οι φοιτητές που χρησιμοποιούν περισσότερο τα κοινωνικά δίκτυα αναφέρουν και περισσότερο άγχος.",
    claim: "«Τα κοινωνικά δίκτυα προκαλούν άγχος.»",
    prompt: "Ποιο είναι το βασικό πρόβλημα του συμπεράσματος;",
    options: [
      "Μια έρευνα με ερωτηματολόγιο δεν προσφέρει ποτέ χρήσιμες πληροφορίες.",
      "Μια συσχέτιση από μόνη της δεν τεκμηριώνει αιτιότητα.",
      "Το συμπέρασμα είναι σωστό αν το δείγμα είναι αρκετά μεγάλο.",
    ],
    check: "Έλεγχος του συλλογισμού μου",
    choose: "Επιλέξτε μια απάντηση για να συγκρίνετε τον συλλογισμό σας.",
    correct: "Εντοπίσατε τον βασικό περιορισμό.",
    retry: "Σκεφτείτε τι μπορεί να τεκμηριώσει ο σχεδιασμός.",
    explanation:
      "Οι δύο μεταβλητές μετρήθηκαν την ίδια χρονική στιγμή. Δεν γνωρίζουμε ποια προηγήθηκε και άλλοι παράγοντες μπορεί να εξηγούν τη συσχέτιση. Ένα μεγαλύτερο δείγμα βελτιώνει την ακρίβεια, αλλά δεν λύνει αυτούς τους περιορισμούς.",
    rewrite: "Διατυπώστε ξανά τον ισχυρισμό χωρίς υπερερμηνεία",
    rewriteHint:
      "Διατηρήστε τον πληθυσμό και περιγράψτε τη συσχέτιση που παρατηρήθηκε.",
    reveal: "Σύγκριση με μια προσεκτική διατύπωση",
    model:
      "Σε αυτό το δείγμα φοιτητών, η μεγαλύτερη αναφερόμενη χρήση κοινωνικών δικτύων συσχετίστηκε με περισσότερο αναφερόμενο άγχος.",
    transfer: "Δοκιμάστε τώρα μια διαφορετική περίπτωση",
    transferCase:
      "Μια συγχρονική έρευνα βρίσκει ότι οι φοιτητές που κοιμούνται περισσότερο αναφέρουν καλύτερους βαθμούς. Ένας τίτλος λέει: «Ο περισσότερος ύπνος βελτιώνει τους βαθμούς.»",
    transferPrompt:
      "Εξηγήστε τι δεν τεκμηριώνει ο σχεδιασμός και γράψτε έναν πιο προσεκτικό τίτλο, χωρίς να επιστρέψετε στο προηγούμενο παράδειγμα.",
    transferLabel: "Η ανεξάρτητη εξήγησή σας και ο νέος τίτλος",
    finish: "Ολοκλήρωση άσκησης",
    complete:
      "Η άσκηση ολοκληρώθηκε. Η εξήγησή σας δεν βαθμολογήθηκε αυτόματα.",
    rubric:
      "Αυτοέλεγχος: διακρίνατε τη συσχέτιση από την αιτιότητα, αναφέρατε τη χρονική σειρά ή μια άλλη εξήγηση και περιορίσατε τον τίτλο στο δείγμα; Ο φόρτος εργασίας, για παράδειγμα, μπορεί να επηρεάζει και τον ύπνο και τους βαθμούς.",
    next: "Άνοιγμα του εργαλείου ερευνητικού σχεδιασμού",
    reset: "Από την αρχή",
    local:
      "Οι απαντήσεις μένουν σε αυτή τη σελίδα και χάνονται όταν φύγετε. Πρόκειται για εξάσκηση, όχι ερευνητική συμμετοχή.",
    stages: ["Εξέταση", "Αναδιατύπωση", "Ανεξάρτητη δοκιμή"],
  },
};

export type LessonStage = 0 | 1 | 2;

export function FirstStudyLesson({
  locale,
  onStageChange,
}: {
  locale: AppLocale;
  /** Notifies the surrounding composition so evidence-bearing previews can be hidden during independent transfer. */
  onStageChange?: (stage: LessonStage) => void;
}) {
  const t = copy[locale];
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [rewrite, setRewrite] = useState("");
  const [showModel, setShowModel] = useState(false);
  const [stage, setStage] = useState<LessonStage>(0);
  const [transfer, setTransfer] = useState("");
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  function nextStage(next: LessonStage) {
    setStage(next);
    onStageChange?.(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <section
      className="lesson-workbench hex-corners"
      id="try-example"
      aria-labelledby="lesson-title"
    >
      <div className="lesson-workbench__bar">
        <span>{t.label}</span>
        <span>01 / PsycheLab</span>
      </div>
      <div className="lesson-workbench__layout">
        <ol className="lesson-workbench__steps" aria-label={t.label}>
          {t.stages.map((label, i) => (
            <li key={label} aria-current={stage === i ? "step" : undefined}>
              <span>{i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <div className="lesson-workbench__body" key={stage}>
          <h2 id="lesson-title" ref={heading} tabIndex={-1}>
            {stage === 2 ? t.transfer : t.title}
          </h2>
          {stage === 0 && (
            <>
              <p>{t.study}</p>
              <blockquote>{t.claim}</blockquote>
              <fieldset className="lesson-options">
                <legend>{t.prompt}</legend>
                {t.options.map((option, i) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="lesson-answer"
                      checked={answer === i}
                      onChange={() => {
                        setAnswer(i);
                        setChecked(false);
                      }}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
              <button
                className="instrument-button instrument-button--primary"
                disabled={answer === null}
                onClick={() => setChecked(true)}
              >
                {t.check}
              </button>
              {answer === null && <p className="lesson-help">{t.choose}</p>}
              {checked && (
                <div className="lesson-feedback" role="status">
                  <strong>{answer === 1 ? t.correct : t.retry}</strong>
                  <p>{t.explanation}</p>
                  <button
                    className="instrument-button instrument-button--secondary"
                    onClick={() => nextStage(1)}
                  >
                    {t.rewrite}
                  </button>
                </div>
              )}
            </>
          )}
          {stage === 1 && (
            <>
              <p>{t.study}</p>
              <label className="lesson-text-label" htmlFor="lesson-rewrite">
                {t.rewrite}
              </label>
              <p id="rewrite-hint" className="lesson-help">
                {t.rewriteHint}
              </p>
              <textarea
                id="lesson-rewrite"
                value={rewrite}
                maxLength={3000}
                rows={3}
                aria-describedby="rewrite-hint"
                onChange={(e) => setRewrite(e.target.value)}
              />
              <button
                className="instrument-button instrument-button--primary"
                disabled={!rewrite.trim()}
                onClick={() => setShowModel(true)}
              >
                {t.reveal}
              </button>
              {showModel && (
                <div className="lesson-feedback" role="status">
                  <p>{t.model}</p>
                  <button
                    className="instrument-button instrument-button--secondary"
                    onClick={() => nextStage(2)}
                  >
                    {t.transfer}
                  </button>
                </div>
              )}
            </>
          )}
          {stage === 2 && (
            <>
              <p>{t.transferCase}</p>
              <p id="transfer-hint">{t.transferPrompt}</p>
              <label className="lesson-text-label" htmlFor="lesson-transfer">
                {t.transferLabel}
              </label>
              <textarea
                id="lesson-transfer"
                aria-describedby="transfer-hint"
                value={transfer}
                maxLength={4000}
                rows={4}
                onChange={(e) => setTransfer(e.target.value)}
              />
              <button
                className="instrument-button instrument-button--primary"
                disabled={!transfer.trim() || finished}
                onClick={() => setFinished(true)}
              >
                {t.finish}
              </button>
              {finished && (
                <div className="lesson-feedback" role="status">
                  <strong>{t.complete}</strong>
                  <p>{t.rubric}</p>
                  <Link
                    className="ui-text-link"
                    href="/tools/research-design-adversary"
                  >
                    {t.next}
                  </Link>
                </div>
              )}
            </>
          )}
          {stage > 0 && (
            <button
              className="lesson-reset"
              onClick={() => {
                setAnswer(null);
                setChecked(false);
                setRewrite("");
                setShowModel(false);
                setTransfer("");
                setFinished(false);
                nextStage(0);
              }}
            >
              {t.reset}
            </button>
          )}
        </div>
      </div>
      <p className="lesson-workbench__privacy">{t.local}</p>
    </section>
  );
}
