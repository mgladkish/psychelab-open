export type OpenMeasuresLocale = "en" | "el";

export const ipipDomainIds = [
  "extraversion",
  "agreeableness",
  "conscientiousness",
  "emotional-stability",
  "intellect-imagination",
] as const;

export type IpipDomainId = (typeof ipipDomainIds)[number];
export type IpipDirection = "positive" | "reverse";
export type IpipResponse = 1 | 2 | 3 | 4 | 5;

type LocalizedText = Readonly<Record<OpenMeasuresLocale, string>>;

export type IpipItem = Readonly<{
  id: number;
  domain: IpipDomainId;
  direction: IpipDirection;
  text: Readonly<{ en: string }>;
}>;

const item = (
  id: number,
  domain: IpipDomainId,
  direction: IpipDirection,
  en: string,
): IpipItem => Object.freeze({ id, domain, direction, text: { en } });

export const ipipAdministrationLocales: readonly OpenMeasuresLocale[] =
  Object.freeze(["en"]);

export function isIpipAdministrationAvailable(
  locale: OpenMeasuresLocale,
): boolean {
  return ipipAdministrationLocales.includes(locale);
}

export const ipip50Items: readonly IpipItem[] = Object.freeze([
  item(1, "extraversion", "positive", "Am the life of the party."),
  item(2, "agreeableness", "reverse", "Feel little concern for others."),
  item(3, "conscientiousness", "positive", "Am always prepared."),
  item(4, "emotional-stability", "reverse", "Get stressed out easily."),
  item(5, "intellect-imagination", "positive", "Have a rich vocabulary."),
  item(6, "extraversion", "reverse", "Don't talk a lot."),
  item(7, "agreeableness", "positive", "Am interested in people."),
  item(8, "conscientiousness", "reverse", "Leave my belongings around."),
  item(9, "emotional-stability", "positive", "Am relaxed most of the time."),
  item(
    10,
    "intellect-imagination",
    "reverse",
    "Have difficulty understanding abstract ideas.",
  ),
  item(11, "extraversion", "positive", "Feel comfortable around people."),
  item(12, "agreeableness", "reverse", "Insult people."),
  item(13, "conscientiousness", "positive", "Pay attention to details."),
  item(14, "emotional-stability", "reverse", "Worry about things."),
  item(15, "intellect-imagination", "positive", "Have a vivid imagination."),
  item(16, "extraversion", "reverse", "Keep in the background."),
  item(17, "agreeableness", "positive", "Sympathize with others' feelings."),
  item(18, "conscientiousness", "reverse", "Make a mess of things."),
  item(19, "emotional-stability", "positive", "Seldom feel blue."),
  item(
    20,
    "intellect-imagination",
    "reverse",
    "Am not interested in abstract ideas.",
  ),
  item(21, "extraversion", "positive", "Start conversations."),
  item(
    22,
    "agreeableness",
    "reverse",
    "Am not interested in other people's problems.",
  ),
  item(23, "conscientiousness", "positive", "Get chores done right away."),
  item(24, "emotional-stability", "reverse", "Am easily disturbed."),
  item(25, "intellect-imagination", "positive", "Have excellent ideas."),
  item(26, "extraversion", "reverse", "Have little to say."),
  item(27, "agreeableness", "positive", "Have a soft heart."),
  item(
    28,
    "conscientiousness",
    "reverse",
    "Often forget to put things back in their proper place.",
  ),
  item(29, "emotional-stability", "reverse", "Get upset easily."),
  item(
    30,
    "intellect-imagination",
    "reverse",
    "Do not have a good imagination.",
  ),
  item(
    31,
    "extraversion",
    "positive",
    "Talk to a lot of different people at parties.",
  ),
  item(32, "agreeableness", "reverse", "Am not really interested in others."),
  item(33, "conscientiousness", "positive", "Like order."),
  item(34, "emotional-stability", "reverse", "Change my mood a lot."),
  item(
    35,
    "intellect-imagination",
    "positive",
    "Am quick to understand things.",
  ),
  item(
    36,
    "extraversion",
    "reverse",
    "Don't like to draw attention to myself.",
  ),
  item(37, "agreeableness", "positive", "Take time out for others."),
  item(38, "conscientiousness", "reverse", "Shirk my duties."),
  item(39, "emotional-stability", "reverse", "Have frequent mood swings."),
  item(40, "intellect-imagination", "positive", "Use difficult words."),
  item(
    41,
    "extraversion",
    "positive",
    "Don't mind being the center of attention.",
  ),
  item(42, "agreeableness", "positive", "Feel others' emotions."),
  item(43, "conscientiousness", "positive", "Follow a schedule."),
  item(44, "emotional-stability", "reverse", "Get irritated easily."),
  item(
    45,
    "intellect-imagination",
    "positive",
    "Spend time reflecting on things.",
  ),
  item(46, "extraversion", "reverse", "Am quiet around strangers."),
  item(47, "agreeableness", "positive", "Make people feel at ease."),
  item(48, "conscientiousness", "positive", "Am exacting in my work."),
  item(49, "emotional-stability", "reverse", "Often feel blue."),
  item(50, "intellect-imagination", "positive", "Am full of ideas."),
]);

