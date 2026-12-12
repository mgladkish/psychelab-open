import { getTranslations } from "next-intl/server";

import { publicContactEmail } from "@/config/public-contact";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type SiteFooterProps = {
  locale: AppLocale;
};

const footerLinks = [
  "tour",
  "evidence",
  "changelog",
  "people",
  "research",
  "results",
  "methodology",
  "ethics",
  "privacy",
  "about",
] as const;

export async function SiteFooter({ locale }: SiteFooterProps) {
  const t = await getTranslations({ locale, namespace: "Shell" });
  const tUi = await getTranslations({
    locale,
    namespace: "UiFoundation.shell",
  });
  const contactEmail = publicContactEmail();

  return (
    <footer className="site-footer ui-site-footer">
      <div className="ui-site-footer__inner">
        <div className="ui-site-footer__statement">
          <span
            className="ui-brand__mark ui-brand__mark--footer"
            aria-hidden="true"
          >
            <span>Ψ</span>
          </span>
          <div>
            <p className="site-footer__name">PsycheLab Open</p>
            <p>{t("footerStatement")}</p>
          </div>
        </div>

        <nav
          className="ui-site-footer__navigation"
          aria-label={t("footerNavigation")}
        >
          <p className="tech-label">{tUi("navigate")}</p>
          <div>
            {footerLinks.map((key) => (
              <Link key={key} href={`/${key}`}>
                {t(`navigation.${key}`)}
              </Link>
            ))}
          </div>
        </nav>

        <div className="ui-site-footer__boundary">
          <p className="tech-label">{tUi("boundaries")}</p>
          <p>{tUi("boundarySummary")}</p>
          <p className="ui-site-footer__contact">
            <span className="tech-label">{t("footerContactLabel")}</span>{" "}
            {contactEmail === undefined ? (
              t("footerContactPending")
            ) : (
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            )}
          </p>
        </div>

        <p className="site-footer__status ui-site-footer__status">
          <span aria-hidden="true" />
          {t("footerStatus")}
        </p>
      </div>
    </footer>
  );
}
