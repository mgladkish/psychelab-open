CREATE SEQUENCE "audit"."audit_event_chain_order_seq" AS bigint;--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ADD COLUMN "chain_order" bigint;--> statement-breakpoint
ALTER TABLE "audit"."audit_event" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'audit_event_reject_mutation'
      AND tgrelid = 'audit.audit_event'::regclass
  ) THEN
    ALTER TABLE "audit"."audit_event" DISABLE TRIGGER "audit_event_reject_mutation";
  END IF;
END
$$;--> statement-breakpoint
WITH RECURSIVE existing_chain(id, event_hash, chain_order) AS (
  SELECT id, event_hash, 1::bigint
  FROM "audit"."audit_event"
  WHERE previous_hash IS NULL
  UNION ALL
  SELECT successor.id, successor.event_hash, existing_chain.chain_order + 1
  FROM "audit"."audit_event" AS successor
  INNER JOIN existing_chain ON successor.previous_hash = existing_chain.event_hash
), ordered_events AS (
  SELECT event.id,
    row_number() OVER (
      ORDER BY COALESCE(existing_chain.chain_order, 9223372036854775807),
      event.occurred_at ASC, event.id ASC
    ) AS chain_order
  FROM "audit"."audit_event" AS event
  LEFT JOIN existing_chain ON existing_chain.id = event.id
)
UPDATE "audit"."audit_event" AS event
SET "chain_order" = ordered_events.chain_order
FROM ordered_events
WHERE event.id = ordered_events.id;--> statement-breakpoint
SELECT setval(
  'audit.audit_event_chain_order_seq',
  COALESCE((SELECT max("chain_order") FROM "audit"."audit_event"), 1),
  EXISTS (SELECT 1 FROM "audit"."audit_event")
);--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ALTER COLUMN "chain_order" SET DEFAULT nextval('audit.audit_event_chain_order_seq'::regclass);--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ALTER COLUMN "chain_order" SET NOT NULL;--> statement-breakpoint
ALTER SEQUENCE "audit"."audit_event_chain_order_seq" OWNED BY "audit"."audit_event"."chain_order";--> statement-breakpoint
GRANT USAGE ON SEQUENCE "audit"."audit_event_chain_order_seq" TO audit_writer_service;--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ADD CONSTRAINT "audit_event_chain_order_unique" UNIQUE("chain_order");--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'audit_event_reject_mutation'
      AND tgrelid = 'audit.audit_event'::regclass
  ) THEN
    ALTER TABLE "audit"."audit_event" ENABLE TRIGGER "audit_event_reject_mutation";
  END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "audit"."audit_event" FORCE ROW LEVEL SECURITY;