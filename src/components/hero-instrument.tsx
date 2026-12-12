"use client";

import { useState, useSyncExternalStore } from "react";

import {
  researchJourneyGuidedStationIds,
  parseResearchJourneyTourState,
  researchJourneyTourStorageKey,
  researchJourneyStations,
  serializeResearchJourneyTourState,
  type ResearchJourneyGuidedStationId,
  type ResearchJourneyStationId,
} from "@/domain/research-journey";
import { Link } from "@/i18n/navigation";

type InstrumentDestinationCopy = Readonly<{
  href: string;
  label: string;
}>;

type InstrumentStationCopy = Readonly<{
  label: string;
  note: string;
  destinations: readonly InstrumentDestinationCopy[];
}>;

export type HeroInstrumentCopy = {
  label: string;
  hint: string;
  startTour: string;
  exitTour: string;
  previous: string;
  next: string;
  finish: string;
  progress: string;
  openDestination: string;
  relatedDestination: string;
  nodes: Record<ResearchJourneyStationId, InstrumentStationCopy>;
};

const positions: Record<ResearchJourneyStationId, { x: number; y: number }> = {
  question: { x: 25, y: 11 },
  design: { x: 75, y: 11 },
  protocol: { x: 75, y: 37 },
  analysis: { x: 25, y: 37 },
  evidence: { x: 25, y: 63 },
  replication: { x: 75, y: 63 },
  integrity: { x: 75, y: 89 },
  future: { x: 25, y: 89 },
};

const tourStorageEvent = "psychelab:research-journey-tour";

const subscribeToStoredTour = (onStoreChange: () => void) => {
  const frame = window.requestAnimationFrame(onStoreChange);
  window.addEventListener(tourStorageEvent, onStoreChange);
  window.addEventListener("pageshow", onStoreChange);

  return () => {
    window.cancelAnimationFrame(frame);
    window.removeEventListener(tourStorageEvent, onStoreChange);
    window.removeEventListener("pageshow", onStoreChange);
  };
};

const readStoredTour = () => {
  try {
    return window.sessionStorage.getItem(researchJourneyTourStorageKey);
  } catch {
    return null;
  }
};

const readServerTour = () => null;

const announceStoredTourChange = () =>
  window.dispatchEvent(new Event(tourStorageEvent));

