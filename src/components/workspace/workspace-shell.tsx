import type { ReactNode } from "react";

import type {
  WorkspaceScreenDefinition,
  WorkspaceSurface,
} from "@/domain/workspace";
import { workspaceScreenRegistry } from "@/domain/workspace";
import type { AppLocale } from "@/i18n/routing";
import type { StaffOrganisationMembership } from "@/server/workspace";
import { workspaceCopy } from "./workspace-copy";

type WorkspaceShellProps = {
  locale: AppLocale;
  surface: WorkspaceSurface;
  screen: WorkspaceScreenDefinition;
  displayName: string;
  organisation?: StaffOrganisationMembership;
  children?: ReactNode;
};

function workspaceHref(
  locale: AppLocale,
  surface: WorkspaceSurface,
  slug: string,
  organisationId?: string,
): string {
  const root = surface === "researcher" ? "workspace" : "admin";
  const path = `/${locale}/${root}${slug === "" ? "" : `/${slug}`}`;
  return organisationId === undefined
    ? path
    : `${path}?organisation=${encodeURIComponent(organisationId)}`;
}

export function WorkspaceShell({
  locale,
  surface,
  screen,
  displayName,
  organisation,
  children,
}: WorkspaceShellProps) {
  const copy = workspaceCopy[locale];
  const screenCopy = copy.screens[screen.key];
  const organisationName =
    organisation === undefined
      ? null
      : locale === "el"
        ? organisation.organisationNameEl
        : organisation.organisationNameEn;

  return (
    <div className="workspace">
      <header className="workspace__header">
        <div>
          <p className="eyebrow">{copy.surface[surface].eyebrow}</p>
          <h1>{copy.surface[surface].title}</h1>
          <p className="workspace__privacy-status">{copy.protectedStatus}</p>
        </div>
        <dl className="workspace__identity">
          <div>
            <dt>{copy.signedInAs}</dt>
            <dd>{displayName}</dd>
          </div>
          {organisationName === null || organisation === undefined ? null : (
            <>
              <div>
                <dt>{copy.organisation}</dt>
                <dd>{organisationName}</dd>
              </div>
              <div>
                <dt>{copy.role}</dt>
                <dd>{organisation.role}</dd>
              </div>
            </>
          )}
        </dl>
      </header>

      <div className="workspace__layout">
        <nav className="workspace__navigation" aria-label={copy.navigation}>
          <ul>
            {workspaceScreenRegistry[surface].map((item) => (
              <li key={item.key}>
                <a
                  href={workspaceHref(
                    locale,
                    surface,
                    item.slug,
                    organisation?.organisationId,
                  )}
                  aria-current={item.key === screen.key ? "page" : undefined}
                >
                  {copy.screens[item.key].title}
                  {item.deliveryPhase > 6 ? (
                    <span aria-label={locale === "el" ? "Φάση 7" : "Phase 7"}>
                      P7
                    </span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section className="workspace__screen" aria-labelledby="screen-title">
          <p className="workspace__screen-number" aria-hidden="true">
            {String(
              workspaceScreenRegistry[surface].findIndex(
                (item) => item.key === screen.key,
              ) + 1,
            ).padStart(2, "0")}
          </p>
          <h2 id="screen-title">{screenCopy.title}</h2>
          <p className="workspace__screen-description">
            {screenCopy.description}
          </p>
          {children ?? (
            <WorkspaceState title={copy.adapterTitle} body={copy.adapterBody} />
          )}
        </section>
      </div>
    </div>
  );
}

export function WorkspaceState({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="workspace-state" role="status">
      <span aria-hidden="true">—</span>
      <div>
        <h3>{title}</h3>
        <p>{body}</p>
        {children}
      </div>
    </div>
  );
}

export function WorkspaceAccessPage({
  locale,
  kind,
}: {
  locale: AppLocale;
  kind: "denied" | "unavailable";
}) {
  const copy = workspaceCopy[locale];
  const title = kind === "denied" ? copy.deniedTitle : copy.unavailableTitle;
  const body = kind === "denied" ? copy.deniedBody : copy.unavailableBody;
  return (
    <section className="workspace-access" aria-labelledby="access-title">
      <p className="eyebrow">{copy.protectedStatus}</p>
      <h1 id="access-title">{title}</h1>
      <p>{body}</p>
      <div className="text-links">
        <a href={`/${locale}/staff/sign-in`}>{copy.signIn}</a>
        <a href={`/${locale}`}>{copy.returnHome}</a>
      </div>
    </section>
  );
}
