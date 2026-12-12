// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  FormSection,
  ScopeBoundary,
  ToolPageShell,
} from "@/components/tool-system";
import { localizeToolMicroCode } from "@/modules/tool-system-copy";

describe("FormSection", () => {
  it("keeps one semantic legend while rendering the visible title inside the card", () => {
    const { container } = render(
      <FormSection code="INPUT · 03" legend="Sampling">
        <label htmlFor="recruitment-source">Recruitment source</label>
        <input id="recruitment-source" />
      </FormSection>,
    );

    const group = screen.getByRole("group", { name: "INPUT · 03: Sampling" });
    const semanticLegend = group.querySelector("legend");
    const visibleHeader = group.querySelector(".tool-form-section__header");

    expect(semanticLegend).toHaveClass("tool-form-section__legend", "sr-only");
    expect(visibleHeader).not.toBeNull();
    expect(visibleHeader).toHaveAttribute("aria-hidden", "true");
    expect(
      within(visibleHeader as HTMLElement).getByText("INPUT · 03"),
    ).toBeVisible();
    expect(
      within(visibleHeader as HTMLElement).getByText("Sampling"),
    ).toBeVisible();
    expect(screen.getByLabelText("Recruitment source")).toBeInTheDocument();
    expect(container.querySelectorAll("legend")).toHaveLength(1);
  });

  it("localizes display codes and shared micro-labels on Greek tool routes", () => {
    render(
      <ToolPageShell locale="el">
        <ScopeBoundary title="Όρια">
          <p>Περιεχόμενο</p>
        </ScopeBoundary>
        <FormSection code="INPUT · 03" legend="Δειγματοληψία">
          <span>Περιεχόμενο</span>
        </FormSection>
      </ToolPageShell>,
    );

    expect(
      screen.getByRole("group", {
        name: "ΕΙΣΑΓΩΓΗ · 03: Δειγματοληψία",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("ΟΡΙΟ · ΠΕΔΙΟ")).toBeVisible();
    expect(screen.queryByText("BOUNDARY · SCOPE")).not.toBeInTheDocument();
  });

  it("preserves stable technical tokens while translating presentation words", () => {
    expect(localizeToolMicroCode("DOI · LOOKUP", "el")).toBe("DOI · ΑΝΑΖΗΤΗΣΗ");
    expect(localizeToolMicroCode("BUDGET · MAIN STUDY", "el")).toBe(
      "ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ · ΚΥΡΙΑ ΜΕΛΕΤΗ",
    );
    expect(localizeToolMicroCode("INPUT · 03", "en")).toBe("INPUT · 03");
  });
});
