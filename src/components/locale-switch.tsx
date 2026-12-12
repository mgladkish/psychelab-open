"use client";

import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type LocaleSwitchProps = {
  locale: AppLocale;
  groupLabel: string;
  switchLabel: string;
};

const localeOptions = [
  { locale: "en" as const, label: "EN", languageName: "English" },
  { locale: "el" as const, label: "ΕΛ", languageName: "Ελληνικά" },
];

export function LocaleSwitch({
  locale,
  groupLabel,
  switchLabel,
}: LocaleSwitchProps) {
  const pathname = usePathname();

  return (
    <div
      className="glass-control locale-switch"
      role="group"
      aria-label={groupLabel}
    >
      {localeOptions.map((option) => (
        <Link
          key={option.locale}
          className="locale-switch__link"
          href={pathname}
          hrefLang={option.locale}
          lang={option.locale}
          locale={option.locale}
          aria-current={locale === option.locale ? "true" : undefined}
          aria-label={`${switchLabel} ${option.languageName}`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
