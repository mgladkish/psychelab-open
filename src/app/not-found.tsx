import { hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";

import { routing } from "@/i18n/routing";

export default async function NotFoundPage() {
  const requestedLocale = await getLocale();
  const locale = hasLocale(routing.locales, requestedLocale)
    ? requestedLocale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "NotFound" });

  return (
    <main className="error-state error-state--standalone" id="main-content">
      <p className="eyebrow">{t("eyebrow")}</p>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <Link className="button button--primary" href={`/${locale}`}>
        {t("home")}
      </Link>
      <nav className="not-found-languages" aria-label={t("languagePrompt")}>
        <Link href="/en" hrefLang="en" lang="en">
          English
        </Link>
        <Link href="/el" hrefLang="el" lang="el">
          Ελληνικά
        </Link>
      </nav>
    </main>
  );
}
