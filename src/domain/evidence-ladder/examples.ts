import type { EvidenceLadderExample } from "./types";

const example = (
  id: string,
  title: { en: string; el: string },
  scenario: { en: string; el: string },
  claimType: EvidenceLadderExample["claimType"],
  evidenceType: EvidenceLadderExample["evidenceType"],
): EvidenceLadderExample => ({
  id,
  title,
  scenario,
  claimType,
  evidenceType,
});

export const evidenceLadderExamples: readonly EvidenceLadderExample[] = [
  example(
    "supplement-concentration-testimony",
    {
      en: "A supplement and concentration",
      el: "Ένα συμπλήρωμα και η συγκέντρωση",
    },
    {
      en: "A person reports that a fictional supplement improved their concentration during one week of studying.",
      el: "Ένα άτομο αναφέρει ότι ένα φανταστικό συμπλήρωμα βελτίωσε τη συγκέντρωσή του σε μία εβδομάδα μελέτης.",
    },
    "subjective-experience",
    "testimony",
  ),
  example(
    "screen-time-anxiety-cross-sectional",
    {
      en: "Screen time and anxiety",
      el: "Χρόνος οθόνης και άγχος",
    },
    {
      en: "A fictional cross-sectional survey finds that screen time and anxiety ratings are associated on one afternoon.",
      el: "Μια φανταστική συγχρονική έρευνα βρίσκει ότι ο χρόνος οθόνης και οι αξιολογήσεις άγχους συσχετίζονται ένα απόγευμα.",
    },
    "association",
    "cross-sectional",
  ),
  example(
    "sleep-academic-longitudinal",
    {
      en: "Sleep and academic performance",
      el: "Ύπνος και ακαδημαϊκή επίδοση",
    },
    {
      en: "A fictional cohort follows students for one school term and observes a longitudinal association between sleep and academic performance.",
      el: "Μια φανταστική κοόρτη παρακολουθεί μαθητές για μία σχολική περίοδο και παρατηρεί διαχρονική συσχέτιση ανάμεσα στον ύπνο και την ακαδημαϊκή επίδοση.",
    },
    "association",
    "longitudinal-cohort",
  ),
  example(
    "randomized-intervention-high-attrition",
    {
      en: "A randomized intervention with high attrition",
      el: "Μια τυχαιοποιημένη παρέμβαση με πολλές αποχωρήσεις",
    },
    {
      en: "A fictional randomized intervention reports a difference, but many people leave one assigned condition before the final measurement.",
      el: "Μια φανταστική τυχαιοποιημένη παρέμβαση αναφέρει διαφορά, αλλά πολλά άτομα αποχωρούν από μία κατανεμημένη συνθήκη πριν από την τελική μέτρηση.",
    },
    "causal-effect",
    "randomized-experiment",
  ),
  example(
    "inconsistent-low-quality-meta-analysis",
    {
      en: "A meta-analysis of inconsistent low-quality studies",
      el: "Μετα-ανάλυση ασυνεπών μελετών χαμηλής ποιότητας",
    },
    {
      en: "A fictional meta-analysis combines small, inconsistent studies with weak measurements and reports a narrow pooled estimate.",
      el: "Μια φανταστική μετα-ανάλυση συνδυάζει μικρές, ασυνεπείς μελέτες με αδύναμες μετρήσεις και αναφέρει στενή συγκεντρωτική εκτίμηση.",
    },
    "causal-effect",
    "meta-analysis",
  ),
  example(
    "qualitative-unusual-experience",
    {
      en: "Interviews about an unusual experience",
      el: "Συνεντεύξεις για μια ασυνήθιστη εμπειρία",
    },
    {
      en: "Fictional qualitative interviews explore how people describe an unusual subjective experience in their own words.",
      el: "Φανταστικές ποιοτικές συνεντεύξεις εξερευνούν πώς οι άνθρωποι περιγράφουν με δικά τους λόγια μια ασυνήθιστη υποκειμενική εμπειρία.",
    },
    "subjective-experience",
    "qualitative",
  ),
  example(
    "multimethod-mechanism-pattern",
    {
      en: "Three views of one pattern",
      el: "Τρεις οπτικές για ένα μοτίβο",
    },
    {
      en: "A fictional study combines behavioral, physiological, and self-report evidence to examine a proposed mechanism.",
      el: "Μια φανταστική μελέτη συνδυάζει συμπεριφορικά, φυσιολογικά και αυτοαναφορικά τεκμήρια για να εξετάσει έναν προτεινόμενο μηχανισμό.",
    },
    "mechanism",
    "converging-multimethod",
  ),
] as const;
