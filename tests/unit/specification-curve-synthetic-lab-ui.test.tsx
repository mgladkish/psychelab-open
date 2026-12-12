// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  filterSyntheticLabRows,
  SpecificationCurveSyntheticLab,
  syntheticLabDefaultSelection,
} from "@/components/specification-curve-synthetic-lab";
import {
  syntheticLabCovariateIds,
  syntheticLabExclusionIds,
  syntheticLabOutcomeIds,
} from "@/domain/specification-curve-builder/synthetic-lab-contract";
import { getSyntheticLabCopy } from "@/domain/specification-curve-builder/synthetic-lab-copy";
import { analyzeSyntheticLabDataset } from "@/domain/specification-curve-builder/synthetic-lab-kernel";

describe("synthetic specification laboratory UI", () => {
  it("filters without reranking the accepted 18-specification universe", () => {
    const rows = analyzeSyntheticLabDataset("observational-panel").rows;
    expect(filterSyntheticLabRows(rows, syntheticLabDefaultSelection)).toEqual(
      rows,
    );

    const filtered = filterSyntheticLabRows(rows, {
      outcomes: ["primary-score"],
      exclusions: ["preregistered"],
      covariates: syntheticLabCovariateIds,
    });
    expect(filtered).toHaveLength(2);
    expect(filtered.map(({ rank }) => rank)).not.toEqual([1, 2]);
    expect(filtered.every(({ outcome }) => outcome === "primary-score")).toBe(
      true,
    );
  });

  it("exposes complete bilingual labels for every accepted decision id", () => {
    for (const locale of ["en", "el"] as const) {
      const copy = getSyntheticLabCopy(locale);
      expect(Object.keys(copy.datasetLabels)).toEqual([
        "randomized-workshop",
        "observational-panel",
      ]);
      expect(Object.keys(copy.outcomeLabels)).toEqual(syntheticLabOutcomeIds);
      expect(Object.keys(copy.exclusionLabels)).toEqual(
        syntheticLabExclusionIds,
      );
      expect(Object.keys(copy.covariateLabels)).toEqual(
        syntheticLabCovariateIds,
      );
      expect(copy.interpretationItems).toHaveLength(4);
    }
  });

  it("switches datasets and uncertainty while keeping curve, inspector, and table synchronized", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SpecificationCurveSyntheticLab locale="en" />,
    );

    expect(screen.getByText("18", { selector: "strong" })).toBeVisible();
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(19);
    expect(container.querySelector('input[type="file"]')).toBeNull();
    expect(container.querySelector("textarea")).toBeNull();

    await user.click(
      screen.getByLabelText("Observational panel", { exact: false }),
    );
    expect(screen.getByText("320")).toBeVisible();

    const rank18Point = screen.getByRole("button", {
      name: /Inspect specification 18:/,
    });
    const rank18X = rank18Point.getAttribute("cx");
    const rank18Y = rank18Point.getAttribute("cy");

    await user.click(screen.getByLabelText("Alternative score"));
    expect(screen.getByText("12", { selector: "strong" })).toBeVisible();
    expect(within(table).getAllByRole("row")).toHaveLength(13);
    expect(
      screen.getByRole("heading", { name: /#\d+ ·/ }),
    ).not.toHaveTextContent("Alternative score");
    expect(rank18Point).toHaveAttribute("cx", rank18X);
    expect(rank18Point).toHaveAttribute("cy", rank18Y);
    expect(table).toHaveAccessibleName(
      "Interval readout: Classical OLS covariance",
    );

    await user.click(
      screen.getByLabelText("HC3 heteroskedasticity-consistent"),
    );
    expect(table).toHaveAccessibleName(
      "Interval readout: HC3 heteroskedasticity-consistent",
    );
    await user.click(within(table).getByRole("button", { name: "Inspect 18" }));
    expect(screen.getByRole("heading", { name: /#18/ })).toBeVisible();
    expect(
      within(table).getByRole("button", { name: "Inspect 18" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("prevents an empty filter dimension", async () => {
    const user = userEvent.setup();
    render(<SpecificationCurveSyntheticLab locale="en" />);

    await user.click(screen.getByLabelText("Alternative score"));
    await user.click(screen.getByLabelText("Change from baseline"));
    expect(screen.getByLabelText("Primary score")).toBeDisabled();
  });
});
