"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { LocaleSwitch } from "@/components/locale-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type SiteHeaderProps = {
  locale: AppLocale;
};

const navigationItems = [
  { href: "/modules#public-learning" as const, key: "learn" },
  { href: "/modules#student-research" as const, key: "tools" },
  { href: "/about" as const, key: "about" },
  { href: "/research" as const, key: "research" },
] as const;

export function SiteHeader({ locale }: SiteHeaderProps) {
  const t = useTranslations("Shell");
  const tUi = useTranslations("UiFoundation.shell");
  const pathname = usePathname();
  const [menuState, setMenuState] = useState({ open: false, pathname });
  const menuOpen = menuState.open && menuState.pathname === pathname;
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    firstMobileLinkRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuState({ open: false, pathname });
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen, pathname]);

  function isActive(href: (typeof navigationItems)[number]["href"]) {
    return (
      !href.includes("#") &&
      (pathname === href || pathname.startsWith(`${href}/`))
    );
  }

  return (
    <header className="site-header ui-site-header">
      <a className="skip-link" href="#main-content">
        {locale === "el"
          ? "Μετάβαση στο κύριο περιεχόμενο"
          : "Skip to main content"}
      </a>
      <div className="foundation-banner ui-foundation-strip">
        <span className="foundation-banner__dot" aria-hidden="true" />
        {t("foundationBanner")}
      </div>

      <div className="ui-site-header__glass glass-surface">
        <div className="ui-site-header__inner">
          <Link
            className="brand ui-brand"
            href="/"
            aria-label={t("brandHomeLabel")}
          >
            <span className="ui-brand__mark" aria-hidden="true">
              <span>Ψ</span>
            </span>
            <span className="ui-brand__copy">
              <span className="brand__name">
                PsycheLab<span className="brand__open"> Open</span>
              </span>
              <span className="brand__descriptor">{t("brandDescriptor")}</span>
            </span>
          </Link>

          <nav
            className="ui-primary-navigation"
            aria-label={t("primaryNavigation")}
          >
            <ul>
              {navigationItems.map((item) => (
                <li key={item.href}>
                  <Link
                    className="ui-primary-navigation__link"
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                  >
                    {item.key === "research"
                      ? locale === "el"
                        ? "Έρευνα"
                        : "Research"
                      : t(`navigation.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ui-site-header__controls">
            <LocaleSwitch
              locale={locale}
              groupLabel={t("languageNavigation")}
              switchLabel={t("switchLanguage", { language: "" }).trim()}
            />
            <ThemeToggle
              toDarkLabel={tUi("themeDark")}
              toLightLabel={tUi("themeLight")}
            />
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className="glass-control ui-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? tUi("closeMenu") : tUi("openMenu")}
            onClick={() => setMenuState({ open: !menuOpen, pathname })}
          >
            <span aria-hidden="true" className="ui-menu-toggle__icon">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>

        <div
          id={menuId}
          className="ui-mobile-navigation"
          data-open={menuOpen || undefined}
          aria-hidden={!menuOpen}
          inert={!menuOpen}
        >
          <nav aria-label={t("primaryNavigation")}>
            <ul>
              {navigationItems.map((item, index) => (
                <li key={item.href}>
                  <Link
                    ref={index === 0 ? firstMobileLinkRef : undefined}
                    className="ui-mobile-navigation__link"
                    href={item.href}
                    onClick={() => setMenuState({ open: false, pathname })}
                    aria-current={isActive(item.href) ? "page" : undefined}
                  >
                    <span>
                      {item.key === "research"
                        ? locale === "el"
                          ? "Έρευνα"
                          : "Research"
                        : t(`navigation.${item.key}`)}
                    </span>
                    <span aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ui-mobile-navigation__controls">
            <LocaleSwitch
              locale={locale}
              groupLabel={t("languageNavigation")}
              switchLabel={t("switchLanguage", { language: "" }).trim()}
            />
            <ThemeToggle
              toDarkLabel={tUi("themeDark")}
              toLightLabel={tUi("themeLight")}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
