import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { StaffSignInForm } from "@/components/workspace/staff-sign-in-form";
import { safeWorkspaceReturnPath } from "@/domain/workspace";
import { routing, type AppLocale } from "@/i18n/routing";

export const metadata: Metadata = {
  title: "Staff sign in | PsycheLab Open",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

const copy = {
  en: {
    eyebrow: "Invitation-only staff access",
    title: "Sign in to a governed workspace",
    introduction:
      "Researcher and administrator workspaces require an active verified staff account. Public sign-up is disabled.",
    boundaryTitle: "Production activation boundary",
    boundaryBody:
      "MFA, production identity provisioning, least-privilege database roles, and operational approval are required before real-study use. Failed access does not reveal account or tenant state.",
  },
  el: {
    eyebrow: "Πρόσβαση προσωπικού μόνο με πρόσκληση",
    title: "Σύνδεση σε ελεγχόμενο χώρο εργασίας",
    introduction:
      "Οι χώροι ερευνητών και διαχειριστών απαιτούν ενεργό και επαληθευμένο λογαριασμό προσωπικού. Η δημόσια εγγραφή είναι απενεργοποιημένη.",
    boundaryTitle: "Όριο ενεργοποίησης παραγωγής",
    boundaryBody:
      "Απαιτούνται MFA, παραγωγική παροχή ταυτότητας, ρόλοι βάσης δεδομένων ελάχιστου προνομίου και λειτουργική έγκριση πριν από πραγματική μελέτη. Η αποτυχημένη πρόσβαση δεν αποκαλύπτει κατάσταση λογαριασμού ή οργανισμού.",
  },
} as const;

type SignInPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ returnTo?: string | string[] }>;
};

export default async function StaffSignInPage({
  params,
  searchParams,
}: SignInPageProps) {
  const { locale: requestedLocale } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  setRequestLocale(locale);
  const query = await searchParams;
  const rawReturnTo =
    typeof query.returnTo === "string" ? query.returnTo : undefined;
  const returnTo = safeWorkspaceReturnPath(locale, rawReturnTo);
  const labels = copy[locale];

  return (
    <section className="staff-sign-in" aria-labelledby="staff-sign-in-title">
      <div className="staff-sign-in__copy">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h1 id="staff-sign-in-title">{labels.title}</h1>
        <p>{labels.introduction}</p>
        <aside aria-labelledby="staff-boundary-title">
          <h2 id="staff-boundary-title">{labels.boundaryTitle}</h2>
          <p>{labels.boundaryBody}</p>
        </aside>
      </div>
      <StaffSignInForm locale={locale} returnTo={returnTo} />
    </section>
  );
}
