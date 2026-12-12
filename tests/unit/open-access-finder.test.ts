import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import {
  canonicalDoiUrl,
  DOI_MAX_LENGTH,
  normalizeDoi,
  type OpenAccessProvider,
} from "@/domain/open-access-finder";
import { POST } from "@/app/api/open-access-finder/route";
import { publicRateLimiter } from "@/lib/rate-limit";
import {
  CrossrefProvider,
  OpenAlexProvider,
} from "@/server/open-access-finder";
import { lookupOpenAccess } from "@/server/open-access-finder";

const doi = "10.1234/example.doi";
const testOrigin = new URL(
  process.env["NEXT_PUBLIC_APP_URL"] ?? "http://localhost:3000",
).origin;

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function provider(
  id: "openalex" | "crossref",
  outcome: Awaited<ReturnType<OpenAccessProvider["lookup"]>>,
): OpenAccessProvider {
  return { id, lookup: vi.fn().mockResolvedValue(outcome) };
}

describe("Open Access Finder DOI boundary", () => {
  it("normalizes the three supported DOI forms to lowercase", () => {
    expect(normalizeDoi("10.5555/AbC.Def")).toEqual({
      ok: true,
      doi: "10.5555/abc.def",
    });
    expect(normalizeDoi("doi:10.5555/AbC.Def")).toEqual({
      ok: true,
      doi: "10.5555/abc.def",
    });
    expect(normalizeDoi("https://doi.org/10.5555/AbC.Def")).toEqual({
      ok: true,
      doi: "10.5555/abc.def",
    });
  });

  it("rejects arbitrary URLs, unsupported schemes, multiple values, and oversized input", () => {
    for (const value of [
      "https://evil.example/10.5555/abc",
      "http://doi.org/10.5555/abc",
      "ftp://doi.org/10.5555/abc",
      "10.5555/abc 10.5555/def",
      "not a doi",
      "10.5555/abc\n10.5555/def",
      "x".repeat(DOI_MAX_LENGTH + 1),
    ]) {
      expect(normalizeDoi(value).ok, value).toBe(false);
    }
  });

  it("constructs the canonical DOI URL without accepting a user hostname", () => {
    expect(canonicalDoiUrl(doi)).toBe("https://doi.org/10.1234%2Fexample.doi");
  });
});

