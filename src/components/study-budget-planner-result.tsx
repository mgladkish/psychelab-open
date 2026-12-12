"use client";

import {
  AssumptionList,
  CalculationBreakdown,
  CopyStatus,
  MetricGrid,
  ResultSection,
  ResultSummary,
} from "@/components/tool-system";
import { studyBudgetFieldIds } from "@/components/study-budget-planner-form";
import type {
  getStudyBudgetPlannerCopy,
  StudyBudgetCurrency,
  StudyBudgetPlannerLocale,
  StudyBudgetPlannerResult,
} from "@/domain/study-budget-planner";

export function formatBudgetNumber(
  value: number | null,
  locale: StudyBudgetPlannerLocale,
) {
  if (value === null) return "—";
  return new Intl.NumberFormat(locale === "el" ? "el-GR" : "en-GB", {
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatBudgetMoney(
  value: number | null,
  currency: StudyBudgetCurrency,
  locale: StudyBudgetPlannerLocale,
) {
  if (value === null) return "—";
  return new Intl.NumberFormat(locale === "el" ? "el-GR" : "en-GB", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    maximumFractionDigits: 2,
  }).format(value);
}

export function budgetBreakdownText(
  copy: ReturnType<typeof getStudyBudgetPlannerCopy>,
  result: StudyBudgetPlannerResult,
  locale: StudyBudgetPlannerLocale,
) {
  const money = (value: number | null) =>
    value === null
      ? copy.missingValue
      : formatBudgetMoney(value, result.currency, locale);
  const number = (value: number | null) =>
    value === null ? copy.missingValue : formatBudgetNumber(value, locale);
  const label = (id: keyof typeof copy.labels) => copy.labels[id];
  return [
    `${copy.breakdownTitle} — ${result.currency}`,
    ...(result.estimatedTotalBudget === null
      ? [
          copy.cannotEstimate,
          ...result.nonEstimableInputs.map((field) => `${copy[field]}: 100%`),
        ]
      : []),
    `${label("recruitment-required")}: ${number(result.recruitmentRequired)}`,
    `${label("estimated-completed-participants")}: ${number(result.estimatedCompletedParticipants)}`,
    `${label("expected-excluded-records")}: ${number(result.expectedExcludedRecords)}`,
    `${label("participant-reward-subtotal")}: ${money(result.participantRewardSubtotal)}`,
    `${label("platform-administration-fee")}: ${money(result.platformAdministrationFee)}`,
    `${label("screening-subtotal")}: ${money(result.screeningSubtotal)}`,
    `${label("screening-fee")}: ${money(result.screeningFee)}`,
    `${label("follow-up-recruitment-required")}: ${number(result.followUpRecruitmentRequired)}`,
    `${label("follow-up-reward-subtotal")}: ${money(result.followUpRewardSubtotal)}`,
    `${label("follow-up-fee")}: ${money(result.followUpFee)}`,
    `${label("additional-fixed-costs")}: ${money(result.additionalFixedCosts)}`,
    `${label("contingency-amount")}: ${money(result.contingencyAmount)}`,
    `${label("estimated-total-budget")}: ${money(result.estimatedTotalBudget)}`,
    `${label("estimated-cost-per-usable-participant")}: ${money(result.estimatedCostPerUsableParticipant)}`,
    `${label("nominal-hourly-reward")}: ${money(result.nominalHourlyReward)}`,
  ].join("\n");
}

type ResultViewProps = Readonly<{
  copy: ReturnType<typeof getStudyBudgetPlannerCopy>;
  locale: StudyBudgetPlannerLocale;
  result: StudyBudgetPlannerResult;
  resultHeadingRef: React.RefObject<HTMLHeadingElement | null>;
  copyBreakdown: () => Promise<void>;
  copyStatus: "copied" | "failed" | null;
}>;

export function StudyBudgetPlannerResultView({
  copy,
  locale,
  result,
  resultHeadingRef,
  copyBreakdown,
  copyStatus,
}: ResultViewProps) {
  const money = (value: number | null) =>
    value === null
      ? copy.missingValue
      : formatBudgetMoney(value, result.currency, locale);
  const number = (value: number | null) => formatBudgetNumber(value, locale);
  const label = (id: keyof typeof copy.labels) => copy.labels[id];
  const displayNumber = (value: number | null) =>
    value === null ? copy.missingValue : number(value);
  const rows = (
    ids: readonly (keyof typeof copy.labels)[],
    values: readonly (number | null)[],
    moneyValues = false,
  ) =>
    ids.map((id, index) => ({
      id,
      label: label(id),
      value: moneyValues
        ? money(values[index] ?? null)
        : displayNumber(values[index] ?? null),
    }));

  const breakdownRows = rows(
    [
      "participant-reward-subtotal",
      "platform-administration-fee",
      "screening-subtotal",
      "screening-fee",
      "follow-up-reward-subtotal",
      "follow-up-fee",
      "additional-fixed-costs",
      "contingency-amount",
      "estimated-total-budget",
    ],
    [
      result.participantRewardSubtotal,
      result.platformAdministrationFee,
      result.screeningSubtotal,
      result.screeningFee,
      result.followUpRewardSubtotal,
      result.followUpFee,
      result.additionalFixedCosts,
      result.contingencyAmount,
      result.estimatedTotalBudget,
    ],
    true,
  );

  return (
    <section
      className="study-budget-planner__results"
      aria-labelledby="tool-results-title"
    >
      <ResultSummary
        title={copy.resultsTitle}
        introduction={
          result.estimatedTotalBudget === null
            ? copy.cannotEstimate
            : copy.resultsIntro
        }
        headingRef={resultHeadingRef}
        metadata={[
          {
            label: copy.totalBudget,
            value: money(result.estimatedTotalBudget),
          },
          {
            label: label("estimated-cost-per-usable-participant"),
            value: money(result.estimatedCostPerUsableParticipant),
          },
          {
            label: label("nominal-hourly-reward"),
            value: money(result.nominalHourlyReward),
          },
        ]}
      />

      {result.estimatedTotalBudget === null ? (
        <ResultSection
          id="study-budget-non-estimable-title"
          title={copy.cannotEstimate}
        >
          <p>{copy.cannotEstimateHelp}</p>
          <ul>
            {result.nonEstimableInputs.map((field) => (
              <li key={field}>
                <a href={`#${studyBudgetFieldIds[field]}`}>
                  {copy[field]}: 100%
                </a>
              </li>
            ))}
          </ul>
        </ResultSection>
      ) : null}

      <ResultSection
        id="study-budget-recruitment-title"
        title={copy.recruitmentEstimate}
      >
        <div className="study-budget-planner__result-grid">
          <ResultCard
            title={copy.recruitmentEstimate}
            rows={rows(
              [
                "recruitment-required",
                "estimated-completed-participants",
                "expected-excluded-records",
              ],
              [
                result.recruitmentRequired,
                result.estimatedCompletedParticipants,
                result.expectedExcludedRecords,
              ],
            )}
          />
          <ResultCard
            title={copy.participantPayments}
            rows={rows(
              ["participant-reward-subtotal", "screening-subtotal"],
              [result.participantRewardSubtotal, result.screeningSubtotal],
              true,
            )}
          />
          <ResultCard
            title={copy.fees}
            rows={rows(
              ["platform-administration-fee", "screening-fee", "follow-up-fee"],
              [
                result.platformAdministrationFee,
                result.screeningFee,
                result.followUpFee,
              ],
              true,
            )}
          />
          <ResultCard
            title={copy.followUpCosts}
            rows={[
              {
                id: "follow-up-recruitment-required",
                label: label("follow-up-recruitment-required"),
                value: displayNumber(result.followUpRecruitmentRequired),
              },
              {
                id: "follow-up-reward-subtotal",
                label: label("follow-up-reward-subtotal"),
                value: money(result.followUpRewardSubtotal),
              },
            ]}
          />
          <ResultCard
            title={copy.additionalCostsResult}
            rows={rows(
              ["additional-fixed-costs"],
              [result.additionalFixedCosts],
              true,
            )}
          />
          <ResultCard
            title={copy.contingency}
            rows={rows(
              ["contingency-amount"],
              [result.contingencyAmount],
              true,
            )}
          />
        </div>
      </ResultSection>

      <MetricGrid
        className="study-budget-planner__summary"
        items={[
          {
            label: label("estimated-cost-per-usable-participant"),
            value: money(result.estimatedCostPerUsableParticipant),
          },
          {
            label: label("nominal-hourly-reward"),
            value: money(result.nominalHourlyReward),
          },
          {
            label: copy.totalBudget,
            value: money(result.estimatedTotalBudget),
          },
        ]}
      />

      <CalculationBreakdown title={copy.breakdownTitle} rows={breakdownRows}>
        <div className="study-budget-planner__actions no-print">
          <button
            type="button"
            className="button button--primary"
            onClick={copyBreakdown}
          >
            {copy.copyBreakdown}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => window.print()}
          >
            {copy.printBreakdown}
          </button>
        </div>
        <CopyStatus>
          {copyStatus === "copied"
            ? copy.copied
            : copyStatus === "failed"
              ? copy.copyFailed
              : ""}
        </CopyStatus>
      </CalculationBreakdown>

      <AssumptionList
        title={copy.assumptions}
        introduction={copy.localOnly}
        items={result.notices.map((notice) => copy.notices[notice])}
        footer={<p>{copy.boundaryBody}</p>}
      />
    </section>
  );
}

function ResultCard({
  title,
  rows,
}: Readonly<{
  title: string;
  rows: readonly { id: string; label: string; value: string }[];
}>) {
  return (
    <article className="study-budget-planner__result-card solid-surface">
      <h3>{title}</h3>
      <MetricGrid items={rows} />
    </article>
  );
}
