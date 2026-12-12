"use client";

import {
  CopyStatus,
  MetricGrid,
  ResultSection,
  ResultSummary,
} from "@/components/tool-system";
import type {
  getOpenAccessFinderCopy,
  OpenAccessFinderLocale,
  OpenAccessFinderResult,
} from "@/domain/open-access-finder";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

function externalLinkLabel(label: string, description: string): string {
  return `${label} (${description})`;
}

function versionLabel(
  version: NonNullable<OpenAccessFinderResult["route"]>["version"],
  locale: OpenAccessFinderLocale,
): string {
  const labels = {
    en: {
      submitted: "Submitted",
      accepted: "Accepted",
      published: "Published",
      unknown: "Not reported",
    },
    el: {
      submitted: "Υποβληθείσα",
      accepted: "Αποδεκτή",
      published: "Δημοσιευμένη",
      unknown: "Δεν αναφέρθηκε",
    },
  } as const;
  return labels[locale][version];
}

export function OpenAccessFinderResultPanel({
  copied,
  copy,
  locale,
  result,
  resultHeadingRef,
  onCopyDoi,
  onReset,
}: Readonly<{
  copied: boolean;
  copy: ReturnType<typeof getOpenAccessFinderCopy>;
  locale: OpenAccessFinderLocale;
  result: OpenAccessFinderResult;
  resultHeadingRef: React.RefObject<HTMLHeadingElement | null>;
  onCopyDoi: () => void;
  onReset: () => void;
}>): React.JSX.Element {
  const systemCopy = getToolSystemCopy(locale);
  const route = result.route;
  const details = [
    result.title !== undefined
      ? { label: copy.titleLabel, value: result.title }
      : null,
    { label: copy.doiLabel, value: result.doi },
    result.publicationYear !== undefined
      ? { label: copy.yearLabel, value: String(result.publicationYear) }
      : null,
    result.oaStatus !== undefined
      ? { label: copy.oaStatusLabel, value: result.oaStatus }
      : null,
    route
      ? { label: copy.versionLabel, value: versionLabel(route.version, locale) }
      : null,
    route ? { label: copy.hostLabel, value: route.host } : null,
    route?.licence !== undefined
      ? { label: copy.licenceLabel, value: route.licence }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);
  const providerLabel =
    locale === "el" ? "Πάροχοι μεταδεδομένων" : "Metadata providers";
  const providerStatusLabels =
    locale === "el"
      ? {
          found: "Βρέθηκαν μεταδεδομένα",
          "not-found": "Δεν βρέθηκε εγγραφή",
          "not-configured": "Δεν έχει ρυθμιστεί",
          timeout: "Λήξη χρόνου αναμονής",
          network: "Πρόβλημα σύνδεσης",
          response: "Μη αναμενόμενη απόκριση",
          "rate-limited": "Όριο αιτημάτων παρόχου",
          authentication: "Απαιτείται έλεγχος διαπιστευτηρίων παρόχου",
        }
      : {
          found: "Metadata found",
          "not-found": "No record found",
          "not-configured": "Not configured",
          timeout: "Timed out",
          network: "Connection failed",
          response: "Unexpected response",
          "rate-limited": "Provider quota reached",
          authentication: "Provider credentials need attention",
        };

  return (
    <section
      className="open-access-finder__results"
      aria-labelledby="tool-results-title"
      aria-live="polite"
    >
      <ResultSummary
        title={copy.resultTitle}
        introduction={copy.stateLabels[result.state]}
        headingRef={resultHeadingRef}
        metadata={[
          { label: copy.doiLabel, value: result.doi },
          {
            label: copy.oaStatusLabel,
            value: copy.stateLabels[result.state],
          },
          {
            label: providerLabel,
            value: result.providers
              .map((provider) => copy.providerLabels[provider])
              .join(" · "),
          },
        ]}
      />

      {result.retracted ? (
        <aside
          className="open-access-finder__warning solid-surface"
          role="note"
        >
          <p className="tech-label">
            {systemCopy.integrityProviderWarningMicroLabel}
          </p>
          <p>{copy.retractionWarning}</p>
        </aside>
      ) : null}

      <ResultSection
        id="open-access-finder-details-title"
        title={copy.detailsTitle}
        aside={copy.stateLabels[result.state]}
      >
        <MetricGrid className="open-access-finder__details" items={details} />
        {result.providerChecks?.length ? (
          <ul aria-label={providerLabel}>
            {result.providerChecks.map((check) => (
              <li key={check.provider}>
                {copy.providerLabels[check.provider]}:{" "}
                {providerStatusLabels[check.status]}
              </li>
            ))}
          </ul>
        ) : null}
        {result.state === "no-open-route-reported" ? (
          <p className="open-access-finder__explanation">
            {copy.noRouteExplanation}
          </p>
        ) : null}
      </ResultSection>

      <ResultSection
        id="open-access-finder-links-title"
        title={copy.externalLinkDescription}
      >
        <div className="open-access-finder__actions no-print">
          <button
            className="button button--secondary"
            type="button"
            onClick={onCopyDoi}
          >
            {copied ? copy.copiedDoi : copy.copyDoi}
          </button>
          <a
            className="button button--secondary"
            href={result.publisherUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={externalLinkLabel(
              copy.publisherLink,
              copy.externalLinkDescription,
            )}
          >
            {copy.publisherLink}
          </a>
          {route !== undefined ? (
            <>
              <a
                className="button button--primary"
                href={route.landingPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={externalLinkLabel(
                  copy.oaLink,
                  copy.externalLinkDescription,
                )}
              >
                {copy.oaLink}
              </a>
              {route.directPdfUrl !== undefined ? (
                <a
                  className="button button--secondary"
                  href={route.directPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={externalLinkLabel(
                    copy.pdfLink,
                    copy.externalLinkDescription,
                  )}
                >
                  {copy.pdfLink}
                </a>
              ) : null}
            </>
          ) : null}
          <button
            className="button button--secondary"
            type="button"
            onClick={onReset}
          >
            {copy.reset}
          </button>
        </div>
        <CopyStatus>{copied ? copy.copiedDoi : ""}</CopyStatus>
      </ResultSection>
    </section>
  );
}
