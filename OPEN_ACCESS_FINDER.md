# Open Access Finder

Status: active public MVP; DOI lookup only.

Routes:

- `/en/learn/open-access-finder`
- `/el/learn/open-access-finder`

The page is publicly reachable and deliberately `noindex` until a separate
publication review. It is listed in the public module directory for both
locales, but it is not one of the three synthetic activity manifests in
`src/modules/manifest.ts`; it is a network-backed discovery aid with a
separate typed provider boundary.

## Purpose and boundary

The finder helps students locate provider-reported routes to scholarly works.
It accepts one DOI and may report a repository landing page, a publisher page,
or no route reported by the connected providers. A provider record is a
discovery aid, not a legal guarantee, copyright determination, exhaustive web
search, or promise of permanent access. Records can be incomplete, stale, or
wrong.

The MVP does not bypass paywalls, scrape publisher pages, proxy or download
PDFs, determine copyright ownership, recommend pirate repositories, accept
arbitrary URLs, require an account, store searches, use browser storage,
send analytics containing the DOI, or make AI calls. It does not claim that a
lawful copy does not exist everywhere.

## Provider architecture

`src/domain/open-access-finder/doi.ts` owns the strict input boundary and
canonical lowercase DOI value. `src/server/open-access-finder/providers.ts`
contains two typed adapters:

- OpenAlex is the open-access-location provider. The request selects only DOI,
  title, publication year, open-access status, best/primary location, and the
  retraction flag.
- Crossref is metadata fallback/supplement. The singleton `/works/{doi}` route
  rejects the `select` parameter. Its response is byte-bounded; only DOI, title,
  publication/issued dates and publisher URL are parsed for display. Abstracts
  and other upstream fields are not exposed.

The service composes metadata without adding another provider. It constructs
provider URLs internally from the normalized DOI, URL-encodes the path, uses a
fixed host allowlist, rejects redirects, applies a short timeout and bounded
response reader, and fails closed when returned data or links are malformed.

## Result states

The endpoint returns one of:

1. `open-copy-found` — OpenAlex reported a best OA location. The UI shows the
   available title, DOI, year, OA status, version, host, licence, landing page,
   and an explicitly supplied direct PDF link when present.
2. `publisher-page-found` — a provider reported a safe publisher landing page,
   but no best OA location was reported.
3. `no-open-route-reported` — the connected providers did not report an OA
   location. This does not claim that no lawful copy exists.
4. `work-not-found` — the connected providers returned not-found responses.
5. `provider-unavailable` — a configured provider timed out, failed, or returned
   malformed data; no access conclusion is drawn.
6. `invalid-doi` — the request did not contain exactly one supported DOI.

Retraction warnings are displayed only when the provider reports retraction.
The UI avoids labels such as “safe”, “legal”, “verified”, and “free forever”.

## Privacy and operations

The browser calls `POST /api/open-access-finder` with a bounded JSON body. The
endpoint has same-origin checks, a shared quota adapter in deployed modes,
no search persistence, and private no-store response headers. It returns no secrets or
raw upstream error bodies. Logs contain only a correlation ID, provider outcome
class, and timing; they do not contain the DOI.

Development/test use an in-memory sliding window with idle-key expiry. Deployed
`public-demo`, `staging` and `production` use a Redis REST sliding-window adapter
with one atomic operation, the store's clock and expiring opaque client keys.
The store receives counters/timestamps and HMAC keys, not raw IP addresses or
DOIs. Missing configuration, an absent/malformed trusted edge header or store
failure returns 503; exhausted quota returns 429 with `Retry-After`. The page
keeps a canonical DOI link available when lookup fails.

Provider results distinguish metadata found, no record, not configured, timeout,
connection failure, upstream quota, authentication and malformed response. These
are bounded diagnostic categories, not raw upstream errors or access guarantees.

## Configuration

Provider variables are server-only:

- `OPENALEX_API_KEY` — optional in local/test environments; without it,
  OpenAlex is reported as not configured and Crossref may still provide fallback
  metadata.
- `CROSSREF_MAILTO` — optional polite-pool contact address for Crossref.

Leaving both unconfigured does not expose a secret; the endpoint fails closed
to a provider-unavailable result if no provider can answer.

Deployed lookup also requires `DOI_RATE_LIMIT_REDIS_URL` (HTTPS Redis REST
endpoint), `DOI_RATE_LIMIT_REDIS_TOKEN`, a non-default 32-character-or-longer
`BETTER_AUTH_SECRET` for opaque quota keys, `AUTH_CLIENT_IP_HEADER` and
`AUTH_TRUSTED_PROXY_CIDRS`. The reverse proxy must strip client-supplied copies
and set the single-value header itself; the origin must not be reachable around
that proxy. A generic `x-forwarded-for` chain is deliberately rejected. Keep
the Redis token in the deployment's secret manager and restrict it to the
intended quota store. Configuring an adapter is not evidence that this edge
contract or multiple-instance quota behavior has been verified.

## Synthetic demonstrations

The five page fixtures are local, fictional provider fixtures: an accepted
repository manuscript, an open published publisher page, no OA location,
retracted work with an OA copy, and provider timeout/unavailable. Loading one
does not perform a live request and does not assert that its example host
exists.