export function HeroInstrument({ copy }: { copy: HeroInstrumentCopy }) {
  const storedTour = parseResearchJourneyTourState(
    useSyncExternalStore(subscribeToStoredTour, readStoredTour, readServerTour),
  );
  const [selection, setSelection] = useState<
    Readonly<{
      activeNode: ResearchJourneyStationId;
      tourActive: boolean;
    }>
  >();
  const activeNode =
    selection?.activeNode ?? storedTour?.activeNode ?? "design";
  const tourActive = selection?.tourActive ?? storedTour !== null;
  const activeIndex = researchJourneyStations.findIndex(
    (station) => station.id === activeNode,
  );
  const guidedIndex = researchJourneyGuidedStationIds.indexOf(
    activeNode as (typeof researchJourneyGuidedStationIds)[number],
  );
  const activeCopy = copy.nodes[activeNode];
  const activeStation = researchJourneyStations[activeIndex]!;
  const progressCopy = copy.progress
    .replace("{current}", String(guidedIndex + 1))
    .replace("{total}", String(researchJourneyGuidedStationIds.length));

  const persistTour = (node: ResearchJourneyGuidedStationId) => {
    try {
      window.sessionStorage.setItem(
        researchJourneyTourStorageKey,
        serializeResearchJourneyTourState(node),
      );
      announceStoredTourChange();
    } catch {
      // Preserve the in-page tour even if the tab cannot retain its stop.
    }
  };

  const endTour = () => {
    setSelection({ activeNode, tourActive: false });
    try {
      window.sessionStorage.removeItem(researchJourneyTourStorageKey);
      announceStoredTourChange();
    } catch {
      // There is no persisted state to clear when storage is unavailable.
    }
  };

  const startTour = () => {
    const firstNode = researchJourneyGuidedStationIds[0];
    setSelection({ activeNode: firstNode, tourActive: true });
    persistTour(firstNode);
  };

  const moveTour = (offset: -1 | 1) => {
    const nextIndex = guidedIndex + offset;
    const nextNode = researchJourneyGuidedStationIds[nextIndex];
    if (nextNode) {
      setSelection({ activeNode: nextNode, tourActive: true });
      persistTour(nextNode);
    }
  };

  const selectNode = (node: ResearchJourneyStationId) => {
    const guidedNode = node as ResearchJourneyGuidedStationId;
    if (tourActive && researchJourneyGuidedStationIds.includes(guidedNode)) {
      setSelection({ activeNode: guidedNode, tourActive: true });
      persistTour(guidedNode);
      return;
    }

    setSelection({ activeNode: node, tourActive: false });
    if (tourActive) {
      try {
        window.sessionStorage.removeItem(researchJourneyTourStorageKey);
        announceStoredTourChange();
      } catch {
        // The in-page selection remains available without browser storage.
      }
    }
  };

  return (
    <div
      className="hero-instrument glass-surface instrument-grid"
      data-tour-active={tourActive || undefined}
    >
      <div className="hero-instrument__header">
        <p className="tech-label">{copy.label}</p>
        {tourActive ? (
          <button
            type="button"
            className="hero-instrument__mode"
            onClick={endTour}
          >
            {copy.exitTour}
          </button>
        ) : (
          <button
            type="button"
            className="hero-instrument__mode"
            onClick={startTour}
          >
            {copy.startTour}
          </button>
        )}
      </div>
      <div
        className="hero-instrument__field"
        role="group"
        aria-label={copy.label}
      >
        <svg
          className="hero-instrument__connectors"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {researchJourneyStations.slice(0, -1).map((station, index) => {
            const from = positions[station.id];
            const to = positions[researchJourneyStations[index + 1]!.id];
            const isActive = index < activeIndex;
            return (
              <line
                key={station.id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className={isActive ? "is-active" : undefined}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {researchJourneyStations.map((station, index) => {
          const isActive = activeNode === station.id;
          return (
            <button
              key={station.id}
              type="button"
              className={`hero-instrument__node hero-instrument__node--${station.id} glass-control`}
              data-active={isActive || undefined}
              aria-pressed={isActive}
              onClick={() => selectNode(station.id)}
              onFocus={() => selectNode(station.id)}
            >
              <span
                className={index <= activeIndex ? "is-reached" : undefined}
                aria-hidden="true"
              />
              <span>{copy.nodes[station.id].label}</span>
              <span className="tech-label" aria-hidden="true">
                {station.code}
              </span>
            </button>
          );
        })}
      </div>
      <div
        className="hero-instrument__mobile"
        role="group"
        aria-label={copy.label}
      >
        {researchJourneyStations.map((station) => {
          const isActive = activeNode === station.id;
          return (
            <button
              key={station.id}
              type="button"
              className="hero-instrument__mobile-node"
              data-active={isActive || undefined}
              aria-pressed={isActive}
              onClick={() => selectNode(station.id)}
            >
              <span>{copy.nodes[station.id].label}</span>
              <span className="tech-label" aria-hidden="true">
                {station.code}
              </span>
            </button>
          );
        })}
      </div>
      <div className="hero-instrument__reading" data-testid="journey-reading">
        <div className="hero-instrument__reading-heading">
          <p>{activeCopy.label}</p>
          <span className="tech-label">{activeStation.code}</span>
        </div>
        <p>{activeCopy.note}</p>
        <div className="hero-instrument__destinations">
          {activeCopy.destinations.map((destination, index) => (
            <Link
              key={destination.href}
              className={
                index === 0
                  ? "hero-instrument__destination hero-instrument__destination--primary"
                  : "hero-instrument__destination"
              }
              href={destination.href}
            >
              <span>
                {index === 0 ? copy.openDestination : copy.relatedDestination}
              </span>
              <strong>{destination.label}</strong>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
        {tourActive ? (
          <div className="hero-instrument__tour-controls">
            <p role="status">{progressCopy}</p>
            <div>
              <button
                type="button"
                disabled={guidedIndex === 0}
                onClick={() => moveTour(-1)}
              >
                {copy.previous}
              </button>
              {guidedIndex === researchJourneyGuidedStationIds.length - 1 ? (
                <button type="button" onClick={endTour}>
                  {copy.finish}
                </button>
              ) : (
                <button type="button" onClick={() => moveTour(1)}>
                  {copy.next}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
      <p className="hero-instrument__hint">{copy.hint}</p>
    </div>
  );
}
