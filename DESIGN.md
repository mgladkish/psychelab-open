---
version: alpha
name: PsycheLab Open
description: A student-built psychology methods workbench, with Hex-inspired editorial clarity.
colors:
  primary: "#7151a4"
  background: "#faf8f7"
  surface: "#ffffff"
  foreground: "#201b2c"
  muted: "#625d6b"
  border: "#ded9df"
  action: "#f7e8ec"
  dark-background: "#14141c"
  dark-surface: "#191922"
  dark-foreground: "#e4e6ec"
  dark-primary: "#f5c0c0"
typography:
  display:
    fontFamily: "IBM Plex Sans, Arial, sans-serif"
  body:
    fontFamily: "IBM Plex Sans, Segoe UI, sans-serif"
  mono:
    fontFamily: "IBM Plex Mono, JetBrains Mono, Consolas, monospace"
  serif:
    fontFamily: "Source Serif 4, Georgia, serif"
rounded:
  control: "0.15rem"
  panel: "0.35rem"
spacing:
  page-max: "80rem"
  reading-max: "48rem"
  section-gap: "3rem"
---

# PsycheLab design system

## Overview

The reference is https://hex.tech/, explicitly selected by the project owner on 16 September 2026. The second reference capture at 1440 × 1000 shows a narrow page frame, centered brand, thin serif italic over bold sans-serif type, grain and halftone dots, fine construction grids, blush double-framed actions, and three overlapping notebook windows. PsycheLab uses these concrete elements with its own content and functioning tools. Hex's branding and product screenshots are not reused.

The dark theme is matched to Hex's own dark product surface, measured on 18 September 2026 from the computed styles of https://app.hex.tech/login in Chromium (the public marketing site has no dark mode; the login page is Hex's canonical dark reference and the owner's chosen target). Measured values: page `#14141c`, card `#191922`, controls `#1f1f29`, hairline ring `rgb(66 66 90 / 80%)`, body text `#e4e6ec`, headings `#fbf9f9` at 700 weight with −2px tracking on 38px, muted text `#9ca3b4`, links/focus/primary action in blush `#f5c0c0`, vertical construction lines every 290px at `rgb(245 192 192 / 20%)`, and 13px corner registration marks on the card. PsycheLab keeps lavender only as a secondary tint so its identity survives; everything else follows the measurement. Hex's interface family is IBM Plex Sans, which is open-licence, so it is used directly rather than approximated.

Audience: psychology students and faculty inspecting a transparent teaching prototype. English and Greek are supported; Greek academic terminology still needs independent native review. The public homepage is editorial; learning tools are functional product surfaces. The signature is the inspect–revise–transfer lesson presented as a real workbench, not a decorative dashboard. No stock imagery or fabricated academic endorsements.

This decision supersedes the visual-only preservation language in docs/UI_DONOR_PARITY.md. Domain correctness, privacy, and existing research controls remain authoritative. The latest source audit favors refinement and evaluation of a focused tool.

## Token ownership and mapping

Model B: src/app/design-system.css is the canonical runtime token owner for the new shared theme, imported after the legacy layout CSS in src/app/layout.tsx. This document mirrors its intentional values. Legacy component geometries remain in globals.css and phase-3b.css; new durable theme values belong only in design-system.css.

| Document role          | Runtime variable                            | Consumer                        |
| ---------------------- | ------------------------------------------- | ------------------------------- |
| primary                | --periwinkle / --teal / --focus             | Links, selected controls, focus |
| background / surface   | --paper / --surface                         | Document, shared tool panels    |
| foreground / muted     | --ink / --ink-soft                          | Text and supplementary copy     |
| border                 | --line / --line-strong                      | Panels and controls             |
| action                 | --button-primary-bg / --button-primary-text | Main actions                    |
| display / body / mono  | --font-display / --font-body / --font-mono  | Headings, body, labels          |
| control / panel        | --radius-control / --radius-panel           | Inputs and panels               |
| page-max / reading-max | --content-width / --reading-width           | Shared route geometry           |

Dark overrides change semantic values rather than duplicating components. ThemeScript applies an explicit saved choice before paint, otherwise the system preference. ThemeToggle provides a labelled manual override. Browser verification covers both themes, including persistence across reload/navigation.

