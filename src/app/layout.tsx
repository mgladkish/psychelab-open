import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { PublicWebAnalytics } from "@/components/public-web-analytics";
import { ThemeScript } from "@/components/theme-script";
import { publicApplicationOrigin } from "@/config/public-application-origin";

import { fontVariableClassName } from "./fonts";
import "./globals.css";
import "./phase-3b.css";
import "./design-system.css";

export const metadata: Metadata = {
  metadataBase: new URL(publicApplicationOrigin()),
  applicationName: "PsycheLab Open",
  title: "PsycheLab Open",
  description:
    "A bilingual foundation for public psychology education and separately governed, opt-in research.",
  category: "education",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#14141c" },
    { media: "(prefers-color-scheme: light)", color: "#faf8f7" },
  ],
};

type RootLayoutProps = {
  children: ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const requestHeaders = await headers();
  const requestedLocale = requestHeaders.get("x-next-intl-locale");
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const locale = requestedLocale === "el" ? "el" : "en";

  return (
    <html
      lang={locale}
      className={fontVariableClassName}
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body>
        <div className="site-atmosphere" aria-hidden="true" />
        {children}
        <PublicWebAnalytics />
      </body>
    </html>
  );
}
