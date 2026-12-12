import type { AuditAppendPort } from "./port";
import type { AuditEvent, SanitizedAuditEvent } from "./types";

export interface InMemoryAuditAppendPortOptions {
  readonly generateId?: () => string;
}

function defaultIdFactory(): string {
  return globalThis.crypto.randomUUID();
}

/** Test implementation that preserves insertion order and exposes no update/delete API. */
export class InMemoryAuditAppendPort implements AuditAppendPort {
  readonly #events: AuditEvent[] = [];
  readonly #ids = new Set<string>();
  readonly #generateId: () => string;

  constructor(options: InMemoryAuditAppendPortOptions = {}) {
    this.#generateId = options.generateId ?? defaultIdFactory;
  }

  async append(event: SanitizedAuditEvent): Promise<AuditEvent> {
    const id = this.#generateId();
    if (id.trim().length === 0 || this.#ids.has(id)) {
      throw new Error("Audit event identifiers must be unique and non-empty");
    }

    const stored = Object.freeze({ ...event, id });
    this.#ids.add(id);
    this.#events.push(stored);
    return stored;
  }

  snapshot(): readonly AuditEvent[] {
    return Object.freeze([...this.#events]);
  }
}
