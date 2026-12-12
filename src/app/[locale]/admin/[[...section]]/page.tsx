import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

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
import { actorForPlatform } from "@/server/workspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

type AdminWorkspacePageProps = {
  params: Promise<{ locale: string; section?: string[] }>;
};

export default async function AdminWorkspacePage({
  params,
}: AdminWorkspacePageProps) {
  const { locale: requestedLocale, section } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  setRequestLocale(locale);

  const screen = resolveWorkspaceScreen("admin", section);
  if (screen === null) notFound();

  const identityResult = await loadCurrentStaffIdentity();
  if (identityResult.status === "unauthenticated") {
    const path = `/${locale}/admin${screen.slug === "" ? "" : `/${screen.slug}`}`;
    redirect(`/${locale}/staff/sign-in?returnTo=${encodeURIComponent(path)}`);
  }
  if (identityResult.status === "unavailable") {
    return <WorkspaceAccessPage locale={locale} kind="unavailable" />;
  }

  const actor = actorForPlatform(identityResult.identity);
  const decision = decideWorkspaceScreenAccess({
    actor,
    surface: "admin",
    screen,
    deliveredThroughPhase: 7,
  });
  if (!decision.allowed && decision.reason !== "future_phase") {
    return <WorkspaceAccessPage locale={locale} kind="denied" />;
  }

  const copy = workspaceCopy[locale];
  return (
    <WorkspaceShell
      locale={locale}
      surface="admin"
      screen={screen}
      displayName={identityResult.identity.session.displayName}
    >
      <WorkspaceState
        title={decision.allowed ? copy.adapterTitle : copy.futureTitle}
        body={decision.allowed ? copy.adapterBody : copy.futureBody}
      />
    </WorkspaceShell>
  );
}
