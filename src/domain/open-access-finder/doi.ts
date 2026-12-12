import type { OpenAccessFinderApiResponse } from "./types";

export const DOI_MAX_LENGTH = 512;

// This is deliberately narrower than arbitrary URI syntax. DOI suffixes are
// case-insensitive for this tool and may contain the punctuation used by the
// DOI Handbook's practical validation pattern.
const doiPattern = /^10\.\d{4,9}\/[\-._;()/:A-Z0-9]+$/iu;
const doiUrlPattern = /^https:\/\/doi\.org\//iu;

export type DoiNormalization =
  | Readonly<{ ok: true; doi: string }>
  | Readonly<{ ok: false; reason: "invalid-doi" | "oversized" }>;

export function normalizeDoi(input: unknown): DoiNormalization {
  if (typeof input !== "string") return { ok: false, reason: "invalid-doi" };
  if (input.length > DOI_MAX_LENGTH) return { ok: false, reason: "oversized" };

  const trimmed = input.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > DOI_MAX_LENGTH ||
    /\s/gu.test(trimmed)
  ) {
    return { ok: false, reason: "invalid-doi" };
  }

  let candidate = trimmed;
  if (/^doi:/iu.test(candidate)) {
    candidate = candidate.slice(4);
  } else if (doiUrlPattern.test(candidate)) {
    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      return { ok: false, reason: "invalid-doi" };
    }
    if (
      url.protocol !== "https:" ||
      url.hostname.toLowerCase() !== "doi.org" ||
      url.username !== "" ||
      url.password !== "" ||
      url.port !== "" ||
      url.search !== "" ||
      url.hash !== ""
    ) {
      return { ok: false, reason: "invalid-doi" };
    }
    try {
      candidate = decodeURIComponent(url.pathname.slice(1));
    } catch {
      return { ok: false, reason: "invalid-doi" };
    }
  } else if (/^[a-z][a-z0-9+.-]*:/iu.test(candidate)) {
    // Reject every unsupported URI scheme, including http://doi.org/...
    return { ok: false, reason: "invalid-doi" };
  }

  const doi = candidate.toLowerCase();
  return doiPattern.test(doi)
    ? { ok: true, doi }
    : { ok: false, reason: "invalid-doi" };
}

export function canonicalDoiUrl(doi: string): string {
  return `https://doi.org/${encodeURIComponent(doi)}`;
}

export function invalidDoiResponse(): OpenAccessFinderApiResponse {
  return { state: "invalid-doi", errorCode: "invalid-doi" };
}
