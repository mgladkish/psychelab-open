// @vitest-environment jsdom

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ResearchIntegrityReview } from "@/components/research-integrity-review";

describe("Research Integrity Review component", () => {
  it("rehearses the complete append-only workflow with keyboard-operable controls", async () => {
    const user = userEvent.setup();
    const { container } = render(<ResearchIntegrityReview locale="en" />);

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Research Integrity Review",
      }),
    ).toBeVisible();
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.querySelector('input[type="text"]')).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Map fixed evidence" }),
    );
    const rejected = screen.getByRole("status");
    expect(rejected).toHaveTextContent("Complete the conflict check first.");
    await waitFor(() => expect(rejected).toHaveFocus());

    await user.click(
      screen.getByRole("button", { name: "Declare no listed conflict" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Map fixed evidence" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Request selected information" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Record non-final draft reasoning" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Append selected correction" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Open appeal rehearsal" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Assign appeal reviewer" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Record appeal review prompt" }),
    );
    await user.click(screen.getByRole("button", { name: "Close rehearsal" }));

    const history = screen
      .getByRole("heading", { level: 4, name: "Append-only event history" })
      .closest("section");
    if (history === null) throw new Error("Missing event history section");
    const events = within(history).getAllByRole("listitem");
    expect(events).toHaveLength(9);
    expect(events[0]).toHaveTextContent("Conflict check cleared");
    expect(events[4]).toHaveTextContent("Append-only correction recorded");
    expect(events[6]).toHaveTextContent("Distinct appeal reviewer assigned");
    expect(events[8]).toHaveTextContent(
      "Rehearsal closed with unresolved questions",
    );
    expect(events[3]).toBeInTheDocument();

    const finalEvent = events[8];
    if (finalEvent === undefined)
      throw new Error("Missing final history event");
    const finalHeading = within(finalEvent).getByRole("heading", { level: 5 });
    await waitFor(() => expect(finalHeading).toHaveFocus());
    expect(screen.getByRole("status")).toHaveTextContent("Action recorded");
  });

  it("recuses a conflicted reviewer and exposes the same structure in Greek", async () => {
    const user = userEvent.setup();
    render(<ResearchIntegrityReview locale="el" />);

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Έλεγχος Ακεραιότητας Έρευνας",
      }),
    ).toBeVisible();

    await user.click(
      screen.getByRole("button", {
        name: "Δήλωση σύγκρουσης και εξαίρεση",
      }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Χαρτογράφηση σταθερών τεκμηρίων",
      }),
    );

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(
      "Ο ελεγκτής με σύγκρουση έχει εξαιρεθεί και δεν μπορεί να συνεχίσει.",
    );
    await waitFor(() => expect(status).toHaveFocus());

    const history = screen
      .getByRole("heading", {
        level: 4,
        name: "Ιστορικό συμβάντων μόνο προσθήκης",
      })
      .closest("section");
    if (history === null)
      throw new Error("Missing Greek event history section");
    expect(within(history).getAllByRole("listitem")).toHaveLength(1);
    expect(within(history).getByRole("listitem")).toHaveTextContent(
      "Δηλώθηκε σύγκρουση",
    );
  });

  it("resets all browser-local history when the fictional fixture changes", async () => {
    const user = userEvent.setup();
    const { container } = render(<ResearchIntegrityReview locale="en" />);

    await user.click(
      screen.getByRole("button", { name: "Declare no listed conflict" }),
    );
    expect(
      screen.getAllByText(/analysis-provenance-gap\.event\.01/u),
    ).toHaveLength(2);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Fictional fixture" }),
      "protocol-timeline-ambiguity",
    );

    const summary = container.querySelector<HTMLElement>(
      ".integrity-review__fixture-summary",
    );
    if (summary === null) throw new Error("Missing fixture summary");
    expect(
      within(summary).getByText("Fictional protocol-timeline ambiguity"),
    ).toBeVisible();
    expect(
      screen.getByText("No review event has been recorded."),
    ).toBeVisible();
    expect(
      screen.queryAllByText(/analysis-provenance-gap\.event/u),
    ).toHaveLength(0);
  });
});
