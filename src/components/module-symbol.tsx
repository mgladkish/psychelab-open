import type {
  SiteModuleCategory,
  SiteModuleSymbol,
} from "@/modules/site-directory";

type ModuleSymbolProps = {
  symbol: SiteModuleSymbol;
  category: SiteModuleCategory;
};

function SymbolPath({ symbol }: { symbol: SiteModuleSymbol }) {
  switch (symbol) {
    case "ladder":
      return <path d="M6 5h12M7.5 9.5h9M9 14h6M10.5 18.5h3" />;
    case "replication":
      return (
        <path d="M7 7.5A7 7 0 0 1 19 12l2-2m-2 2-2-2M17 16.5A7 7 0 0 1 5 12l-2 2m2-2 2 2" />
      );
    case "lookup":
      return (
        <>
          <circle cx="10.5" cy="10.5" r="5.5" />
          <path d="m15 15 4 4" />
        </>
      );
    case "quantum":
      return (
        <>
          <ellipse cx="12" cy="12" rx="8" ry="3.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="3.5"
            ry="8"
            transform="rotate(45 12 12)"
          />
          <circle cx="12" cy="12" r="1.5" />
        </>
      );
    case "consciousness":
      return (
        <>
          <path d="M4 12c2.3-3.6 5-5.4 8-5.4s5.7 1.8 8 5.4c-2.3 3.6-5 5.4-8 5.4S6.3 15.6 4 12Z" />
          <circle cx="12" cy="12" r="2.4" />
        </>
      );
    case "readiness":
      return (
        <>
          <path d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6l7-3Z" />
          <path d="m8.5 12 2.2 2.2 4.8-5" />
        </>
      );
    case "measure":
      return (
        <>
          <path d="M6 4h12v16H6zM9 8h6M9 12h2M13 12h2M9 16h6" />
          <circle cx="10" cy="12" r=".6" />
          <circle cx="14" cy="12" r=".6" />
        </>
      );
    case "audit":
      return <path d="M7 4H4v16h3M17 4h3v16h-3M8 12l2.5 2.5L16 9" />;
    case "colour":
      return (
        <>
          <circle cx="8" cy="9" r="3" />
          <circle cx="15.5" cy="8" r="2.5" />
          <circle cx="13" cy="15.5" r="3" />
        </>
      );
    case "timing":
      return (
        <>
          <circle cx="12" cy="13" r="7" />
          <path d="M9 3h6M12 6v7l4 2" />
        </>
      );
    case "allocation":
      return (
        <>
          <circle cx="8" cy="8" r="3" />
          <rect x="13" y="13" width="6" height="6" />
          <path d="m13 7 4 4" />
        </>
      );
    case "adversary":
      return <path d="m5 5 14 14M19 5 5 19M9 5H5v4M15 19h4v-4" />;
    case "curve":
      return (
        <>
          <path d="M4 18h16M5 15l3-5 3 3 3-7 5 4" />
          <circle cx="8" cy="10" r="1" />
          <circle cx="11" cy="13" r="1" />
          <circle cx="14" cy="6" r="1" />
        </>
      );
    case "protocol":
      return <path d="M5 6h11M5 12h14M5 18h9M17 4v4M12 10v4M15 16v4" />;
    case "budget":
      return (
        <>
          <path d="M5 19V9h4v10M10 19V5h4v14M15 19v-7h4v7" />
          <path d="M4 19h16" />
        </>
      );
  }
}

export function ModuleSymbol({ symbol, category }: ModuleSymbolProps) {
  return (
    <span
      className={`module-symbol module-symbol--${category}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24">
        <SymbolPath symbol={symbol} />
      </svg>
    </span>
  );
}