export const ipipDomainLabels: Readonly<Record<IpipDomainId, LocalizedText>> =
  Object.freeze({
    extraversion: { en: "Extraversion", el: "Εξωστρέφεια" },
    agreeableness: { en: "Agreeableness", el: "Συνεργατικότητα" },
    conscientiousness: { en: "Conscientiousness", el: "Ευσυνειδησία" },
    "emotional-stability": {
      en: "Emotional Stability",
      el: "Συναισθηματική σταθερότητα",
    },
    "intellect-imagination": {
      en: "Intellect / Imagination",
      el: "Διανόηση / Φαντασία",
    },
  });

export type IpipDomainScore = Readonly<{
  domain: IpipDomainId;
  score: number;
  minimum: 10;
  maximum: 50;
  positiveItemIds: readonly number[];
  reverseItemIds: readonly number[];
}>;

export function calculateIpip50Scores(
  responses: Readonly<Record<number, number>>,
): readonly IpipDomainScore[] {
  const responseIds = Object.keys(responses).map(Number);
  if (
    responseIds.length !== ipip50Items.length ||
    ipip50Items.some((entry) => {
      const response = responses[entry.id];
      return (
        response === undefined ||
        !Number.isInteger(response) ||
        response < 1 ||
        response > 5
      );
    })
  ) {
    throw new Error(
      "IPIP-50 scoring requires one response from 1 to 5 for every item",
    );
  }

  return ipipDomainIds.map((domain) => {
    const domainItems = ipip50Items.filter((entry) => entry.domain === domain);
    const score = domainItems.reduce((total, entry) => {
      const response = responses[entry.id];
      if (response === undefined) {
        throw new Error(
          "IPIP-50 scoring requires one response from 1 to 5 for every item",
        );
      }
      return total + (entry.direction === "reverse" ? 6 - response : response);
    }, 0);
    return Object.freeze({
      domain,
      score,
      minimum: 10 as const,
      maximum: 50 as const,
      positiveItemIds: Object.freeze(
        domainItems
          .filter((entry) => entry.direction === "positive")
          .map((entry) => entry.id),
      ),
      reverseItemIds: Object.freeze(
        domainItems
          .filter((entry) => entry.direction === "reverse")
          .map((entry) => entry.id),
      ),
    });
  });
}

export function hasUniformIpipResponsePattern(
  responses: Readonly<Record<number, number>>,
): boolean {
  const values = ipip50Items.map(({ id }) => responses[id]);
  return (
    values.every(
      (value) =>
        value !== undefined &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5,
    ) && new Set(values).size === 1
  );
}

export const permissionUseIds = [
  "controlled-noncommercial-research",
  "controlled-education",
  "open-public-distribution",
  "publication-reproduction",
  "translation-adaptation",
  "commercial-use",
] as const;

export type PermissionUseId = (typeof permissionUseIds)[number];
export type PermissionEvidenceState =
  "documented-permitted" | "documented-restricted" | "unresolved";

export type PermissionUseResolution = Readonly<{
  id: PermissionUseId;
  label: LocalizedText;
  state: PermissionEvidenceState;
  explanation: LocalizedText;
  nextAction: LocalizedText;
}>;

