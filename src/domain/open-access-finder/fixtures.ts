import type { OpenAccessFinderResult } from "./types";

export type OpenAccessFinderFixture = Readonly<{
  id: string;
  title: Readonly<{ en: string; el: string }>;
  description: Readonly<{ en: string; el: string }>;
  result: OpenAccessFinderResult;
}>;

const fixtureDoi = "10.9999/psycheLab.fixture".toLowerCase();

const publisherUrl = `https://doi.org/${encodeURIComponent(fixtureDoi)}`;

export const openAccessFinderFixtures: readonly OpenAccessFinderFixture[] = [
  {
    id: "repository-accepted-manuscript",
    title: {
      en: "Repository-hosted accepted manuscript",
      el: "Αποδεκτό χειρόγραφο σε αποθετήριο",
    },
    description: {
      en: "A fictional repository location with an accepted-version label and an explicitly supplied PDF link.",
      el: "Μια πλασματική θέση αποθετηρίου με ένδειξη αποδεκτής έκδοσης και ρητά δοσμένο σύνδεσμο PDF.",
    },
    result: {
      state: "open-copy-found",
      doi: fixtureDoi,
      title: "Fixture work: routes through a repository",
      publicationYear: 2026,
      oaStatus: "green",
      route: {
        version: "accepted",
        host: "Example Repository",
        landingPageUrl: "https://repository.example.edu/items/fixture-accepted",
        directPdfUrl:
          "https://repository.example.edu/items/fixture-accepted/file.pdf",
        licence: "CC BY (fixture value)",
      },
      publisherUrl,
      retracted: false,
      providers: ["openalex"],
    },
  },
  {
    id: "publisher-open-published",
    title: {
      en: "Publisher-hosted open published version",
      el: "Ανοικτή δημοσιευμένη έκδοση στον εκδότη",
    },
    description: {
      en: "A fictional publisher location reported as the published version.",
      el: "Μια πλασματική θέση εκδότη που αναφέρεται ως δημοσιευμένη έκδοση.",
    },
    result: {
      state: "open-copy-found",
      doi: fixtureDoi,
      title: "Fixture work: an open publisher page",
      publicationYear: 2025,
      oaStatus: "gold",
      route: {
        version: "published",
        host: "Example Publisher",
        landingPageUrl: "https://publisher.example.org/articles/fixture-open",
        licence: "CC BY (fixture value)",
      },
      publisherUrl,
      retracted: false,
      providers: ["openalex"],
    },
  },
  {
    id: "no-open-route",
    title: {
      en: "No OA location reported",
      el: "Δεν αναφέρθηκε θέση ανοικτής πρόσβασης",
    },
    description: {
      en: "The fixture has bibliographic metadata but no provider-reported OA location.",
      el: "Το δείγμα έχει βιβλιογραφικά μεταδεδομένα αλλά καμία αναφερόμενη θέση ανοικτής πρόσβασης.",
    },
    result: {
      state: "no-open-route-reported",
      doi: fixtureDoi,
      title: "Fixture work: no reported open route",
      publicationYear: 2024,
      publisherUrl,
      retracted: false,
      providers: ["openalex", "crossref"],
    },
  },
  {
    id: "retracted-open-copy",
    title: {
      en: "Retracted work with an OA copy",
      el: "Ανακληθείσα εργασία με ανοικτό αντίγραφο",
    },
    description: {
      en: "A fictional OA route remains discoverable while the provider reports retraction.",
      el: "Μια πλασματική διαδρομή ανοικτής πρόσβασης παραμένει διαθέσιμη ενώ ο πάροχος αναφέρει ανάκληση.",
    },
    result: {
      state: "open-copy-found",
      doi: fixtureDoi,
      title: "Fixture work: retraction warning",
      publicationYear: 2023,
      oaStatus: "green",
      route: {
        version: "accepted",
        host: "Example Repository",
        landingPageUrl:
          "https://repository.example.edu/items/fixture-retracted",
      },
      publisherUrl,
      retracted: true,
      providers: ["openalex"],
    },
  },
  {
    id: "provider-unavailable",
    title: {
      en: "Provider timeout / unavailable",
      el: "Λήξη χρόνου / μη διαθέσιμος πάροχος",
    },
    description: {
      en: "A fixture for the unavailable state; no live timeout is performed.",
      el: "Ένα δείγμα για την κατάσταση μη διαθεσιμότητας· δεν γίνεται ζωντανή αναμονή ή αίτημα.",
    },
    result: {
      state: "provider-unavailable",
      doi: fixtureDoi,
      publisherUrl,
      retracted: false,
      providers: ["openalex", "crossref"],
    },
  },
];
