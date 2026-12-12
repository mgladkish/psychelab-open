type CategoryInstrumentPanelProps = {
  category: "public" | "research";
  code: string;
  title: string;
  body: string;
};

export function CategoryInstrumentPanel({
  category,
  code,
  title,
  body,
}: CategoryInstrumentPanelProps) {
  return (
    <article
      className={`category-instrument solid-surface category-instrument--${category}`}
    >
      <div className="category-instrument__topline">
        <span className="category-instrument__symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            {category === "public" ? (
              <path d="M5 5.5h5.5c1.3 0 2.5.6 3.2 1.5.8-.9 1.9-1.5 3.3-1.5h2V18h-2c-1.5 0-2.7.5-3.3 1.2-.7-.7-1.8-1.2-3.2-1.2H5V5.5Z" />
            ) : (
              <path d="M9 3h6M10 3v5l-5 9c-.8 1.5.2 3 1.8 3h10.4c1.6 0 2.6-1.5 1.8-3l-5-9V3M8 14h8" />
            )}
          </svg>
        </span>
        <span className="tech-label">{code}</span>
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
    </article>
  );
}
