# Research Design Adversary

The Research Design Adversary is a public-education feature at `/en/tools/research-design-adversary` and `/el/tools/research-design-adversary`. Its supported public scope is early-stage quantitative observational and experimental study designs in English and Greek.

It accepts a bounded description of an early study idea and evaluates it with structured facts plus explanatory text in a typed, deterministic rule engine in `src/domain/research-design-adversary`. The first pass shows seven essential inputs, with conditional causal and within-person plan prompts. Additional inputs remain in optional disclosures. Results begin with up to three concerns ordered by severity; the full category-based audit trail and copyable summary expand on demand.

Each finding includes a stable rule ID, severity, the fields actually read by its decision branch, an explanation, a next question, an uncertainty note, and methods references. Input links return focus to the relevant field and open its section when needed. Source references motivate the educational questions; they do not validate the rule implementation or establish learning effectiveness. Independent academic review remains pending. Zero findings means only that the selected rules did not trigger on the supplied information.

The order/carryover plan uses an authoritative Yes / No / Not yet decided selection, with separate explanatory text. A legacy text-only negative remains a warning; arbitrary nonempty prose no longer clears an undecided plan. Remaining free-text absence detection recognizes explicit missing-plan, missing-strategy and uncertainty phrases, including standalone English “no” and Greek “όχι”, with case and accent normalization. Negation inside quantified statements such as “No fewer than 200 participants” is not reclassified as an absent plan. This is a bounded language heuristic, not semantic analysis.

The current version excludes qualitative studies, mixed-method studies, evidence syntheses, purely theoretical work, clinical protocols, and comprehensive psychometric validation programmes. Those areas remain deferred; this correction cycle does not add support for them.

The feature is an educational adversarial checklist. It does not grade a proposal, produce a score, approve a study, certify validity or power, determine ethics or legality, assess a person, provide clinical or statistical advice, reproduce instrument items, or replace scientific, ethics, privacy, legal, licensing, translation, accessibility, or supervisory review. Findings are intentionally incomplete and should be treated as prompts for human reasoning.

The three examples are fictional fixtures: a weak causal online survey, a repeated-measures experiment with dependence and order problems, and a stronger preregistered experiment with a few realistic limitations. They are not evidence, protocols, or study invitations.

Privacy and governance safeguards:

- The form is rendered as plain text controls with bounded field lengths; React escapes entered values and no rich HTML is accepted.
- Drafts and results stay in current browser page state. There is no server action, API route, account, cookie, analytics event, upload, email collection, or server-side persistence.
- Reset clears the current draft, findings, and status. Browser back-forward caching may temporarily restore local page memory; reset or close the page on shared devices.
- The feature does not call AI or any external model provider. The existing AI and formal research services are unchanged.
- The local copy/print summary is generated in the browser and may be copied out by the user; PsycheLab Open cannot recall text once it leaves the page.

The route is public but noindex under the repository's fail-closed publication policy. It is not included in the reviewed sitemap allow-list because automated rule coverage is not scientific review.
