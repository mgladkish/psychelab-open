export const openAccessFinderStates = [
  "open-copy-found",
  "publisher-page-found",
  "no-open-route-reported",
  "work-not-found",
  "provider-unavailable",
  "invalid-doi",
] as const;

export type OpenAccessFinderState = (typeof openAccessFinderStates)[number];
export type OpenAccessFinderProvider = "openalex" | "crossref";
export type ProviderUnavailableReason =
  | "not-configured"
  | "timeout"
  | "network"
  | "response"
  | "rate-limited"
  | "authentication";
export type ProviderCheck = Readonly<{
  provider: OpenAccessFinderProvider;
  status: "found" | "not-found" | ProviderUnavailableReason;
}>;
export type OpenAccessVersion =
  "submitted" | "accepted" | "published" | "unknown";

export type OpenAccessRoute = Readonly<{
  version: OpenAccessVersion;
  host: string;
  landingPageUrl: string;
  directPdfUrl?: string;
  licence?: string;
}>;

export type OpenAccessFinderResult = Readonly<{
  state: Exclude<OpenAccessFinderState, "invalid-doi">;
  doi: string;
  title?: string;
  publicationYear?: number;
  oaStatus?: string;
  route?: OpenAccessRoute;
  publisherUrl: string;
  retracted: boolean;
  providers: readonly OpenAccessFinderProvider[];
  providerChecks?: readonly ProviderCheck[];
}>;

export type ProviderLocation = Readonly<{
  version: OpenAccessVersion;
  host: string;
  landingPageUrl: string;
  directPdfUrl?: string;
  licence?: string;
  isOpenAccess: boolean;
}>;

export type ProviderWork = Readonly<{
  doi: string;
  title?: string;
  publicationYear?: number;
  oaStatus?: string;
  bestOaLocation?: ProviderLocation;
  primaryLocation?: ProviderLocation;
  publisherUrl?: string;
  retracted?: true;
}>;

export type ProviderOutcome =
  | Readonly<{ kind: "found"; work: ProviderWork }>
  | Readonly<{ kind: "not-found" }>
  | Readonly<{
      kind: "unavailable";
      reason: ProviderUnavailableReason;
    }>;

export interface OpenAccessProvider {
  readonly id: OpenAccessFinderProvider;
  lookup(doi: string): Promise<ProviderOutcome>;
}

export type OpenAccessFinderApiResponse = Readonly<{
  state: OpenAccessFinderState;
  result?: OpenAccessFinderResult;
  errorCode?: "invalid-doi" | "rate-limited" | "rate-limit-unavailable";
  retryAfterSeconds?: number;
}>;
