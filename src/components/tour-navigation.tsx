"use client";

import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

const stops = [
  "/tools/research-design-adversary",
  "/tools/specification-curve-builder",
  "/learn/open-measures-lab",
];
export function TourNavigation({ locale }: { locale: AppLocale }) {
  const path = usePathname();
  const index = stops.indexOf(path);
  if (index < 0) return null;
  const next = stops[index + 1];
  return (
    <nav
      className="tour-navigation ui-site-page"
      aria-label={
        locale === "el" ? "Σύντομη παρουσίαση" : "Faculty walkthrough"
      }
    >
      <Link href="/tour">
        {locale === "el" ? "Πίσω στην παρουσίαση" : "Back to walkthrough"}
      </Link>
      <Link href={next ?? "/evidence"}>
        {next
          ? locale === "el"
            ? "Επόμενος σταθμός"
            : "Next stop"
          : locale === "el"
            ? "Πηγές και αξιολόγηση"
            : "Sources and review status"}{" "}
        <span aria-hidden="true">→</span>
      </Link>
    </nav>
  );
}
