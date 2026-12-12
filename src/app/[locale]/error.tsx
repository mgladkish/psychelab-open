"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  const t = useTranslations("Error");

  return (
    <section className="error-state" aria-labelledby="error-title">
      <p className="eyebrow">{t("eyebrow")}</p>
      <h1 id="error-title">{t("title")}</h1>
      <p>{t("body")}</p>
      <div className="error-state__actions">
        <button
          className="button button--primary"
          type="button"
          onClick={reset}
        >
          {t("retry")}
        </button>
        <Link className="button button--secondary" href="/">
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
