import {
  canonicalDoiUrl,
  normalizeDoi,
  type OpenAccessFinderResult,
  type OpenAccessProvider,
  type ProviderOutcome,
  type ProviderWork,
  type ProviderCheck,
} from "@/domain/open-access-finder";

type ServiceOutcome =
  | Readonly<{ kind: "invalid-doi" }>
  | Readonly<{ kind: "result"; result: OpenAccessFinderResult }>;

function mergeWork(
  primary: ProviderWork,
  supplement: ProviderWork | undefined,
): ProviderWork {
  if (supplement === undefined) return primary;
  return {
    doi: primary.doi,
    ...((primary.title ?? supplement.title)
      ? { title: primary.title ?? supplement.title }
      : {}),
    ...((primary.publicationYear ?? supplement.publicationYear)
      ? {
          publicationYear:
            primary.publicationYear ?? supplement.publicationYear,
        }
      : {}),
    ...(primary.oaStatus === undefined && supplement.oaStatus !== undefined
      ? { oaStatus: supplement.oaStatus }
      : primary.oaStatus === undefined
        ? {}
        : { oaStatus: primary.oaStatus }),
    ...(primary.bestOaLocation === undefined &&
    supplement.bestOaLocation !== undefined
      ? { bestOaLocation: supplement.bestOaLocation }
      : primary.bestOaLocation === undefined
        ? {}
        : { bestOaLocation: primary.bestOaLocation }),
    ...(primary.primaryLocation === undefined &&
    supplement.primaryLocation !== undefined
      ? { primaryLocation: supplement.primaryLocation }
      : primary.primaryLocation === undefined
        ? {}
        : { primaryLocation: primary.primaryLocation }),
    ...((primary.publisherUrl ?? supplement.publisherUrl)
      ? { publisherUrl: primary.publisherUrl ?? supplement.publisherUrl }
      : {}),
    ...(primary.retracted === true || supplement.retracted === true
      ? { retracted: true as const }
      : {}),
  };
}

function resultFromWork(
  doi: string,
  work: ProviderWork,
  providers: readonly ("openalex" | "crossref")[],
): OpenAccessFinderResult {
  const route = work.bestOaLocation;
  const publisherUrl = work.publisherUrl ?? canonicalDoiUrl(doi);
  if (route !== undefined) {
    return {
      state: "open-copy-found",
      doi,
      ...(work.title === undefined ? {} : { title: work.title }),
      ...(work.publicationYear === undefined
        ? {}
        : { publicationYear: work.publicationYear }),
      ...(work.oaStatus === undefined ? {} : { oaStatus: work.oaStatus }),
      route: {
        version: route.version,
        host: route.host,
        landingPageUrl: route.landingPageUrl,
        ...(route.directPdfUrl === undefined
          ? {}
          : { directPdfUrl: route.directPdfUrl }),
        ...(route.licence === undefined ? {} : { licence: route.licence }),
      },
      publisherUrl,
      retracted: work.retracted === true,
      providers,
    };
  }

  const hasPublisherPage = work.publisherUrl !== undefined;
  return {
    state: hasPublisherPage ? "publisher-page-found" : "no-open-route-reported",
    doi,
    ...(work.title === undefined ? {} : { title: work.title }),
    ...(work.publicationYear === undefined
      ? {}
      : { publicationYear: work.publicationYear }),
    ...(work.oaStatus === undefined ? {} : { oaStatus: work.oaStatus }),
    publisherUrl,
    retracted: work.retracted === true,
    providers,
  };
}

function unavailableReason(outcome: ProviderOutcome): boolean {
  return outcome.kind === "unavailable" && outcome.reason !== "not-configured";
}

export async function lookupOpenAccess(
  input: unknown,
  providers: readonly OpenAccessProvider[],
): Promise<ServiceOutcome> {
  const normalized = normalizeDoi(input);
  if (!normalized.ok) return { kind: "invalid-doi" };

  const outcomes: Array<{
    readonly providerId: "openalex" | "crossref";
    readonly outcome: ProviderOutcome;
  }> = [];
  let openAlexWork: ProviderWork | undefined;
  let crossrefWork: ProviderWork | undefined;

  const openAlex = providers.find((provider) => provider.id === "openalex");
  if (openAlex !== undefined) {
    const outcome = await openAlex.lookup(normalized.doi);
    outcomes.push({ providerId: "openalex", outcome });
    if (outcome.kind === "found") openAlexWork = outcome.work;
  }

  // Crossref is a metadata fallback/supplement. It is called when OpenAlex is
  // unavailable, has no record, or did not provide enough publisher metadata.
  const crossref = providers.find((provider) => provider.id === "crossref");
  if (
    crossref !== undefined &&
    (openAlexWork === undefined || openAlexWork.publisherUrl === undefined)
  ) {
    const outcome = await crossref.lookup(normalized.doi);
    outcomes.push({ providerId: "crossref", outcome });
    if (outcome.kind === "found") crossrefWork = outcome.work;
  }

  const selectedWork = openAlexWork ?? crossrefWork;
  const providerChecks: ProviderCheck[] = outcomes.map(
    ({ providerId, outcome }) => ({
      provider: providerId,
      status: outcome.kind === "unavailable" ? outcome.reason : outcome.kind,
    }),
  );
  if (selectedWork !== undefined) {
    const merged = mergeWork(
      selectedWork,
      selectedWork === openAlexWork ? crossrefWork : undefined,
    );
    return {
      kind: "result",
      result: {
        ...resultFromWork(
          normalized.doi,
          merged,
          outcomes.map(({ providerId }) => providerId),
        ),
        providerChecks,
      },
    };
  }

  if (outcomes.some(({ outcome }) => unavailableReason(outcome))) {
    return {
      kind: "result",
      result: {
        state: "provider-unavailable",
        providerChecks,
        doi: normalized.doi,
        publisherUrl: canonicalDoiUrl(normalized.doi),
        retracted: false,
        providers: providers.map(({ id }) => id),
      },
    };
  }

  if (outcomes.some(({ outcome }) => outcome.kind === "not-found")) {
    return {
      kind: "result",
      result: {
        state: "work-not-found",
        providerChecks,
        doi: normalized.doi,
        publisherUrl: canonicalDoiUrl(normalized.doi),
        retracted: false,
        providers: providers.map(({ id }) => id),
      },
    };
  }

  return {
    kind: "result",
    result: {
      state: "provider-unavailable",
      providerChecks,
      doi: normalized.doi,
      publisherUrl: canonicalDoiUrl(normalized.doi),
      retracted: false,
      providers: providers.map(({ id }) => id),
    },
  };
}