## Typography and layout

Typography is deterministic across devices: `src/app/fonts.ts` self-hosts IBM Plex Sans (400–700, normal and italic, Latin + Greek), IBM Plex Mono (400/500), JetBrains Mono (Greek subset, behind Plex Mono in the monospace stack because Plex Mono has no Greek glyphs) and Source Serif 4 (variable, normal and italic, Latin + Greek) through `next/font`. Files are fetched once at build time and served from the application origin, so `font-src 'self'` holds and no visitor device substitutes its own faces. The system families in the front matter are only the fallback if the build-time variables are absent. The desktop hero uses up to 5.7rem sans-serif and 1.19em serif italic. Product headings are smaller, 1.8–3rem. Technical captions use Consolas. Body copy stays readable, with 48rem reading width and an 80rem page. A 28px outer rule becomes 10px on narrow screens.

Homepage: centered introduction → a real lesson between evidence and analysis previews → three principles → illustrated task choices → research invitation → student origin → scope. The overlapping previews disappear at 800px while their destinations remain available in the task choices. The workbench becomes one column with a horizontal step list. The document owns scrolling. Tables retain their own overflow where necessary; long forms are not trapped in viewport-height containers. The directory uses continuous ruled rows; research proposals use comparable editorial sections.

## Colors, shapes, and depth

Pale neutral light surfaces, ink text, purple accents and blush actions follow the reference. Dark surfaces use Hex's measured navy-black with pale grey text and blush accents. Panels use single-pixel borders and 0.35rem corners, with square directory rows. Primary actions use a restrained double frame. A static SVG turbulence texture, masked 5px dot field, 28px construction grid and page-wide 290px vertical construction lines provide depth. The `.hex-corners` utility draws Hex's four 13px corner registration marks with background gradients on the homepage workbench, the preview notebooks and each tool hero. These are CSS-native decorations with no remote assets. Data and long-form surfaces remain opaque. The home mini-chart is explicitly an illustrative preview, not study results. Real graphical outputs retain textual explanations and table alternatives.

## Components and states

Shared tool-system.tsx owns tool identity, sections, examples, validation, action docks and findings. Existing domain components own their actual calculations and structured input state. FirstStudyLesson is a bounded three-step educational workflow. No answer is sent or saved. There is no automated grading of free prose.

Buttons use native semantics; hover changes border/material, focus is visible, disabled actions explain prerequisites, and busy state reserves geometry. Inputs keep labels, descriptions and first-error navigation. Native select geometry is intentional; browser keyboard and popup behavior is retained. Error, caution and success always include text, not color alone.

Scrollbar tokens apply globally through standard properties and WebKit fallbacks, including hover/active states. Forced colors uses system surfaces and borders. Motion uses a shared decelerating curve: an 850ms heading entrance, 950–1100ms staggered notebook entrances, 350ms lesson-stage transition and 150–250ms control feedback. Supported browsers reveal later sections with scroll progress; unsupported browsers display them normally. Reduced motion disables every transition, animation and smooth scroll. No looping animation, parallax, scroll interception, or motion-dependent content.

During the homepage lesson's independent transfer stage, `HomeProductStage` receives the stage from `FirstStudyLesson` and replaces both preview-notebook bodies with a neutral "Preview paused" notice, so no evidence or sensitivity hint sits beside the unassisted exercise; the previews return on finish or reset. Measurement Claims Clinic uses the shared lesson shell with three worked cases and an independent transfer case. Public research directions stay separate from recruitment. Topic selection precedes supervisor matching; neither faculty fit nor presumed attitudes toward AI constrain the shortlist.

## Content

Use concrete tasks and plain language. Say author-curated and independent academic review pending. Distinguish scientific sources, software verification and measured learning. The English IPIP example produces raw sums; do not claim synthetic-only/no personal scores globally. Greek administration remains unavailable pending rights/provenance/validity. Public education does not enroll a visitor in research.

## Verification

Run repository typecheck, lint, affected unit tests, build, the premium static audit and browser workflow checks. Compare home with at least one tool in both themes and locales at desktop and narrow widths. Browser observations and any limitations are recorded in design-qa.md. Static audit is not a WCAG certification.
