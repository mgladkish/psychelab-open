import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  budgetBreakdownText,
  StudyBudgetPlannerResultView,
} from "@/components/study-budget-planner-result";
import {
  calculateStudyBudget,
  getStudyBudgetPlannerCopy,
  studyBudgetPlannerDefaultInput,
} from "@/domain/study-budget-planner";

describe("non-estimable budget presentation", () => {
  it.each(["en", "el"] as const)(
    "labels undefined totals and their cause in %s and copied text",
    (locale) => {
      const copy = getStudyBudgetPlannerCopy(locale);
      const result = calculateStudyBudget({
        ...studyBudgetPlannerDefaultInput,
        exclusionPercent: 100,
        translationCost: 50,
      });
      const markup = renderToStaticMarkup(
        <StudyBudgetPlannerResultView
          copy={copy}
          locale={locale}
          result={result}
          resultHeadingRef={{ current: null }}
          copyBreakdown={async () => {}}
          copyStatus={null}
        />,
      );
      expect(markup).toContain(copy.cannotEstimate);
      expect(markup).toContain(copy.missingValue);
      expect(markup).toContain('href="#study-budget-exclusion"');
      expect(markup).toContain(`${copy.exclusionPercent}: 100%`);
      const text = budgetBreakdownText(copy, result, locale);
      expect(text).toContain(copy.cannotEstimate);
      expect(text).toContain(
        `${copy.labels["estimated-total-budget"]}: ${copy.missingValue}`,
      );
      expect(text).toContain(
        `${copy.labels["estimated-cost-per-usable-participant"]}: ${copy.missingValue}`,
      );
      expect(text).toContain(`${copy.exclusionPercent}: 100%`);
    },
  );
});
