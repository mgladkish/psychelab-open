# Quantum Claims Firewall

Quantum Claims Firewall is a proposed public, bilingual, browser-local learning
module at:

- `/en/learn/quantum-claims-firewall`
- `/el/learn/quantum-claims-firewall`

It teaches readers to distinguish a scientific term from the inference made with
it. It does not decide whether a popular claim is true or false, settle quantum
foundations, select an interpretation of quantum mechanics, explain
consciousness, resolve metaphysics, certify expertise, evaluate a publication,
or judge a person or belief.

## Product boundary

The initial release uses a finite set of fictionalized popular-claim patterns.
Users select one reviewed example; they cannot submit free text, URLs, files,
personal data, participant data, or a real person's statement. The interface
returns only deterministic, versioned educational content.

Each example contains stable IDs for:

- the fictionalized claim pattern;
- the scientific term or domain being invoked;
- one or more reasoning-problem categories;
- a bounded explanation of the problem;
- evidence that would be needed to support the additional inference;
- conclusions the example cannot establish;
- source anchors used to constrain terminology.

There is no numerical score, risk score, ranking, truth label, misinformation
badge, scientific-consensus badge, publication verdict, or recommendation.

## Reasoning-problem categories

The release distinguishes these categories without treating them as a complete
philosophy-of-science taxonomy:

1. **Category error** — treating a concept from one explanatory category as if
   it directly answered a different kind of question.
2. **Inference leap** — moving from an observation or theory to a substantially
   stronger conclusion without the intermediate evidence.
3. **Terminology misuse** — using a technical term in a way that does not match
   the bounded scientific meaning relevant to the example.
4. **Domain or scale mismatch** — transferring a result between physical,
   biological, cognitive, or social scales without a demonstrated bridge.
5. **Analogy presented as mechanism** — treating a metaphor or formal
   resemblance as evidence for a causal mechanism.
6. **Evidence overreach** — treating possibility, compatibility, one model, or
   one domain-specific effect as proof of a broader claim.

A single example may trigger more than one category. Category assignment is a
fixed content decision, not an automated semantic analysis.

## Initial examples

The initial English and Greek content uses the same IDs and order:

- `conscious-observer-creates-reality` — distinguishes measurement,
  decoherence, interpretation, and conscious awareness;
- `entanglement-enables-telepathy` — distinguishes nonclassical correlation
  from a controllable communication channel and from a brain mechanism;
- `quantum-biology-proves-consciousness` — distinguishes evidence for bounded
  quantum effects in some biological systems from evidence about
  consciousness;
- `uncertainty-enables-intention` — distinguishes a formal uncertainty relation
  from unrestricted outcomes or intention-driven control;
- `superposition-explains-decisions` — distinguishes a useful analogy from a
  demonstrated physical mechanism in human decision making;
- `quantum-theory-proves-soul` — distinguishes physical theory, empirical
  evidence, and metaphysical or theological conclusions.

The examples are not attributed quotations. They are synthetic teaching
patterns and must be labelled as such.

## Source policy

Sources constrain terminology and the stated limits of inference. Their
presence is not a validity certificate, consensus badge, or claim that the
source endorses the interface's examples. The module may cite only reviewed
bibliographic records included in the domain model. It performs no live source
lookup.

Initial source anchors:

- Maximilian Schlosshauer, “Decoherence, the measurement problem, and
  interpretations of quantum mechanics,” _Reviews of Modern Physics_ 76 (2005),
  DOI `10.1103/RevModPhys.76.1267` — used to keep decoherence, measurement, and
  interpretation distinct; the review explicitly treats foundational
  implications as contested.
- Ryszard Horodecki et al., “Quantum entanglement,” _Reviews of Modern Physics_
  81 (2009), DOI `10.1103/RevModPhys.81.865` — used for the bounded description
  of entanglement as nonclassical correlations and an information resource.
- Christoph Simon, Vladimír Bužek, and Nicolas Gisin, “No-Signaling Condition
  and Quantum Dynamics,” _Physical Review Letters_ 87 (2001), DOI
  `10.1103/PhysRevLett.87.170405` — used for the no-superluminal-signalling
  boundary.
- Neill Lambert et al., “Quantum biology,” _Nature Physics_ 9 (2013), DOI
  `10.1038/nphys2474` — used to distinguish bounded evidence and debate about
  functional quantum effects in biological systems from claims about
  consciousness.
- Max Tegmark, “Importance of quantum decoherence in brain processes,”
  _Physical Review E_ 61 (2000), DOI `10.1103/PhysRevE.61.4194` — treated as one
  influential feasibility calculation, not a universal proof.
- Matthew P. A. Fisher, “Quantum cognition: The possibility of processing with
  nuclear spins in the brain,” _Annals of Physics_ 362 (2015), DOI
  `10.1016/j.aop.2015.08.020` — treated as an explicitly proposed mechanism and
  experimental programme, not established evidence for quantum consciousness.

New sources require a reviewed content change. Popular-media articles, social
posts, marketing claims, unattributed quotations, and user-submitted links are
not source anchors for the initial release.

## Bilingual terminology

English and Greek are renderings of the same stable content model. Greek copy
must preserve distinctions among:

- measurement (`μέτρηση`), observation (`παρατήρηση`), and conscious awareness
  (`συνειδητή επίγνωση`);
- entanglement (`κβαντική διεμπλοκή`) and signalling/communication
  (`σηματοδότηση` / `επικοινωνία`);
- decoherence (`αποσυνοχή`), superposition (`υπέρθεση`), and uncertainty
  (`αβεβαιότητα`);
- empirical evidence (`εμπειρικά τεκμήρια`), model or proposal (`μοντέλο` /
  `πρόταση`), and metaphysical conclusion (`μεταφυσικό συμπέρασμα`).

Translation parity proves only ID and structure parity. It does not certify that
a term is universally preferred across Greek scientific communities.

## Privacy and technical behavior

The module has no form submission, network request, API route, AI call, cookie,
local storage, session storage, analytics payload containing a selection,
database write, account, upload, or server persistence. Current selection exists
only in React state and disappears when the page is closed or reloaded.

## Accessibility

- Every selectable example is available through a labelled native control.
- Changing the reviewed example moves focus to the updated result heading after
  an explicit interaction.
- Reasoning categories are expressed in text, not colour alone.
- Source records are readable text rather than icon-only references.
- English and Greek routes expose equivalent heading order, landmarks, result
  structure, and keyboard behavior.
- Mobile layouts must not require horizontal scrolling at 320 CSS pixels.

## Route and publication behavior

The exact route is registered as `public_noindex` in the fail-closed route
inventory and publication policy. It is included in the Public Learning module
directory but excluded from the sitemap until a separate publication decision
changes that boundary.

`PRODUCT_BACKLOG.md` and `RESEARCH_AGENDA.md` remain `proposed` on canonical
`main` until the implementation pull request is reviewed and merged. The merge
may promote the item to `active` only with the decision, implementation, tests,
and exact-head evidence in the same reviewed slice.

## Validation

Required evidence includes:

- stable and unique IDs;
- English/Greek structural parity;
- deterministic example evaluation and category ordering;
- explicit non-claims and absence of scores or verdicts;
- route-inventory, publication-policy, and site-directory integration;
- unit tests for each reasoning category and source mapping;
- Chromium tests for both locales, keyboard focus, example switching, and
  responsive behavior;
- accessibility checks and production build evidence;
- exact-head CI before merge.