describe("OpenAlex and Crossref provider adapters", () => {
  it("requests encoded DOI paths and only the required OpenAlex fields", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        doi: `https://doi.org/${doi}`,
        title: "A fixture article",
        publication_year: 2024,
        open_access: { is_oa: true, oa_status: "green" },
        best_oa_location: {
          landing_page_url: "https://repository.example/item/1",
          url_for_pdf: "https://repository.example/item/1/file.pdf",
          version: "acceptedVersion",
          license: "cc-by",
          source: { display_name: "Example Repository" },
        },
        primary_location: {
          landing_page_url: "https://publisher.example/article/1",
          is_oa: false,
        },
        is_retracted: false,
      }),
    );
    const result = await new OpenAlexProvider("openalex-secret", {
      fetchImplementation,
    }).lookup(doi);
    expect(result).toMatchObject({
      kind: "found",
      work: {
        title: "A fixture article",
        publicationYear: 2024,
        oaStatus: "green",
        bestOaLocation: {
          version: "accepted",
          host: "Example Repository",
          directPdfUrl: "https://repository.example/item/1/file.pdf",
          licence: "cc-by",
        },
      },
    });
    const calledUrl = fetchImplementation.mock.calls[0]?.[0];
    expect(String(calledUrl)).toContain(
      "https://api.openalex.org/works/https%3A%2F%2Fdoi.org%2F10.1234%2Fexample.doi",
    );
    expect(String(calledUrl)).toContain(
      "select=doi%2Ctitle%2Cpublication_year",
    );
    expect(fetchImplementation.mock.calls[0]?.[1]).toMatchObject({
      redirect: "error",
    });
  });

  it("uses Crossref as metadata fallback without parsing abstracts", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        message: {
          DOI: doi.toUpperCase(),
          title: ["Crossref fixture"],
          published: { "date-parts": [[2022]] },
          URL: `https://publisher.example/${doi}`,
          abstract: "This must never be exposed.",
        },
      }),
    );
    const openAlex = provider("openalex", {
      kind: "unavailable",
      reason: "not-configured",
    });
    const result = await lookupOpenAccess(doi, [
      openAlex,
      new CrossrefProvider("reader@example.org", { fetchImplementation }),
    ]);
    expect(result).toMatchObject({
      kind: "result",
      result: {
        state: "publisher-page-found",
        title: "Crossref fixture",
        publicationYear: 2022,
      },
    });
    expect(JSON.stringify(result)).not.toContain("This must never be exposed");
    const crossrefUrl = new URL(String(fetchImplementation.mock.calls[0]?.[0]));
    expect(crossrefUrl.searchParams.has("select")).toBe(false);
    expect(crossrefUrl.searchParams.get("mailto")).toBe("reader@example.org");
    expect(result).toMatchObject({
      result: {
        providerChecks: [
          { provider: "openalex", status: "not-configured" },
          { provider: "crossref", status: "found" },
        ],
      },
    });
  });

  it("fails closed when OpenAlex data is malformed or has unsafe links", async () => {
    const malformedFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        response({ doi: "10.9999/not-the-requested-doi", abstract: "secret" }),
      );
    const malformed = new OpenAlexProvider("key", {
      fetchImplementation: malformedFetch,
    });
    const noRecord = provider("crossref", { kind: "not-found" });
    await expect(
      lookupOpenAccess(doi, [malformed, noRecord]),
    ).resolves.toMatchObject({
      result: { state: "provider-unavailable" },
    });

    const unsafeFetch = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        doi: `https://doi.org/${doi}`,
        best_oa_location: {
          landing_page_url: "javascript:alert(1)",
          url_for_pdf: "https://safe.example/file.pdf",
        },
        primary_location: { landing_page_url: "data:text/html,unsafe" },
      }),
    );
    const unsafe = await lookupOpenAccess(doi, [
      new OpenAlexProvider("key", { fetchImplementation: unsafeFetch }),
      provider("crossref", { kind: "not-found" }),
    ]);
    expect(unsafe).toMatchObject({
      result: {
        state: "provider-unavailable",
        publisherUrl: canonicalDoiUrl(doi),
      },
    });
    expect(JSON.stringify(unsafe)).not.toContain("javascript:");
  });

  it("returns the truthful result states and propagates retraction warnings", async () => {
    const openCopy = await lookupOpenAccess(doi, [
      provider("openalex", {
        kind: "found",
        work: {
          doi,
          title: "Retracted fixture",
          bestOaLocation: {
            version: "published",
            host: "Example Host",
            landingPageUrl: "https://example.org/landing",
            isOpenAccess: true,
          },
          retracted: true,
        },
      }),
    ]);
    expect(openCopy).toMatchObject({
      result: { state: "open-copy-found", retracted: true },
    });

    const publisherOnly = await lookupOpenAccess(doi, [
      provider("openalex", {
        kind: "found",
        work: {
          doi,
          publisherUrl: "https://publisher.example/article",
        },
      }),
    ]);
    expect(publisherOnly).toMatchObject({
      result: { state: "publisher-page-found" },
    });

    const noRoute = await lookupOpenAccess(doi, [
      provider("openalex", { kind: "found", work: { doi } }),
    ]);
    expect(noRoute).toMatchObject({
      result: { state: "no-open-route-reported" },
    });

    const notFound = await lookupOpenAccess(doi, [
      provider("openalex", { kind: "not-found" }),
      provider("crossref", { kind: "not-found" }),
    ]);
    expect(notFound).toMatchObject({ result: { state: "work-not-found" } });

    const unavailable = await lookupOpenAccess(doi, [
      provider("openalex", { kind: "unavailable", reason: "timeout" }),
      provider("crossref", { kind: "unavailable", reason: "network" }),
    ]);
    expect(unavailable).toMatchObject({
      result: { state: "provider-unavailable" },
    });
  });

  it("maps a real timeout to provider-unavailable without exposing provider data", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    const result = await new OpenAlexProvider("top-secret", {
      fetchImplementation,
      timeoutMs: 1,
    }).lookup(doi);
    expect(result).toEqual({ kind: "unavailable", reason: "timeout" });
    expect(JSON.stringify(result)).not.toContain("top-secret");
  });

  it("does not call OpenAlex when its key is absent", async () => {
    const fetchImplementation = vi.fn<typeof fetch>();
    await expect(
      new OpenAlexProvider(undefined, { fetchImplementation }).lookup(doi),
    ).resolves.toEqual({ kind: "unavailable", reason: "not-configured" });
    expect(fetchImplementation).not.toHaveBeenCalled();
  });
});

describe("bounded endpoint controls", () => {
  it("accepts the request URL origin for a same-origin deployment alias", async () => {
    publicRateLimiter.clear();
    const deploymentOrigin = "https://psychelab-open.vercel.app";
    const response = await POST(
      new Request(`${deploymentOrigin}/api/open-access-finder`, {
        method: "POST",
        headers: {
          origin: deploymentOrigin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ doi: "not-a-doi" }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      state: "invalid-doi",
      errorCode: "invalid-doi",
    });
  });

  it("rejects invalid DOI input before any provider can be called", async () => {
    const request = new Request(`${testOrigin}/api/open-access-finder`, {
      method: "POST",
      headers: {
        origin: testOrigin,
        "content-type": "application/json",
      },
      body: JSON.stringify({ doi: "https://evil.example/file" }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      state: "invalid-doi",
      errorCode: "invalid-doi",
    });
  });

  it("enforces the public rate limit without persistence or analytics", async () => {
    publicRateLimiter.clear();
    const makeRequest = () =>
      new Request(`${testOrigin}/api/open-access-finder`, {
        method: "POST",
        headers: {
          origin: testOrigin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ doi: "not-a-doi" }),
      });
    for (let index = 0; index < 20; index += 1) {
      expect((await POST(makeRequest())).status).toBe(400);
    }
    const limited = await POST(makeRequest());
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");

    const source = readFileSync(
      "src/app/api/open-access-finder/route.ts",
      "utf8",
    );
    expect(source).not.toMatch(
      /localStorage|sessionStorage|analytics|database/iu,
    );
    expect(source).not.toContain("doiInput");
  });
});
