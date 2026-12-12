import { isPlatformRole, isTenantRole, type StaffRole } from "@/domain/access";

/**
 * Closed PostgreSQL service principals. Runtime code may only select from this set.
 * Local/CI may assume these via allow-listed SET LOCAL ROLE from the web login.
 * Staging/production must use separate credentials/pools for sensitive capabilities.
 */
export const foundationServicePrincipals = Object.freeze([
  "ai_admin_service",
  "ai_dashboard_service",
  "ai_gateway_service",
  "audit_writer_service",
  "education_service",
  "instrument_registry_authoring_service",
  "instrument_registry_publication_service",
  "instrument_registry_review_service",
  "instrument_registry_submission_service",
  "instrument_registry_technical_validation_service",
  "research_authoring_service",
  "research_backup_tombstone_service",
  "research_deletion_service",
  "research_execution_allocation_service",
  "research_execution_binding_service",
  "research_execution_completion_service",
  "research_execution_consent_service",
  "research_execution_ingestion_service",
  "research_execution_scoring_service",
  "research_execution_session_service",
  "research_export_delivery_service",
  "research_export_generator_service",
  "research_export_request_service",
  "research_export_review_service",
  "research_export_service",
  "research_preview_grant_service",
  "research_preview_service",
  "research_publication_authoring_service",
  "research_publication_projection_owner",
  "research_publication_public_service",
  "research_publication_publishing_service",
  "research_publication_review_service",
  "research_publication_service",
  "research_retention_service",
  "research_withdrawal_service",
] as const);

export type FoundationServicePrincipal =
  (typeof foundationServicePrincipals)[number];

const servicePrincipalSet: ReadonlySet<string> = new Set(
  foundationServicePrincipals,
);

/** Sensitive capabilities that must not be assumable from the ordinary web login in staging/production. */
export const sensitiveServiceCapabilityGroups = Object.freeze({
  formalExecution: Object.freeze([
    "research_execution_allocation_service",
    "research_execution_binding_service",
    "research_execution_completion_service",
    "research_execution_consent_service",
    "research_execution_ingestion_service",
    "research_execution_scoring_service",
    "research_execution_session_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  ingestion: Object.freeze([
    "research_execution_ingestion_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  scoring: Object.freeze([
    "research_execution_scoring_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  exports: Object.freeze([
    "research_export_delivery_service",
    "research_export_generator_service",
    "research_export_request_service",
    "research_export_review_service",
    "research_export_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  audit: Object.freeze([
    "audit_writer_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  deletion: Object.freeze([
    "research_deletion_service",
    "research_withdrawal_service",
    "research_backup_tombstone_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  retention: Object.freeze([
    "research_retention_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
  ai: Object.freeze([
    "ai_admin_service",
    "ai_dashboard_service",
    "ai_gateway_service",
  ] as const satisfies readonly FoundationServicePrincipal[]),
} as const);

export type DatabasePrincipalMode = "local_set_role" | "separate_credentials";

/** Ordinary web/authoring staff context — never selects a service principal. */
export type StaffDatabaseContext = Readonly<{
  kind: "staff";
  userId: string;
  organisationId?: string;
  staffRole?: StaffRole;
  deletionWorkflowId?: string;
}>;

/** Closed service principal for capability-scoped database work. */
export type ServiceDatabasePrincipal = Readonly<{
  kind: "service";
  principal: FoundationServicePrincipal;
  userId?: string;
  organisationId?: string;
  deletionWorkflowId?: string;
}>;

export type DatabaseActor = StaffDatabaseContext | ServiceDatabasePrincipal;

export function isFoundationServicePrincipal(
  value: string,
): value is FoundationServicePrincipal {
  return servicePrincipalSet.has(value);
}

export function assertFoundationServicePrincipal(
  value: string,
): FoundationServicePrincipal {
  if (!isFoundationServicePrincipal(value)) {
    throw new TypeError(
      "Database service principal must be chosen from the closed allow-list",
    );
  }
  return value;
}

export function staffDatabaseContext(
  input: Omit<StaffDatabaseContext, "kind">,
): StaffDatabaseContext {
  if (input.userId.trim().length === 0) {
    throw new TypeError("Staff database context requires a non-empty userId");
  }
  if (
    input.staffRole !== undefined &&
    !isTenantRole(input.staffRole) &&
    !isPlatformRole(input.staffRole)
  ) {
    throw new TypeError(
      "Staff database context role is not a closed StaffRole",
    );
  }
  return Object.freeze({ kind: "staff", ...input });
}

export function serviceDatabasePrincipal(
  input: Omit<ServiceDatabasePrincipal, "kind">,
): ServiceDatabasePrincipal {
  assertFoundationServicePrincipal(input.principal);
  return Object.freeze({ kind: "service", ...input });
}

/**
 * Local/CI only: principals the disposable web login is allowed to SET LOCAL ROLE into.
 * Staging/production must not rely on this membership for sensitive capabilities.
 */
export function localSetRoleAllowList(): readonly FoundationServicePrincipal[] {
  return foundationServicePrincipals;
}

export function resolveStaffApplicationRole(
  staffRole: StaffRole | undefined,
): string {
  return staffRole ?? "";
}