export const ngsePermissionResolutions: readonly PermissionUseResolution[] =
  Object.freeze([
    {
      id: "controlled-noncommercial-research",
      label: {
        en: "Administer in controlled, non-commercial research",
        el: "Χορήγηση σε ελεγχόμενη, μη εμπορική έρευνα",
      },
      state: "documented-permitted",
      explanation: {
        en: "The PsycTESTS record permits non-commercial research use when distribution is limited to the participants engaged in that research.",
        el: "Η εγγραφή PsycTESTS επιτρέπει μη εμπορική ερευνητική χρήση όταν η διανομή περιορίζεται στους συμμετέχοντες της συγκεκριμένης έρευνας.",
      },
      nextAction: {
        en: "Retain the exact record and DOI with the study materials; confirm the planned survey remains access-controlled.",
        el: "Διατηρήστε την ακριβή εγγραφή και το DOI μαζί με το υλικό της μελέτης και επιβεβαιώστε ότι η σχεδιαζόμενη έρευνα παραμένει ελεγχόμενης πρόσβασης.",
      },
    },
    {
      id: "controlled-education",
      label: {
        en: "Use in a controlled educational activity",
        el: "Χρήση σε ελεγχόμενη εκπαιδευτική δραστηριότητα",
      },
      state: "documented-permitted",
      explanation: {
        en: "The record permits educational use when test content is distributed only to students enrolled in that activity.",
        el: "Η εγγραφή επιτρέπει εκπαιδευτική χρήση όταν το περιεχόμενο του τεστ διανέμεται μόνο στους φοιτητές που συμμετέχουν στη συγκεκριμένη δραστηριότητα.",
      },
      nextAction: {
        en: "Document the enrolled audience and keep access to the test content controlled.",
        el: "Τεκμηριώστε το εγγεγραμμένο κοινό και διατηρήστε ελεγχόμενη την πρόσβαση στο περιεχόμενο του τεστ.",
      },
    },
    {
      id: "open-public-distribution",
      label: {
        en: "Publish the items on an open public website",
        el: "Δημοσίευση των στοιχείων σε ανοικτό δημόσιο ιστότοπο",
      },
      state: "documented-restricted",
      explanation: {
        en: "Open distribution is outside the controlled-distribution permission described by this record; other reproduction or distribution requires written permission.",
        el: "Η ανοικτή διανομή βρίσκεται εκτός της άδειας ελεγχόμενης διανομής που περιγράφει η εγγραφή· άλλη αναπαραγωγή ή διανομή απαιτεί γραπτή άδεια.",
      },
      nextAction: {
        en: "Do not publish the items here. Seek written permission from the author and publisher for the exact public use.",
        el: "Μη δημοσιεύσετε τα στοιχεία εδώ. Ζητήστε γραπτή άδεια από τον συγγραφέα και τον εκδότη για την ακριβή δημόσια χρήση.",
      },
    },
    {
      id: "publication-reproduction",
      label: {
        en: "Reproduce the items in a thesis, poster, or article",
        el: "Αναπαραγωγή των στοιχείων σε διατριβή, αφίσα ή άρθρο",
      },
      state: "unresolved",
      explanation: {
        en: "The supplied record's general restriction and APA's published PsycTESTS example for scholarly reporting do not resolve this exact publication use consistently.",
        el: "Ο γενικός περιορισμός της παρεχόμενης εγγραφής και το δημοσιευμένο παράδειγμα του APA PsycTESTS για επιστημονική αναφορά δεν επιλύουν με συνέπεια αυτή την ακριβή χρήση δημοσίευσης.",
      },
      nextAction: {
        en: "Confirm the exact thesis, poster, or article use with APA or the rights holders before reproducing test content; retain the response with the project record.",
        el: "Επιβεβαιώστε την ακριβή χρήση σε διατριβή, αφίσα ή άρθρο με το APA ή τους δικαιούχους πριν αναπαραγάγετε περιεχόμενο του τεστ και διατηρήστε την απάντηση στον φάκελο του έργου.",
      },
    },
    {
      id: "translation-adaptation",
      label: {
        en: "Translate or adapt the instrument",
        el: "Μετάφραση ή προσαρμογή του οργάνου",
      },
      state: "unresolved",
      explanation: {
        en: "The supplied record does not state whether translation or adaptation is covered by its controlled-use permission.",
        el: "Η παρεχόμενη εγγραφή δεν δηλώνει αν η μετάφραση ή προσαρμογή καλύπτεται από την άδεια ελεγχόμενης χρήσης.",
      },
      nextAction: {
        en: "Check test-specific repository guidance, the rights holders, and any validation requirements for the exact language and adaptation.",
        el: "Ελέγξτε τις οδηγίες του αποθετηρίου για το συγκεκριμένο τεστ, τους δικαιούχους και τις απαιτήσεις επικύρωσης για την ακριβή γλώσσα και προσαρμογή.",
      },
    },
    {
      id: "commercial-use",
      label: {
        en: "Use commercially",
        el: "Εμπορική χρήση",
      },
      state: "documented-restricted",
      explanation: {
        en: "The permission statement is expressly limited to non-commercial research and educational purposes.",
        el: "Η δήλωση άδειας περιορίζεται ρητά σε μη εμπορικούς ερευνητικούς και εκπαιδευτικούς σκοπούς.",
      },
      nextAction: {
        en: "Obtain written permission for the exact commercial use before reproducing or distributing test content.",
        el: "Λάβετε γραπτή άδεια για την ακριβή εμπορική χρήση πριν από την αναπαραγωγή ή διανομή περιεχομένου του τεστ.",
      },
    },
  ]);

