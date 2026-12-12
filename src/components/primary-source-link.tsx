type PrimarySourceLinkProps = Readonly<{
  doi: string;
  label: string;
  prefix?: string;
  scopeNote?: string;
  compact?: boolean;
}>;

export function PrimarySourceLink({
  doi,
  label,
  prefix,
  scopeNote,
  compact = false,
}: PrimarySourceLinkProps) {
  return (
    <a
      className={`primary-source-link${compact ? " primary-source-link--compact" : ""}`}
      href={`https://doi.org/${doi}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`${label}: ${doi}`}
      title={scopeNote}
    >
      <span>{prefix ?? label}</span>
      <code>{doi}</code>
      <span aria-hidden="true">↗</span>
    </a>
  );
}
