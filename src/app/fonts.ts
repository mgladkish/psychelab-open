import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  JetBrains_Mono,
  Source_Serif_4,
} from "next/font/google";

/**
 * Deterministic, self-hosted typography.
 *
 * `next/font` downloads these open-licence families at build time and serves
 * them from the application origin, so every visitor sees the same faces
 * regardless of operating system and no runtime request leaves the site
 * (`font-src 'self'` in the CSP still holds).
 *
 * IBM Plex Sans is the family the Hex product interface renders in; it and
 * Source Serif 4 ship full Greek coverage. IBM Plex Mono has no Greek subset,
 * so JetBrains Mono (Greek included) sits behind it in the monospace stack and
 * supplies the Greek glyphs in technical labels, keeping them deterministic too.
 */
export const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext", "greek"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-plex-sans",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const monoGreek = JetBrains_Mono({
  subsets: ["greek"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono-greek",
});

export const sourceSerif = Source_Serif_4({
  subsets: ["latin", "latin-ext", "greek"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-source-serif",
});

export const fontVariableClassName = [
  plexSans.variable,
  plexMono.variable,
  monoGreek.variable,
  sourceSerif.variable,
].join(" ");