export function resolveNgsePermissionUse(
  useId: string,
): PermissionUseResolution {
  const resolution = ngsePermissionResolutions.find(({ id }) => id === useId);
  if (!resolution) throw new Error(`Unknown NGSE intended use: ${useId}`);
  return resolution;
}

const copy = {
  en: {
    title: "Open Measures & Paradigms Lab",
    introduction:
      "Use one transparent public-domain English measure and inspect how evidence, scoring, translation, permissions, and interpretation boundaries travel with it.",
    status:
      "Educational release: one English self-report administration and one metadata-only permission case. The contributed Greek item wording is withheld pending rights confirmation. No research administration or personal profiling.",
    directoryLink: "Open the measures and paradigms lab",
    boundaryTitle: "Three different kinds of psychology experience",
    boundaryBody:
      "Sourced self-report measures, original reflective exercises, and browser-based paradigms answer different questions. PsycheLab labels them separately instead of turning every interaction into a quiz.",
    classMeasureMicro: "MEASURE · ACTIVE",
    classMeasureTitle: "Sourced self-report measures",
    classMeasureBody:
      "Exact version, items, scoring, rights, language evidence, limitations, and implementation changes remain inspectable.",
    classReflectionTitle: "Reflective exercises",
    classReflectionMicro: "REFLECTION · PLANNED",
    classReflectionBody:
      "Values Compass remains an original reflection tool: it may surface priorities and tensions, but it is not a validated scale.",
    classParadigmTitle: "Behavioral paradigms",
    classParadigmMicro: "PARADIGM · PLANNED",
    classParadigmBody:
      "Future self-authored tasks may expose within-session effects and browser limitations without estimating personal ability.",
    classPlanned: "Planned, not yet active",
    visualChoiceLink: "See the existing measurement-mechanics demo",
    measureEyebrow: "FIRST SOURCED MEASURE · ENGLISH ADMINISTRATION",
    measureTitle:
      "50-item IPIP representation of Goldberg's lexical Big-Five factor markers",
    measureIntro:
      "Respond to IPIP's 50-item English sample form. The result is a transparent score produced by this administration—not an objective reading of who you are.",
    measureBoundary:
      "No norms, percentiles, low/average/high bands, personality type, diagnosis, prediction, or recommendation are produced.",
    provenanceTitle: "Measure dossier",
    exactVersionLabel: "Exact version",
    exactVersionValue:
      "50-item IPIP representation of Goldberg's (1992) lexical Big-Five factor markers",
    rightsLabel: "Rights",
    rightsValue:
      "English IPIP items, scales, and inventories are public domain and may be reproduced and administered openly. No explicit reuse grant was found for the separately contributed Greek wording, so PsycheLab does not reproduce or administer those Greek items while confirmation remains pending.",
    languageLabel: "Language provenance",
    languageValue:
      "English sample form from IPIP. IPIP hosts a separate Greek contribution credited to Maria Vakola, Ioannis Tsaousis, and Stelios Georgiades, but states that translations in its clearing-house have not been accuracy-verified by anyone associated with IPIP.",
    evidenceLabel: "Greek evidence",
    evidenceValue:
      "Ypofanti et al. (2015) studied a separate Greek adaptation of the same 50-item marker framework in two adult samples (total N=811). Their adaptation changed item 22 to a positive direction; the IPIP-hosted contribution retains the negative direction. The study therefore does not validate the exact hosted Greek wording.",
    implementationLabel: "What PsycheLab changed",
    implementationValue:
      "The English item wording, order, five response points, factor assignment, and keying are preserved. PsycheLab omits the sample instruction's future-self and same-sex/similar-age comparison clauses, replaces its confidentiality promise with an accurate browser-local notice, and paginates the presentation for accessibility. The contributed Greek items are withheld pending rights confirmation.",
    sourceIpip: "IPIP public-domain statement",
    sourceForm: "Official 50-item sample and key",
    sourceGreek: "IPIP-hosted Greek contribution",
    sourceTranslation: "IPIP translation registry and accuracy notice",
    sourceStudy: "Separate Greek adaptation study",
    administrationHoldTitle:
      "Greek item administration is temporarily unavailable",
    administrationHoldBody:
      "This Greek page keeps the evidence trail visible, but it does not reproduce the contributed Greek item wording. IPIP's public-domain statement clearly covers the English material and permits translation; an explicit reuse grant for this separately contributed wording was not found in the checked primary sources. Public Greek administration therefore remains closed pending confirmation from IPIP or the credited contributors.",
    administrationHoldAction: "Open the permitted English administration",
    privacyTitle: "Before you respond",
    privacyBody:
      "Responses remain only in this page's memory. They are not sent, saved, added to an account, or used as research data, and refreshing or resetting removes them.",
    responseInstruction:
      "Describe how accurately each statement reflects you generally now. Choose one response for every item on this page.",
    responseLabels: [
      "Very inaccurate",
      "Moderately inaccurate",
      "Neither accurate nor inaccurate",
      "Moderately accurate",
      "Very accurate",
    ],
    pageLabel: "Questionnaire page",
    answeredLabel: "answered",
    previous: "Previous 10 items",
    next: "Next 10 items",
    calculate: "Calculate five scores",
    completePage: "Answer all ten items on this page to continue.",
    reset: "Reset all responses",
    resultsTitle: "Scores from this administration",
    resultsMicro: "OUTPUT · RAW SCORES · NO NORMS",
    resultsIntro:
      "Your responses in this administration produced the following raw domain sums. Each scale contains ten items and ranges from 10 to 50.",
    resultBoundary:
      "These raw sums are not percentages and should not be compared across domains as rankings of relative strength. A higher or lower sum only locates these responses on that domain's scoring direction. Without an appropriate comparison design, context, and qualified interpretation, it does not establish a fixed trait level or category.",
    scoreLabel: "Raw sum",
    scoreRange: "Possible range 10–50",
    uniformPatternTitle: "Uniform response pattern",
    uniformPatternBody:
      "You selected the same response for all 50 statements. Because the five domains contain different mixes of positive- and reverse-keyed items, their raw sums can differ even when every selection is identical. This pattern is not automatically invalid, but the scores require cautious interpretation.",
    scoringTitle: "Inspect the scoring key",
    scoringBody:
      "Positive-keyed responses are scored 1–5. Reverse-keyed responses are scored 5–1. The ten keyed values in each domain are summed.",
    positiveItems: "Positive-keyed items",
    reverseItems: "Reverse-keyed items",
    permissionEyebrow: "REAL WORKFLOW CASE · NO TEST ITEMS REPRODUCED",
    permissionTitle: "Instrument-use evidence: the NGSE case",
    permissionIntro:
      "A permission search initially remained unresolved because the source article and publisher pages did not expose the decisive test-specific terms. The scale author then supplied the APA PsycTESTS record, which separates article copyright from permission to use the instrument.",
    permissionPrinciple:
      "The useful question is not “Is this scale free?” but “What evidence supports this exact intended use?”",
    intendedUseLabel: "Intended use",
    inspectPermission: "Inspect evidence for this use",
    statusLabels: {
      "documented-permitted": "Documented permitted for this use",
      "documented-restricted": "Documented restricted for this use",
      unresolved: "Unresolved in this record",
    },
    evidenceSourceLabel: "Evidence source",
    evidenceSourceValue:
      "APA PsycTESTS database record for the New General Self-Efficacy Scale (NGSE), test DOI 10.1037/t08800-000; supplied by the scale author.",
    apaGuidanceLink: "APA PsycTESTS permissions guidance",
    resolutionLabel: "Scope reading",
    nextActionLabel: "Next action",
    evidenceTrailTitle: "Resolution trail",
    evidenceTrail:
      "Unresolved after article, publisher, author-page, and later-use searches → author contacted → test-specific PsycTESTS record supplied → controlled non-commercial research use documented, with restrictions retained.",
    legalBoundary:
      "This is a fixed educational reading of the supplied record, not legal advice, a permission grant, or a substitute for checking the current evidence and exact planned use.",
  },
  el: {
    title: "Εργαστήριο Ανοικτών Μετρήσεων & Παραδειγμάτων",
    introduction:
      "Εξετάστε ένα διαφανές αγγλικό εργαλείο δημόσιου τομέα και πώς τα τεκμήρια, η βαθμολόγηση, η μετάφραση, οι άδειες και τα όρια ερμηνείας το συνοδεύουν.",
    status:
      "Εκπαιδευτική έκδοση: η αγγλική χορήγηση είναι ενεργή και η δημόσια ελληνική χορήγηση αναστέλλεται μέχρι να επιβεβαιωθούν τα δικαιώματα της συγκεκριμένης διατύπωσης. Χωρίς ερευνητική χορήγηση ή προσωπικό προφίλ.",
    directoryLink: "Άνοιγμα εργαστηρίου μετρήσεων και παραδειγμάτων",
    boundaryTitle: "Τρία διαφορετικά είδη ψυχολογικής εμπειρίας",
    boundaryBody:
      "Οι τεκμηριωμένες μετρήσεις, οι πρωτότυπες ασκήσεις αναστοχασμού και τα παραδείγματα συμπεριφοράς απαντούν σε διαφορετικά ερωτήματα. Το PsycheLab τα επισημαίνει χωριστά αντί να μετατρέπει κάθε αλληλεπίδραση σε κουίζ.",
    classMeasureMicro: "ΜΕΤΡΗΣΗ · ΑΓΓΛΙΚΗ ΧΟΡΗΓΗΣΗ ΕΝΕΡΓΗ",
    classMeasureTitle: "Τεκμηριωμένα εργαλεία αυτοαναφοράς",
    classMeasureBody:
      "Η ακριβής έκδοση, τα στοιχεία, η βαθμολόγηση, τα δικαιώματα, τα γλωσσικά τεκμήρια, οι περιορισμοί και οι αλλαγές υλοποίησης παραμένουν επιθεωρήσιμα.",
    classReflectionTitle: "Ασκήσεις αναστοχασμού",
    classReflectionMicro: "ΑΝΑΣΤΟΧΑΣΜΟΣ · ΣΧΕΔΙΑΖΕΤΑΙ",
    classReflectionBody:
      "Η Πυξίδα Αξιών παραμένει πρωτότυπο εργαλείο αναστοχασμού: μπορεί να αναδείξει προτεραιότητες και εντάσεις, αλλά δεν είναι επικυρωμένη κλίμακα.",
    classParadigmTitle: "Συμπεριφορικά παραδείγματα",
    classParadigmMicro: "ΠΑΡΑΔΕΙΓΜΑ · ΣΧΕΔΙΑΖΕΤΑΙ",
    classParadigmBody:
      "Μελλοντικές πρωτότυπες εργασίες μπορούν να δείχνουν επιδράσεις εντός συνεδρίας και περιορισμούς του προγράμματος περιήγησης χωρίς εκτίμηση προσωπικής ικανότητας.",
    classPlanned: "Σχεδιαζόμενο, όχι ακόμη ενεργό",
    visualChoiceLink: "Δείτε την υπάρχουσα επίδειξη μηχανισμών μέτρησης",
    measureEyebrow: "ΠΡΩΤΟ ΤΕΚΜΗΡΙΩΜΕΝΟ ΕΡΓΑΛΕΙΟ · ΑΓΓΛΙΚΗ ΧΟΡΗΓΗΣΗ",
    measureTitle:
      "Αναπαράσταση 50 στοιχείων IPIP των λεξιλογικών δεικτών Big Five του Goldberg",
    measureIntro:
      "Η αγγλική φόρμα 50 στοιχείων του IPIP μπορεί να χορηγηθεί ανοικτά. Η συγκεκριμένη ελληνική διατύπωση δεν αναπαράγεται εδώ όσο η άδεια επαναχρησιμοποίησής της παραμένει ανεπιβεβαίωτη.",
    measureBoundary:
      "Δεν παράγονται νόρμες, εκατοστημόρια, ζώνες χαμηλού/μέσου/υψηλού, τύπος προσωπικότητας, διάγνωση, πρόβλεψη ή σύσταση.",
    provenanceTitle: "Φάκελος εργαλείου",
    exactVersionLabel: "Ακριβής έκδοση",
    exactVersionValue:
      "Αναπαράσταση 50 στοιχείων IPIP των λεξιλογικών δεικτών Big Five του Goldberg (1992)",
    rightsLabel: "Δικαιώματα",
    rightsValue:
      "Τα αγγλικά στοιχεία, οι κλίμακες και τα ερωτηματολόγια IPIP ανήκουν στον δημόσιο τομέα και μπορούν να αναπαράγονται και να χορηγούνται ανοικτά. Δεν βρέθηκε ρητή άδεια επαναχρησιμοποίησης για τη χωριστά συνεισφερθείσα ελληνική διατύπωση, επομένως το PsycheLab δεν αναπαράγει ούτε χορηγεί αυτά τα ελληνικά στοιχεία όσο εκκρεμεί επιβεβαίωση.",
    languageLabel: "Γλωσσική προέλευση",
    languageValue:
      "Αγγλική φόρμα δείγματος από το IPIP. Το IPIP φιλοξενεί χωριστή ελληνική συνεισφορά που αποδίδεται στους Maria Vakola, Ioannis Tsaousis και Stelios Georgiades, αλλά δηλώνει ότι η ακρίβεια των μεταφράσεων στο ευρετήριό του δεν έχει επαληθευτεί από συνεργάτη του IPIP.",
    evidenceLabel: "Ελληνικά τεκμήρια",
    evidenceValue:
      "Οι Ypofanti κ.ά. (2015) μελέτησαν χωριστή ελληνική προσαρμογή του ίδιου πλαισίου 50 δεικτών σε δύο δείγματα ενηλίκων (συνολικό N=811). Η προσαρμογή τους μετέτρεψε το στοιχείο 22 σε θετική κατεύθυνση, ενώ η συνεισφορά που φιλοξενεί το IPIP διατηρεί την αρνητική. Η μελέτη επομένως δεν επικυρώνει την ακριβή φιλοξενούμενη ελληνική διατύπωση.",
    implementationLabel: "Τι άλλαξε το PsycheLab",
    implementationValue:
      "Στην αγγλική χορήγηση διατηρούνται η διατύπωση και σειρά των στοιχείων, τα πέντε σημεία απάντησης, η αντιστοίχιση παραγόντων και η κλείδα. Το PsycheLab παραλείπει από τις ενδεικτικές οδηγίες τις αναφορές στον μελλοντικό εαυτό και στη σύγκριση με άτομα ίδιου φύλου/παρόμοιας ηλικίας, αντικαθιστά την υπόσχεση εμπιστευτικότητας με ακριβή ειδοποίηση τοπικής χρήσης και χωρίζει την παρουσίαση σε σελίδες. Τα ελληνικά στοιχεία αποκρύπτονται μέχρι να επιβεβαιωθούν τα δικαιώματα.",
    sourceIpip: "Δήλωση δημόσιου τομέα IPIP",
    sourceForm: "Επίσημο δείγμα 50 στοιχείων και κλείδα",
    sourceGreek: "Ελληνική συνεισφορά που φιλοξενεί το IPIP",
    sourceTranslation: "Ευρετήριο μεταφράσεων και σημείωση ακρίβειας IPIP",
    sourceStudy: "Μελέτη χωριστής ελληνικής προσαρμογής",
    administrationHoldTitle:
      "Η χορήγηση ελληνικών στοιχείων είναι προσωρινά μη διαθέσιμη",
    administrationHoldBody:
      "Η ελληνική σελίδα διατηρεί ορατή τη διαδρομή τεκμηρίων, αλλά δεν αναπαράγει τη συνεισφερθείσα ελληνική διατύπωση. Η δήλωση δημόσιου τομέα του IPIP καλύπτει σαφώς το αγγλικό υλικό και επιτρέπει τη μετάφραση, όμως δεν βρέθηκε ρητή άδεια επαναχρησιμοποίησης για αυτή τη χωριστή συνεισφορά. Η δημόσια ελληνική χορήγηση παραμένει κλειστή μέχρι επιβεβαίωση από το IPIP ή τους αναφερόμενους συντελεστές.",
    administrationHoldAction: "Άνοιγμα της επιτρεπόμενης αγγλικής χορήγησης",
    privacyTitle: "Πριν απαντήσετε",
    privacyBody:
      "Οι απαντήσεις παραμένουν μόνο στη μνήμη αυτής της σελίδας. Δεν αποστέλλονται, δεν αποθηκεύονται, δεν προστίθενται σε λογαριασμό ή ερευνητικά δεδομένα και η ανανέωση ή επαναφορά τις αφαιρεί.",
    responseInstruction:
      "Η χορήγηση ελληνικών στοιχείων δεν είναι διαθέσιμη όσο εκκρεμεί επιβεβαίωση δικαιωμάτων.",
    responseLabels: ["1", "2", "3", "4", "5"],
    pageLabel: "Σελίδα ερωτηματολογίου",
    answeredLabel: "απαντημένα",
    previous: "Προηγούμενα 10 στοιχεία",
    next: "Επόμενα 10 στοιχεία",
    calculate: "Υπολογισμός πέντε βαθμολογιών",
    completePage:
      "Απαντήστε και στα δέκα στοιχεία αυτής της σελίδας για να συνεχίσετε.",
    reset: "Επαναφορά όλων των απαντήσεων",
    resultsTitle: "Βαθμολογίες αυτής της χορήγησης",
    resultsMicro: "ΕΞΟΔΟΣ · ΑΚΑΤΕΡΓΑΣΤΕΣ ΒΑΘΜΟΛΟΓΙΕΣ · ΧΩΡΙΣ ΝΟΡΜΕΣ",
    resultsIntro:
      "Οι απαντήσεις σας σε αυτή τη χορήγηση παρήγαγαν τα ακόλουθα ακατέργαστα αθροίσματα τομέων. Κάθε κλίμακα περιέχει δέκα στοιχεία και κυμαίνεται από 10 έως 50.",
    resultBoundary:
      "Αυτά τα ακατέργαστα αθροίσματα δεν είναι ποσοστά και δεν πρέπει να συγκρίνονται μεταξύ τομέων ως κατάταξη σχετικής ισχύος. Ένα υψηλότερο ή χαμηλότερο άθροισμα τοποθετεί μόνο αυτές τις απαντήσεις στην κατεύθυνση βαθμολόγησης του συγκεκριμένου τομέα. Χωρίς κατάλληλο σχεδιασμό σύγκρισης, πλαίσιο και ειδικευμένη ερμηνεία, δεν τεκμηριώνει σταθερό επίπεδο χαρακτηριστικού ή κατηγορία.",
    scoreLabel: "Ακατέργαστο άθροισμα",
    scoreRange: "Δυνατό εύρος 10–50",
    uniformPatternTitle: "Ομοιόμορφο μοτίβο απαντήσεων",
    uniformPatternBody:
      "Επιλέξατε την ίδια απάντηση και για τις 50 προτάσεις. Επειδή οι πέντε τομείς περιέχουν διαφορετικούς συνδυασμούς θετικά και αντίστροφα βαθμολογούμενων στοιχείων, τα ακατέργαστα αθροίσματά τους μπορεί να διαφέρουν ακόμη και όταν όλες οι επιλογές είναι ίδιες. Αυτό το μοτίβο δεν είναι αυτομάτως άκυρο, αλλά οι βαθμολογίες χρειάζονται προσεκτική ερμηνεία.",
    scoringTitle: "Επιθεώρηση κλείδας βαθμολόγησης",
    scoringBody:
      "Οι θετικά βαθμολογούμενες απαντήσεις παίρνουν τιμές 1–5. Οι αντίστροφα βαθμολογούμενες παίρνουν τιμές 5–1. Οι δέκα τιμές κάθε τομέα αθροίζονται.",
    positiveItems: "Θετικά βαθμολογούμενα στοιχεία",
    reverseItems: "Αντίστροφα βαθμολογούμενα στοιχεία",
    permissionEyebrow:
      "ΠΡΑΓΜΑΤΙΚΗ ΠΕΡΙΠΤΩΣΗ ΡΟΗΣ · ΧΩΡΙΣ ΑΝΑΠΑΡΑΓΩΓΗ ΣΤΟΙΧΕΙΩΝ",
    permissionTitle: "Τεκμήρια χρήσης οργάνου: η περίπτωση NGSE",
    permissionIntro:
      "Μια αναζήτηση άδειας παρέμεινε αρχικά ανεπίλυτη επειδή το άρθρο πηγής και οι σελίδες του εκδότη δεν εμφάνιζαν τους καθοριστικούς όρους του τεστ. Ο συγγραφέας της κλίμακας παρείχε στη συνέχεια την εγγραφή APA PsycTESTS, η οποία διαχωρίζει τα πνευματικά δικαιώματα του άρθρου από την άδεια χρήσης του οργάνου.",
    permissionPrinciple:
      "Το χρήσιμο ερώτημα δεν είναι «Είναι αυτή η κλίμακα ελεύθερη;» αλλά «Ποια τεκμήρια υποστηρίζουν αυτή την ακριβή προβλεπόμενη χρήση;»",
    intendedUseLabel: "Προβλεπόμενη χρήση",
    inspectPermission: "Επιθεώρηση τεκμηρίων για αυτή τη χρήση",
    statusLabels: {
      "documented-permitted": "Τεκμηριωμένα επιτρεπτή για αυτή τη χρήση",
      "documented-restricted": "Τεκμηριωμένα περιορισμένη για αυτή τη χρήση",
      unresolved: "Ανεπίλυτη σε αυτή την εγγραφή",
    },
    evidenceSourceLabel: "Πηγή τεκμηρίου",
    evidenceSourceValue:
      "Εγγραφή βάσης APA PsycTESTS για τη New General Self-Efficacy Scale (NGSE), DOI τεστ 10.1037/t08800-000· παρασχέθηκε από τον συγγραφέα της κλίμακας.",
    apaGuidanceLink: "Οδηγίες αδειών APA PsycTESTS",
    resolutionLabel: "Ανάγνωση πεδίου",
    nextActionLabel: "Επόμενη ενέργεια",
    evidenceTrailTitle: "Διαδρομή επίλυσης",
    evidenceTrail:
      "Ανεπίλυτη μετά από αναζητήσεις σε άρθρο, εκδότη, σελίδα συγγραφέα και μεταγενέστερες χρήσεις → επικοινωνία με συγγραφέα → παροχή ειδικής εγγραφής PsycTESTS → τεκμηριωμένη ελεγχόμενη μη εμπορική ερευνητική χρήση, με διατήρηση των περιορισμών.",
    legalBoundary:
      "Πρόκειται για σταθερή εκπαιδευτική ανάγνωση της παρεχόμενης εγγραφής, όχι για νομική συμβουλή, χορήγηση άδειας ή υποκατάστατο ελέγχου των τρεχόντων τεκμηρίων και της ακριβούς σχεδιαζόμενης χρήσης.",
  },
} as const;

export function getOpenMeasuresCopy(locale: OpenMeasuresLocale) {
  return copy[locale];
}
