import { CompactStatus, BoundaryIndicator } from "@/components/compact-status";
import { ModuleSymbol } from "@/components/module-symbol";
import { Link } from "@/i18n/navigation";
import type { SiteModule } from "@/modules/site-directory";

type ModuleRowProps = {
  module: SiteModule;
  activeLabel: string;
  localLabel: string;
  externalLabel: string;
};

export function ModuleRow({
  module,
  activeLabel,
  localLabel,
  externalLabel,
}: ModuleRowProps) {
  return (
    <li className="module-row solid-surface">
      <div className="module-row__body">
        <ModuleSymbol symbol={module.symbol} category={module.category} />
        <div className="module-row__content">
          <div className="module-row__heading">
            <span className="tech-label">{module.code}</span>
            <h3>
              <Link href={module.href}>{module.name}</Link>
            </h3>
            <CompactStatus status={module.status} label={activeLabel} />
          </div>
          <p>{module.purpose}</p>
          <BoundaryIndicator
            boundary={module.boundary}
            localLabel={localLabel}
            externalLabel={externalLabel}
          />
        </div>
      </div>
      <Link
        className="instrument-button instrument-button--secondary"
        href={module.href}
      >
        <span>{module.actionLabel}</span>
        <span aria-hidden="true">→</span>
      </Link>
    </li>
  );
}
