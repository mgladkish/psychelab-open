import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { MeasurementClaimsClinic } from "@/components/measurement-claims-clinic";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type PageProps = Readonly<{ params: Promise<{ locale: string }> }>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return localizedMetadata({
    locale,
    path: "/learn/measurement-claims-clinic",
    title:
      locale === "el"
        ? "Εργαστήριο ισχυρισμών μέτρησης | PsycheLab"
        : "Measurement Claims Clinic | PsycheLab",
    description:
      locale === "el"
        ? "Εξετάστε συνθετικούς ισχυρισμούς για συνέπεια, εγκυρότητα, σταθερότητα και γλωσσική ισοδυναμία, με μια τελική ανεξάρτητη άσκηση."
        : "Inspect synthetic claims about consistency, validity, stability, and language equivalence, then try an independent case.",
  });
}

export default async function MeasurementClaimsClinicPage({
  params,
}: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <MeasurementClaimsClinic locale={locale} />;
}
