import type { AuditEvent, SanitizedAuditEvent } from "./types";

/** Append is the only mutation exposed by the audit boundary. */
export interface AuditAppendPort {
  append(event: SanitizedAuditEvent): Promise<AuditEvent>;
}
