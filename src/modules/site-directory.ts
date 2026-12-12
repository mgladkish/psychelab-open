import { getPageCopy as getClaimSourceAuditorCopy } from "@/domain/claim-source-auditor";
import { getPageCopy as getConsciousnessEvidenceExplorerCopy } from "@/domain/consciousness-evidence-explorer";
import { getPageCopy as getEvidenceLadderCopy } from "@/domain/evidence-ladder";
import { getOpenAccessFinderCopy } from "@/domain/open-access-finder";
import { getOpenMeasuresCopy } from "@/domain/open-measures-lab";
import { getPageCopy as getProtocolDifferenceMapperCopy } from "@/domain/protocol-difference-mapper";
import { getProgrammeReadinessCopy } from "@/domain/programme-readiness-demonstrator";
import { getPageCopy as getQuantumClaimsFirewallCopy } from "@/domain/quantum-claims-firewall";
import { getPageCopy as getReplicationAutopsyCopy } from "@/domain/replication-autopsy";
import { interfaceCopy } from "@/domain/research-design-adversary";
import { getSpecificationCurveCopy } from "@/domain/specification-curve-builder";
import { getStudyBudgetPlannerCopy } from "@/domain/study-budget-planner";
import type { AppLocale } from "@/i18n/routing";
import { moduleRegistry } from "@/modules/registry";
import { routeInventory } from "@/domain/route-inventory/inventory";

export type SiteModuleCategory = "public-learning" | "student-research";
export type SiteModuleBoundary = "local" | "external-lookup";
export type SiteModuleStatus = "active";
export type SiteModuleSymbol =
  | "ladder"
  | "replication"
  | "lookup"
  | "quantum"
  | "consciousness"
  | "readiness"
  | "measure"
  | "audit"
  | "colour"
  | "timing"
  | "allocation"
  | "adversary"
  | "curve"
  | "protocol"
  | "budget";

export type SiteModule = Readonly<{
  id: string;
  code: string;
  category: SiteModuleCategory;
  status: SiteModuleStatus;
  boundary: SiteModuleBoundary;
  href: string;
  name: string;
  purpose: string;
  symbol: SiteModuleSymbol;
  featured: boolean;
  actionLabel: string;
}>;

export type SiteModuleActionLabels = Readonly<{
  researchDesign: string;
  demonstration: string;
}>;

function assertProductionRoute(href: string) {
  const isRegistered = routeInventory.some(
    (entry) =>
      "pathnames" in entry &&
      (entry.pathnames as readonly string[]).includes(href),
  );
  if (!isRegistered) {
    throw new Error(`Site module route is not registered: ${href}`);
  }
}

