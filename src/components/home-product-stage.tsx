"use client";

import { useState } from "react";
import {
  FirstStudyLesson,
  type LessonStage,
} from "@/components/first-study-lesson";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

const pausedCopy = {
  en: {
    evidence: "Evidence notebook paused",
    analysis: "Analysis workspace paused",
    body: "Notes and analysis hints stay hidden while you work independently. They return when you finish or start again.",
  },
  el: {
    evidence: "Σημειωματάριο τεκμηρίων σε παύση",
    analysis: "Εργαστήριο ανάλυσης σε παύση",
    body: "Οι σημειώσεις και οι υποδείξεις ανάλυσης μένουν κρυφές όσο εργάζεστε ανεξάρτητα. Επανέρχονται όταν ολοκληρώσετε ή ξεκινήσετε από την αρχή.",
  },
};

function PausedPreview({
  locale,
  headingId,
  panel,
}: {
  locale: AppLocale;
  headingId: string;
  panel: "evidence" | "analysis";
}) {
  const t = pausedCopy[locale];
  return (
    <div className="notebook-preview__body notebook-preview__body--paused">
      <p className="tech-label">
        {locale === "el" ? "— / ΑΝΕΞΑΡΤΗΤΗ ΔΟΚΙΜΗ" : "— / INDEPENDENT STAGE"}
      </p>
      <h2 id={headingId}>{t[panel]}</h2>
      <p>{t.body}</p>
    </div>
  );
}

export function HomeProductStage({ locale }: { locale: AppLocale }) {
  const el = locale === "el";
  const [stage, setStage] = useState<LessonStage>(0);
  const transfer = stage === 2;
  return (
    <div className="product-stage" data-lesson-stage={stage}>
      <div className="product-stage__grid" aria-hidden="true" />
      <aside
        className="notebook-preview notebook-preview--evidence hex-corners"
        aria-labelledby="evidence-preview-title"
        data-paused={transfer || undefined}
      >
        <p className="notebook-preview__label">
          {el ? "Συνδέστε τα τεκμήρια" : "Connect the evidence"}
        </p>
        <div className="notebook-preview__bar">
          <strong>Ψ</strong>
          <span>{el ? "Σημειωματάριο τεκμηρίων" : "Evidence notebook"}</span>
          <span aria-hidden="true">↗</span>
        </div>
        {transfer ? (
          <PausedPreview
            locale={locale}
            headingId="evidence-preview-title"
            panel="evidence"
          />
        ) : (
          <div className="notebook-preview__body">
            <p className="tech-label">
              {el ? "01 / Ο ΙΣΧΥΡΙΣΜΟΣ" : "01 / THE CLAIM"}
            </p>
            <h2 id="evidence-preview-title">
              {el ? "Τι γνωρίζουμε;" : "What do we know?"}
            </h2>
            <div className="evidence-note">
              <span>{el ? "Παρατήρηση" : "Observation"}</span>
              <p>
                {el
                  ? "Οι δύο μεταβλητές συνδέονται."
                  : "Two variables move together."}
              </p>
            </div>
            <div className="evidence-note">
              <span>{el ? "Περιορισμός" : "Limitation"}</span>
              <p>
                {el
                  ? "Η χρονική σειρά παραμένει άγνωστη."
                  : "Their order in time is still unknown."}
              </p>
            </div>
            <div className="evidence-note evidence-note--accent">
              <span>{el ? "Επόμενο ερώτημα" : "Next question"}</span>
              <p>
                {el
                  ? "Τι άλλο θα μπορούσε να το εξηγήσει;"
                  : "What else could explain this?"}
              </p>
            </div>
            <Link className="ui-text-link" href="/learn/evidence-ladder">
              {el ? "Εξερευνήστε τα τεκμήρια" : "Explore the evidence"}{" "}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </aside>
      <div className="product-stage__main">
        <p className="notebook-preview__label">
          {el ? "Σκεφτείτε μέσα από την πράξη" : "Think by doing"}
        </p>
        <FirstStudyLesson locale={locale} onStageChange={setStage} />
      </div>
      <aside
        className="notebook-preview notebook-preview--analysis hex-corners"
        aria-labelledby="analysis-preview-title"
        data-paused={transfer || undefined}
      >
        <p className="notebook-preview__label">
          {el ? "Εξερευνήστε τις επιλογές" : "Explore the possibilities"}
        </p>
        <div className="notebook-preview__bar">
          <strong>Ψ</strong>
          <span>{el ? "Εργαστήριο ανάλυσης" : "Analysis workspace"}</span>
          <span aria-hidden="true">↗</span>
        </div>
        {transfer ? (
          <PausedPreview
            locale={locale}
            headingId="analysis-preview-title"
            panel="analysis"
          />
        ) : (
          <div className="notebook-preview__body">
            <p className="tech-label">
              {el ? "02 / ΟΙ ΕΠΙΛΟΓΕΣ" : "02 / THE CHOICES"}
            </p>
            <h2 id="analysis-preview-title">
              {el ? "Μία ανάλυση;" : "Just one analysis?"}
            </h2>
            <div className="preview-plot" aria-hidden="true">
              <div className="preview-plot__axis" />
              {[30, 37, 32, 48, 44, 60, 55, 63, 70, 66, 76, 80].map(
                (height, i) => (
                  <i key={i} style={{ height: `${height}%` }} />
                ),
              )}
            </div>
            <p className="preview-plot__caption">
              {el
                ? "Ενδεικτική απεικόνιση · όχι αποτελέσματα μελέτης"
                : "Illustrative preview · not study results"}
            </p>
            <p>
              {el
                ? "Άλλες εύλογες επιλογές. Διαφορετικά συμπεράσματα;"
                : "Other reasonable choices. Different conclusions?"}
            </p>
            <Link
              className="ui-text-link"
              href="/tools/specification-curve-builder"
            >
              {el ? "Ανοίξτε το εργαστήριο" : "Open the sensitivity lab"}{" "}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
