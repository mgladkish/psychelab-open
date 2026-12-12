// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { MeasurementClaimsClinic } from "@/components/measurement-claims-clinic";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("measurement claims clinic", () => {
  it("requires three supported attempts before unassisted transfer, then reveals a rubric only on explicit completion", async () => {
    const user = userEvent.setup({ delay: null });
    render(<MeasurementClaimsClinic locale="en" />);
    const answers = [1, 0, 2];
    for (const [index, answer] of answers.entries()) {
      expect(
        screen.getByRole("button", { name: "Check my reasoning" }),
      ).toBeDisabled();
      expect(
        screen.queryByText("One defensible wording"),
      ).not.toBeInTheDocument();
      await user.click(screen.getAllByRole("radio")[answer]!);
      await user.click(
        screen.getByRole("button", { name: "Check my reasoning" }),
      );
      expect(screen.getByRole("status")).toHaveTextContent(
        "keeps the claim within the evidence",
      );
      expect(
        screen.getByRole("button", { name: "Compare with a careful claim" }),
      ).toBeDisabled();
      await user.type(
        screen.getByLabelText("Write a more careful claim"),
        "Draft.",
      );
      await user.click(
        screen.getByRole("button", { name: "Compare with a careful claim" }),
      );
      expect(screen.getByText("One defensible wording")).toBeInTheDocument();
      await user.click(
        screen.getByRole("button", {
          name:
            index === 2
              ? "Begin the independent case"
              : "Continue to the next case",
        }),
      );
    }
    expect(
      screen.getByRole("heading", {
        name: "A new case: a museum learning claim",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("One defensible wording"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: "Sources behind the distinctions",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Self-review rubric" }),
    ).not.toBeInTheDocument();
    const finish = screen.getByRole("button", {
      name: "Finish and reveal the self-review rubric",
    });
    expect(finish).toBeDisabled();
    // Arbitrary prose is accepted as an attempt, not silently classified or graded.
    await user.type(
      screen.getByLabelText("Your independent review and revised claim"),
      "My review.",
    );
    expect(
      screen.queryByRole("heading", { name: "Self-review rubric" }),
    ).not.toBeInTheDocument();
    await user.click(finish);
    expect(screen.getByRole("status")).toHaveTextContent(
      "has not been automatically graded",
    );
    expect(
      screen.getByRole("heading", { name: "Self-review rubric" }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Your independent review and revised claim"),
    ).toHaveAttribute("readonly");
    expect(finish).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: "Start again and clear answers" }),
    );
    expect(
      screen.getByRole("heading", { name: "When the items agree" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check my reasoning" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("heading", { name: "Self-review rubric" }),
    ).not.toBeInTheDocument();
  }, 20000);

  it("explains an unsupported interpretation in Greek and withdraws stale feedback when the choice changes", async () => {
    const user = userEvent.setup({ delay: null });
    render(<MeasurementClaimsClinic locale="el" />);
    await user.click(
      screen.getByRole("radio", {
        name: "Άλφα πάνω από 0,90 τεκμηριώνει εγκυρότητα για κάθε χρήση.",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Έλεγχος του συλλογισμού μου" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Συγκρίνετε την ερμηνεία σας με τα όρια των στοιχείων.",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Το άλφα μόνο του δεν τεκμηριώνει",
    );
    await user.click(
      screen.getByRole("radio", {
        name: "Οι ερωτήσεις παρουσιάζουν συνοχή στο δείγμα· η επιδιωκόμενη ερμηνεία των βαθμολογιών χρειάζεται ακόμη τεκμηρίωση.",
      }),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.getByText(/δεν υποβάλλονται ούτε αποθηκεύονται/),
    ).toBeInTheDocument();
  });
});