export function getSiteModules(
  locale: AppLocale,
  actionLabels: SiteModuleActionLabels,
): readonly SiteModule[] {
  const evidenceLadder = getEvidenceLadderCopy(locale);
  const replicationAutopsy = getReplicationAutopsyCopy(locale);
  const openAccessFinder = getOpenAccessFinderCopy(locale);
  const openMeasuresLab = getOpenMeasuresCopy(locale);
  const quantumClaimsFirewall = getQuantumClaimsFirewallCopy(locale);
  const consciousnessEvidenceExplorer =
    getConsciousnessEvidenceExplorerCopy(locale);
  const programmeReadinessDemonstrator = getProgrammeReadinessCopy(locale);
  const claimSourceAuditor = getClaimSourceAuditorCopy(locale);
  const researchDesignAdversary = interfaceCopy[locale];
  const specificationCurveBuilder = getSpecificationCurveCopy(locale);
  const protocolDifferenceMapper = getProtocolDifferenceMapperCopy(locale);
  const studyBudgetPlanner = getStudyBudgetPlannerCopy(locale);

  const publicLearning = [
    {
      id: "evidence-ladder",
      href: "/learn/evidence-ladder",
      name: evidenceLadder.title,
      purpose: evidenceLadder.introduction,
      symbol: "ladder" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: evidenceLadder.directoryLink,
    },
    {
      id: "replication-autopsy",
      href: "/learn/replication-autopsy",
      name: replicationAutopsy.title,
      purpose: replicationAutopsy.introduction,
      symbol: "replication" as const,
      boundary: "local" as const,
      featured: false,
      actionLabel: replicationAutopsy.directoryLink,
    },
    {
      id: "open-access-finder",
      href: "/learn/open-access-finder",
      name: openAccessFinder.title,
      purpose: openAccessFinder.introduction,
      symbol: "lookup" as const,
      boundary: "external-lookup" as const,
      featured: true,
      actionLabel: openAccessFinder.lookup,
    },
    {
      id: "quantum-claims-firewall",
      href: "/learn/quantum-claims-firewall",
      name: quantumClaimsFirewall.title,
      purpose: quantumClaimsFirewall.introduction,
      symbol: "quantum" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: quantumClaimsFirewall.directoryLink,
    },
    {
      id: "claim-source-auditor",
      href: "/tools/claim-source-auditor",
      name: claimSourceAuditor.title,
      purpose: claimSourceAuditor.introduction,
      symbol: "audit" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: claimSourceAuditor.evaluate,
    },
    ...moduleRegistry.map((manifest, index) => ({
      id: manifest.slug,
      href: `/modules/${manifest.slug}`,
      name: manifest.content[locale].title,
      purpose: manifest.content[locale].purpose,
      symbol:
        (["colour", "timing", "allocation"] as const)[index] ??
        ("allocation" as const),
      boundary: "local" as const,
      featured: false,
      actionLabel: actionLabels.demonstration,
    })),
    {
      id: "consciousness-evidence-explorer",
      href: "/learn/consciousness-evidence-explorer",
      name: consciousnessEvidenceExplorer.title,
      purpose: consciousnessEvidenceExplorer.introduction,
      symbol: "consciousness" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: consciousnessEvidenceExplorer.directoryLink,
    },
    {
      id: "programme-readiness-demonstrator",
      href: "/learn/programme-readiness-demonstrator",
      name: programmeReadinessDemonstrator.title,
      purpose: programmeReadinessDemonstrator.introduction,
      symbol: "readiness" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: programmeReadinessDemonstrator.directoryLink,
    },
    {
      id: "open-measures-lab",
      href: "/learn/open-measures-lab",
      name: openMeasuresLab.title,
      purpose: openMeasuresLab.introduction,
      symbol: "measure" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: openMeasuresLab.directoryLink,
    },
    {
      id: "measurement-claims-clinic",
      href: "/learn/measurement-claims-clinic",
      name:
        locale === "el"
          ? "Εργαστήριο ισχυρισμών μέτρησης"
          : "Measurement Claims Clinic",
      purpose:
        locale === "el"
          ? "Εξετάστε συνθετικούς ισχυρισμούς για συνέπεια, εγκυρότητα, σταθερότητα και γλωσσική ισοδυναμία, με μια τελική ανεξάρτητη άσκηση."
          : "Inspect synthetic claims about consistency, validity, stability, and language equivalence, then try an independent case.",
      symbol: "measure" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: locale === "el" ? "Ανοίξτε την άσκηση" : "Open the exercise",
    },
  ];

  const studentResearch = [
    {
      id: "research-design-adversary",
      href: "/tools/research-design-adversary",
      name: researchDesignAdversary.title,
      purpose: researchDesignAdversary.introduction,
      symbol: "adversary" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: actionLabels.researchDesign,
    },
    {
      id: "specification-curve-builder",
      href: "/tools/specification-curve-builder",
      name: specificationCurveBuilder.title,
      purpose: specificationCurveBuilder.introduction,
      symbol: "curve" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: specificationCurveBuilder.directoryLink,
    },
    {
      id: "protocol-difference-mapper",
      href: "/tools/protocol-difference-mapper",
      name: protocolDifferenceMapper.title,
      purpose: protocolDifferenceMapper.introduction,
      symbol: "protocol" as const,
      boundary: "local" as const,
      featured: false,
      actionLabel: protocolDifferenceMapper.evaluate,
    },
    {
      id: "study-budget-planner",
      href: "/tools/study-budget-planner",
      name: studyBudgetPlanner.title,
      purpose: studyBudgetPlanner.introduction,
      symbol: "budget" as const,
      boundary: "local" as const,
      featured: true,
      actionLabel: studyBudgetPlanner.calculate,
    },
  ];

  const withCategory = [
    ...publicLearning.map((module) => ({
      ...module,
      category: "public-learning" as const,
    })),
    ...studentResearch.map((module) => ({
      ...module,
      category: "student-research" as const,
    })),
  ];

  return Object.freeze(
    withCategory.map((module) => {
      assertProductionRoute(module.href);
      const peers = withCategory.filter(
        (candidate) => candidate.category === module.category,
      );
      const index = peers.findIndex((candidate) => candidate.id === module.id);
      return Object.freeze({
        ...module,
        code: `${module.category === "public-learning" ? "PL" : "SR"}-${String(index + 1).padStart(2, "0")}`,
        status: "active" as const,
      });
    }),
  );
}
