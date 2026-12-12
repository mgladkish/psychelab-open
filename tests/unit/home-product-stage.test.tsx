// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { HomeProductStage } from "@/components/home-product-stage";
vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

async function reachTransferStage(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole("radio", {
      name: "An association alone cannot establish cause and effect.",
    }),
  );
  await user.click(screen.getByRole("button", { name: "Check my reasoning" }));
  await user.click(
    screen.getByRole("button", {
      name: "Rewrite the claim without overstating the evidence",
    }),
  );
  await user.type(
    screen.getByLabelText("Rewrite the claim without overstating the evidence"),
    "Associated in this sample.",
  );
  await user.click(
    screen.getByRole("button", { name: "Compare with a careful claim" }),
  );
  await user.click(
    screen.getByRole("button", { name: "Now try a different case" }),
  );
}

describe("home product stage", () => {
  it("hides evidence and analysis hints during the independent transfer stage and restores them on reset", async () => {
    const user = userEvent.setup({ delay: null });
    render(<HomeProductStage locale="en" />);

    expect(
      screen.getByText("Their order in time is still unknown."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("What else could explain this?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Just one analysis?")).toBeInTheDocument();

    await reachTransferStage(user);

    expect(
      screen.queryByText("Their order in time is still unknown."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("What else could explain this?"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Just one analysis?")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Explore the evidence/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: "Evidence notebook paused" }),
    ).toHaveAttribute("data-paused");
    expect(
      screen.getByRole("complementary", { name: "Analysis workspace paused" }),
    ).toHaveAttribute("data-paused");

    await user.click(screen.getByRole("button", { name: "Start again" }));

    expect(
      screen.getByText("Their order in time is still unknown."),
    ).toBeInTheDocument();
    expect(screen.getByText("Just one analysis?")).toBeInTheDocument();
    expect(screen.queryByText(/paused/)).not.toBeInTheDocument();
  });

  it("uses Greek paused copy on the Greek route", async () => {
    const user = userEvent.setup({ delay: null });
    render(<HomeProductStage locale="el" />);
    await user.click(
      screen.getByRole("radio", {
        name: "Μια συσχέτιση από μόνη της δεν τεκμηριώνει αιτιότητα.",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Έλεγχος του συλλογισμού μου" }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Διατυπώστε ξανά τον ισχυρισμό χωρίς υπερερμηνεία",
      }),
    );
    await user.type(
      screen.getByLabelText("Διατυπώστε ξανά τον ισχυρισμό χωρίς υπερερμηνεία"),
      "Συσχέτιση σε αυτό το δείγμα.",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Σύγκριση με μια προσεκτική διατύπωση",
      }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Δοκιμάστε τώρα μια διαφορετική περίπτωση",
      }),
    );
    expect(
      screen.queryByText("Η χρονική σειρά παραμένει άγνωστη."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Σημειωματάριο τεκμηρίων σε παύση"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Εργαστήριο ανάλυσης σε παύση"),
    ).toBeInTheDocument();
  });
});
