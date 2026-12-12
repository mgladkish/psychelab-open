import type { ActorContext } from "@/domain/access";
import type {
  AggregateSnapshot,
  PublicationReviewKind,
  PublicationReviewOutcome,
} from "@/domain/publication";

export type StaffPublicationContext = Readonly<{
  actor: ActorContext;
  organisationId: string;
  correlationId: string;
  reason: string;
}>;

export type CreatePublicationDraftInput = Readonly<{
  publicSlug: string;
  aggregate: AggregateSnapshot;
  visualisation: unknown;
}>;

export type ReviewPublicationInput = Readonly<{
  publicationId: string;
  contentHash: string;
  kind: PublicationReviewKind;
  outcome: PublicationReviewOutcome;
  humanReviewConfirmed: boolean;
  independenceConfirmed: boolean;
  notes: string;
}>;
