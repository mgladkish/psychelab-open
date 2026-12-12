import type { FindingCategory, RuleId, RuleSource } from "./types";

// These sources motivate educational questions; they do not validate the lexical
// triggers, severity thresholds, or learning effectiveness of this tool.
const reporting: RuleSource = {
  citation:
    "Appelbaum et al. (2018). Journal article reporting standards for quantitative research in psychology. American Psychologist, 73, 3–25.",
  url: "https://doi.org/10.1037/amp0000191",
  relevance: {
    en: "Reporting standards motivate making design, measures, sample, analysis decisions and limitations inspectable. The checklist is an educational adaptation, not a validated assessment.",
    el: "Τα πρότυπα αναφοράς υποστηρίζουν τη διαφάνεια στον σχεδιασμό, τις μετρήσεις, το δείγμα, την ανάλυση και τους περιορισμούς. Ο έλεγχος είναι εκπαιδευτική προσαρμογή, όχι επικυρωμένη αξιολόγηση.",
  },
};
const preregistration: RuleSource = {
  citation:
    "Nosek et al. (2018). The preregistration revolution. PNAS, 115, 2600–2606.",
  url: "https://doi.org/10.1073/pnas.1708274114",
  relevance: {
    en: "Distinguishing predictions from post hoc explanations motivates recording the timing and status of decisions. Transparent exploration and disclosed amendments remain legitimate.",
    el: "Η διάκριση προβλέψεων από εκ των υστέρων εξηγήσεις στηρίζει την καταγραφή του χρόνου και της κατάστασης των αποφάσεων. Η διαφανής διερεύνηση και οι δηλωμένες τροποποιήσεις παραμένουν θεμιτές.",
  },
};
const measurement: RuleSource = {
  citation:
    "Flake, Pek, & Hehman (2017). Construct validation in social and personality research. Social Psychological and Personality Science, 8, 370–378.",
  url: "https://doi.org/10.1177/1948550617693063",
  relevance: {
    en: "Construct validation requires an argument connecting observations to the intended construct. Token overlap, item count or a reliability plan alone cannot establish or refute validity.",
    el: "Η εγκυρότητα κατασκευής απαιτεί τεκμηριωμένη σύνδεση παρατηρήσεων και κατασκευής. Η λεξική ομοιότητα, ο αριθμός στοιχείων ή ένα σχέδιο αξιοπιστίας δεν αρκούν για να αποδείξουν ή να απορρίψουν την εγκυρότητα.",
  },
};
const sampleSize: RuleSource = {
  citation:
    "Lakens (2022). Sample size justification. Collabra: Psychology, 8, 33267.",
  url: "https://doi.org/10.1525/collabra.33267",
  relevance: {
    en: "A sample-size rationale should match the inferential goal. Power analysis is one option; precision, feasibility and other explicit justifications may be appropriate.",
    el: "Η αιτιολόγηση μεγέθους δείγματος πρέπει να ταιριάζει στον στόχο. Η ανάλυση ισχύος είναι μία επιλογή· η ακρίβεια, η εφικτότητα και άλλες ρητές αιτιολογήσεις μπορεί να είναι κατάλληλες.",
  },
};
const ethics: RuleSource = {
  citation:
    "British Psychological Society (2021). Code of Human Research Ethics.",
  url: "https://doi.org/10.53841/bpsrep.2021.inf180",
  relevance: {
    en: "Ethical review, privacy, deception and debriefing require study-specific judgment. This educational prompt does not determine local legal duties or supply ethics approval.",
    el: "Η δεοντολογική αξιολόγηση, η ιδιωτικότητα, η παραπλάνηση και η ενημέρωση μετά τη μελέτη απαιτούν ειδική κρίση. Η εκπαιδευτική επισήμανση δεν καθορίζει νομικές υποχρεώσεις ούτε παρέχει έγκριση δεοντολογίας.",
  },
};
const stimuli: RuleSource = {
  citation:
    "Judd, Westfall, & Kenny (2012). Treating stimuli as a random factor in social psychology. Journal of Personality and Social Psychology, 103, 54–69.",
  url: "https://doi.org/10.1037/a0028347",
  relevance: {
    en: "Generalization over sampled stimuli motivates accounting for stimulus variation and dependence. A claim deliberately limited to fixed items has a different target.",
    el: "Η γενίκευση σε ερεθίσματα απαιτεί να εξετάζονται η μεταβλητότητα και η εξάρτησή τους. Ένας ισχυρισμός που περιορίζεται σκόπιμα σε συγκεκριμένα στοιχεία έχει διαφορετικό στόχο.",
  },
};

const categorySources: Record<FindingCategory, readonly RuleSource[]> = {
  construct: [measurement, reporting],
  design: [reporting],
  sampling: [sampleSize, reporting],
  measurement: [measurement, reporting],
  analysis: [reporting],
  generalization: [reporting],
  "ethics-governance": [ethics, reporting],
  reproducibility: [preregistration, reporting],
};

const ruleOverrides: Partial<Record<RuleId, readonly RuleSource[]>> = {
  CONSTRUCT_EXPLORATORY_CONFIRMATORY: [preregistration],
  DESIGN_STIMULUS_FIXED_EFFECT: [stimuli],
  DESIGN_REPEATED_NOT_INDEPENDENT: [reporting, stimuli],
  ANALYSIS_CLUSTERED_SIMPLE_MODEL: [reporting, stimuli],
};

export function sourcesForRule(
  ruleId: RuleId,
  category: FindingCategory,
): readonly RuleSource[] {
  return ruleOverrides[ruleId] ?? categorySources[category];
}
