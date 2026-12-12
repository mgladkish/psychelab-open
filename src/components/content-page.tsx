import type { ReactNode } from "react";

type ContentSection = {
  id: string;
  title: string;
  paragraphs: readonly string[];
};

type ContentPageProps = {
  eyebrow: string;
  title: string;
  introduction: string;
  status?: string;
  sections: readonly ContentSection[];
  callout?: {
    label: string;
    title: string;
    body: string;
  };
  children?: ReactNode;
};

export function ContentPage({
  eyebrow,
  title,
  introduction,
  status,
  sections,
  callout,
  children,
}: ContentPageProps) {
  return (
    <>
      <section className="page-hero">
        <div className="page-hero__inner">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="page-hero__introduction">{introduction}</p>
          {status ? <p className="status-chip">{status}</p> : null}
        </div>
      </section>

      <div className="content-column">
        <div className="content-sections">
          {sections.map((section, index) => (
            <section
              className="content-section"
              id={section.id}
              key={section.id}
            >
              <p className="section-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </p>
              <div>
                <h2>{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {callout ? (
          <aside
            className="editorial-callout"
            aria-labelledby="page-callout-title"
          >
            <p className="eyebrow">{callout.label}</p>
            <h2 id="page-callout-title">{callout.title}</h2>
            <p>{callout.body}</p>
          </aside>
        ) : null}

        {children}
      </div>
    </>
  );
}
