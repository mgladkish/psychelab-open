export const researchJourneyStationIds = [
  "question",
  "design",
  "protocol",
  "analysis",
  "evidence",
  "replication",
  "integrity",
  "future",
] as const;

export type ResearchJourneyStationId =
  (typeof researchJourneyStationIds)[number];

export type ResearchJourneyDestination = Readonly<{
  id: string;
  href: string;
}>;

export type ResearchJourneyStationDefinition = Readonly<{
  id: ResearchJourneyStationId;
  code: string;
  destinations: readonly ResearchJourneyDestination[];
}>;

export const researchJourneyStations: readonly ResearchJourneyStationDefinition[] =
  [
    {
      id: "question",
      code: "Q-01",
      destinations: [
        {
          id: "research-design-adversary",
          href: "/tools/research-design-adversary",
        },
      ],
    },
    {
      id: "design",
      code: "D-02",
      destinations: [
        {
          id: "research-design-adversary",
          href: "/tools/research-design-adversary",
        },
        {
          id: "study-budget-planner",
          href: "/tools/study-budget-planner",
        },
      ],
    },
    {
      id: "protocol",
      code: "P-03",
      destinations: [
        {
          id: "protocol-difference-mapper",
          href: "/tools/protocol-difference-mapper",
        },
      ],
    },
    {
      id: "analysis",
      code: "A-04",
      destinations: [
        {
          id: "specification-curve-builder",
          href: "/tools/specification-curve-builder",
        },
      ],
    },
    {
      id: "evidence",
      code: "E-05",
      destinations: [
        {
          id: "evidence-ladder",
          href: "/learn/evidence-ladder",
        },
        {
          id: "claim-source-auditor",
          href: "/tools/claim-source-auditor",
        },
      ],
    },
    {
      id: "replication",
      code: "R-06",
      destinations: [
        {
          id: "replication-autopsy",
          href: "/learn/replication-autopsy",
        },
      ],
    },
    {
      id: "integrity",
      code: "I-07",
      destinations: [{ id: "ethics", href: "/ethics" }],
    },
    {
      id: "future",
      code: "F-08",
      destinations: [
        {
          id: "consciousness-evidence-explorer",
          href: "/learn/consciousness-evidence-explorer",
        },
        {
          id: "programme-readiness-demonstrator",
          href: "/learn/programme-readiness-demonstrator",
        },
      ],
    },
  ];

export const researchJourneyGuidedStationIds = [
  "design",
  "analysis",
  "evidence",
  "future",
] as const satisfies readonly ResearchJourneyStationId[];

export type ResearchJourneyGuidedStationId =
  (typeof researchJourneyGuidedStationIds)[number];

export const researchJourneyTourStorageKey =
  "psychelab.presentation.research-journey.v1";

export type ResearchJourneyTourState = Readonly<{
  version: 1;
  activeNode: ResearchJourneyGuidedStationId;
}>;

export function serializeResearchJourneyTourState(
  activeNode: ResearchJourneyGuidedStationId,
): string {
  return JSON.stringify({ version: 1, activeNode });
}

export function parseResearchJourneyTourState(
  value: string | null,
): ResearchJourneyTourState | null {
  if (!value) return null;

  try {
    const candidate: unknown = JSON.parse(value);
    if (
      typeof candidate !== "object" ||
      candidate === null ||
      !("version" in candidate) ||
      candidate.version !== 1 ||
      !("activeNode" in candidate) ||
      typeof candidate.activeNode !== "string" ||
      !researchJourneyGuidedStationIds.includes(
        candidate.activeNode as ResearchJourneyGuidedStationId,
      )
    ) {
      return null;
    }

    return {
      version: 1,
      activeNode: candidate.activeNode as ResearchJourneyGuidedStationId,
    };
  } catch {
    return null;
  }
}

export function resolveResearchJourneyStation(
  stationId: ResearchJourneyStationId,
): ResearchJourneyStationDefinition {
  const station = researchJourneyStations.find(
    (candidate) => candidate.id === stationId,
  );
  if (!station)
    throw new Error(`Unknown research journey station: ${stationId}`);
  return station;
}
