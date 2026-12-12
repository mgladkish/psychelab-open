import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

import { ResearchIntegrityReview } from "@/components/research-integrity-review";
import {
  WorkspaceAccessPage,
  WorkspaceShell,
  WorkspaceState,
} from "@/components/workspace/workspace-shell";
import { workspaceCopy } from "@/components/workspace/workspace-copy";
import {
  decideWorkspaceScreenAccess,
  resolveWorkspaceScreen,
} from "@/domain/workspace";
import { routing, type AppLocale } from "@/i18n/routing";
import { loadCurrentStaffIdentity } from "@/server/workspace/application-identity";
import { actorForMembership, isTenantWorkspaceRole } from "@/server/workspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

type ResearcherWorkspacePageProps = {
  params: Promise<{ locale: string; section?: string[] }>;
  searchParams: Promise<{ organisation?: string | string[] }>;
};

export default async function ResearcherWorkspacePage({
  params,
  searchParams,
}: ResearcherWorkspacePageProps) {
  const { locale: requestedLocale, section } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  setRequestLocale(locale);

  const screen = resolveWorkspaceScreen("researcher", section);
  if (screen === null) notFound();

  const identityResult = await loadCurrentStaffIdentity();
  if (identityResult.status === "unauthenticated") {
    const path = `/${locale}/workspace${screen.slug === "" ? "" : `/${screen.slug}`}`;
    redirect(`/${locale}/staff/sign-in?returnTo=${encodeURIComponent(path)}`);
  }
  if (identityResult.status === "unavailable") {
    return <WorkspaceAccessPage locale={locale} kind="unavailable" />;
  }

  const activeMemberships = identityResult.identity.memberships.filter(
    (item) => item.status === "active" && isTenantWorkspaceRole(item.role),
  );
  const query = await searchParams;
  const requestedOrganisation =
    typeof query.organisation === "string" ? query.organisation : undefined;
  const selected =
    requestedOrganisation === undefined
      ? activeMemberships.length === 1
        ? activeMemberships[0]
        : undefined
      : activeMemberships.find(
          (item) => item.organisationId === requestedOrganisation,
        );

  if (selected === undefined && activeMemberships.length > 1) {
    const copy = workspaceCopy[locale];
    return (
      <section className="workspace-access" aria-labelledby="membership-title">
        <p className="eyebrow">{copy.protectedStatus}</p>
        <h1 id="membership-title">{copy.membershipTitle}</h1>
        <p>{copy.membershipBody}</p>
        <ul className="workspace-memberships">
          {activeMemberships.map((item) => (
            <li key={item.organisationId}>
              <strong>
                {locale === "el"
                  ? item.organisationNameEl
                  : item.organisationNameEn}
              </strong>
              <span>{item.role}</span>
              <a
                className="button button--secondary"
                href={`/${locale}/workspace${screen.slug === "" ? "" : `/${screen.slug}`}?organisation=${encodeURIComponent(item.organisationId)}`}
              >
                {copy.chooseOrganisation}
              </a>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (selected === undefined) {
    return <WorkspaceAccessPage locale={locale} kind="denied" />;
  }

  const actor = actorForMembership(identityResult.identity, selected);
  const decision = decideWorkspaceScreenAccess({
    actor,
    surface: "researcher",
    screen,
    organisationId: selected.organisationId,
    deliveredThroughPhase: 7,
  });
  if (!decision.allowed && decision.reason !== "future_phase") {
    return <WorkspaceAccessPage locale={locale} kind="denied" />;
  }

  const copy = workspaceCopy[locale];
  return (
    <WorkspaceShell
      locale={locale}
      surface="researcher"
      screen={screen}
      displayName={identityResult.identity.session.displayName}
      organisation={selected}
    >
      {decision.allowed && screen.key === "researchIntegrityReview" ? (
        <ResearchIntegrityReview locale={locale} />
      ) : (
        <WorkspaceState
          title={decision.allowed ? copy.adapterTitle : copy.futureTitle}
          body={decision.allowed ? copy.adapterBody : copy.futureBody}
        />
      )}
    </WorkspaceShell>
  );
}
