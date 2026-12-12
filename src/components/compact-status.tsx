import type {
  SiteModuleBoundary,
  SiteModuleStatus,
} from "@/modules/site-directory";

export function CompactStatus({
  status,
  label,
}: {
  status: SiteModuleStatus;
  label: string;
}) {
  return (
    <span className="compact-status" data-status={status}>
      <span aria-hidden="true" />
      {label}
    </span>
  );
}

export function BoundaryIndicator({
  boundary,
  localLabel,
  externalLabel,
}: {
  boundary: SiteModuleBoundary;
  localLabel: string;
  externalLabel: string;
}) {
  const isLocal = boundary === "local";
  return (
    <span className="boundary-indicator">
      <svg aria-hidden="true" viewBox="0 0 20 20">
        {isLocal ? (
          <>
            <rect x="3.5" y="3" width="13" height="10" rx="1.5" />
            <path d="M7 17h6M10 13v4" />
          </>
        ) : (
          <>
            <circle cx="10" cy="10" r="7" />
            <path d="M3 10h14M10 3c2 2 3 4.3 3 7s-1 5-3 7c-2-2-3-4.3-3-7s1-5 3-7Z" />
          </>
        )}
      </svg>
      {isLocal ? localLabel : externalLabel}
    </span>
  );
}
