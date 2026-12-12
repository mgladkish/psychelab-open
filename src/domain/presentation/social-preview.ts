export type SocialPreviewLocale = "en" | "el";

export type SocialPreviewCopy = Readonly<{
  alt: string;
  eyebrow: string;
  title: string;
  body: string;
  journey: readonly string[];
  boundary: string;
}>;

const socialPreviewCopy: Readonly<
  Record<SocialPreviewLocale, SocialPreviewCopy>
> = {
  en: {
    alt: "PsycheLab Open — transparent tools across the research journey",
    eyebrow: "PSYCHOLOGY · METHODS · HUMAN-CENTRED SOFTWARE",
    title: "Make the research journey inspectable.",
    body: "Bilingual tools for design, analysis, evidence, replication, and governed future research.",
    journey: ["QUESTION", "DESIGN", "ANALYSIS", "EVIDENCE", "FUTURE"],
    boundary: "PUBLIC LEARNING · NO LIVE STUDIES",
  },
  el: {
    alt: "PsycheLab Open — διαφανή εργαλεία σε όλη την ερευνητική διαδρομή",
    eyebrow: "ΨΥΧΟΛΟΓΙΑ · ΜΕΘΟΔΟΙ · ΑΝΘΡΩΠΟΚΕΝΤΡΙΚΟ ΛΟΓΙΣΜΙΚΟ",
    title: "Κάντε την ερευνητική διαδρομή ελέγξιμη.",
    body: "Δίγλωσσα εργαλεία για σχεδιασμό, ανάλυση, τεκμήρια, επανάληψη και ελεγχόμενη μελλοντική έρευνα.",
    journey: ["ΕΡΩΤΗΜΑ", "ΣΧΕΔΙΑΣΜΟΣ", "ΑΝΑΛΥΣΗ", "ΤΕΚΜΗΡΙΑ", "ΜΕΛΛΟΝ"],
    boundary: "ΔΗΜΟΣΙΑ ΜΑΘΗΣΗ · ΚΑΜΙΑ ΕΝΕΡΓΗ ΜΕΛΕΤΗ",
  },
};

export function normalizeSocialPreviewLocale(
  locale: string,
): SocialPreviewLocale {
  return locale === "el" ? "el" : "en";
}

export function getSocialPreviewCopy(
  locale: SocialPreviewLocale,
): SocialPreviewCopy {
  return socialPreviewCopy[locale];
}
