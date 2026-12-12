// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { FirstStudyLesson } from "@/components/first-study-lesson";
vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("first study lesson", () => {
  it("requires an explicit judgement and an independent response before completion", async () => {
    const user = userEvent.setup({ delay: null });
    render(<FirstStudyLesson locale="en" />);
    expect(
      screen.getByRole("button", { name: "Check my reasoning" }),
    ).toBeDisabled();
    await user.click(
      screen.getByRole("radio", {
        name: "An association alone cannot establish cause and effect.",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Check my reasoning" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "You found the key limitation",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Rewrite the claim without overstating the evidence",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Compare with a careful claim" }),
    ).toBeDisabled();
    await user.type(
      screen.getByLabelText(
        "Rewrite the claim without overstating the evidence",
      ),
      "Associated in this sample.",
    );
    await user.click(
      screen.getByRole("button", { name: "Compare with a careful claim" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Now try a different case" }),
    );
    expect(
      screen.queryByText(/In this student sample, greater/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Finish the exercise" }),
    ).toBeDisabled();
    await user.type(
      screen.getByLabelText(
        "Your independent explanation and revised headline",
      ),
      "Associated; workload may explain both.",
    );
    await user.click(
      screen.getByRole("button", { name: "Finish the exercise" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "has not been automatically graded",
    );
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(
      screen.getByRole("button", { name: "Check my reasoning" }),
    ).toBeDisabled();
  });
  it("explains an incorrect judgement in Greek without implying grading of personal ability", async () => {
    const user = userEvent.setup({ delay: null });
    render(<FirstStudyLesson locale="el" />);
    await user.click(
      screen.getByRole("radio", {
        name: "Το συμπέρασμα είναι σωστό αν το δείγμα είναι αρκετά μεγάλο.",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Έλεγχος του συλλογισμού μου" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Σκεφτείτε τι μπορεί να τεκμηριώσει ο σχεδιασμός.",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Ένα μεγαλύτερο δείγμα",
    );
  });
});
