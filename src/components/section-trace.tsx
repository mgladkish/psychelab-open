type SectionTraceProps = {
  index: string;
  label: string;
};

export function SectionTrace({ index, label }: SectionTraceProps) {
  return (
    <div className="section-trace" aria-hidden="true">
      <span className="section-trace__node" />
      <span className="section-trace__lead" />
      <span className="tech-label">{index}</span>
      <span className="tech-label section-trace__label">{label}</span>
      <span className="section-trace__tail" />
    </div>
  );
}
