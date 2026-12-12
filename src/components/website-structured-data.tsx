import { publicApplicationOrigin } from "@/config/public-application-origin";
import type { AppLocale } from "@/i18n/routing";

const descriptions = {
  en: "A bilingual foundation for public psychology education and separately governed, opt-in research.",
  el: "Δίγλωσση θεμελίωση για δημόσια εκπαίδευση ψυχολογίας και χωριστά διακυβερνώμενη, προαιρετική έρευνα.",
} as const;

/** Escapes characters that could terminate a script element in HTML. */
export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

export function WebsiteStructuredData({ locale }: { locale: AppLocale }) {
  const origin = publicApplicationOrigin();
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PsycheLab Open",
    url: `${origin}/${locale}`,
    inLanguage: locale === "el" ? "el" : "en",
    description: descriptions[locale],
  };

  return (
    <script
      id="website-structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }}
    />
  );
}
