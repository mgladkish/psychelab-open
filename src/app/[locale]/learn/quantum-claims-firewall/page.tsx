import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { QuantumClaimsFirewall } from "@/components/quantum-claims-firewall";
import { getPageCopy } from "@/domain/quantum-claims-firewall";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type QuantumClaimsFirewallPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: QuantumClaimsFirewallPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getPageCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/quantum-claims-firewall",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function QuantumClaimsFirewallPage({
  params,
}: QuantumClaimsFirewallPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const tDirectory = await getTranslations({
    locale,
    namespace: "Modules.directory",
  });
  const moduleMeta = getSiteModules(locale as AppLocale, {
    researchDesign: tDirectory("researchToolLink"),
    demonstration: tDirectory("openModule"),
  }).find(({ id }) => id === "quantum-claims-firewall");
  if (!moduleMeta)
    throw new Error(
      "Quantum Claims Firewall is missing from the production module directory",
    );

  return (
    <QuantumClaimsFirewall
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
