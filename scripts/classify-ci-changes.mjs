import { execFileSync } from "node:child_process";
import process from "node:process";

const DOCUMENTATION_EXTENSIONS = new Set([
  ".adoc",
  ".gif",
  ".jpeg",
  ".jpg",
  ".md",
  ".mdx",
  ".pdf",
  ".png",
  ".rst",
  ".svg",
  ".txt",
  ".webp",
]);

const DEPENDENCY_PATHS = new Set([
  ".npmrc",
  "package-lock.json",
  "package.json",
]);

const LOCAL_DOMAIN_MODULES = new Map([
  ["claim-source-auditor", "tests/e2e/claim-source-auditor.spec.ts"],
  ["evidence-ladder", "tests/e2e/evidence-ladder.spec.ts"],
  [
    "protocol-difference-mapper",
    "tests/e2e/protocol-difference-mapper.spec.ts",
  ],
  ["quantum-claims-firewall", "tests/e2e/quantum-claims-firewall.spec.ts"],
  ["replication-autopsy", "tests/e2e/replication-autopsy.spec.ts"],
  ["research-design-adversary", "tests/e2e/research-design-adversary.spec.ts"],
  [
    "specification-curve-builder",
    "tests/e2e/specification-curve-builder.spec.ts",
  ],
  ["study-budget-planner", "tests/e2e/study-budget-planner.spec.ts"],
]);

function normalizePath(filePath) {
  return filePath.trim().replaceAll("\\", "/").replace(/^\.\//, "");
}

function extensionOf(filePath) {
  const fileName = filePath.slice(filePath.lastIndexOf("/") + 1);
  const dotIndex = fileName.lastIndexOf(".");
  return dotIndex === -1 ? "" : fileName.slice(dotIndex).toLowerCase();
}

export function isDocumentationPath(filePath) {
  const normalized = normalizePath(filePath);
  if (!normalized) {
    return false;
  }

  const extension = extensionOf(normalized);
  if (extension === ".md" || extension === ".mdx") {
    return true;
  }

  return (
    normalized.startsWith("docs/") && DOCUMENTATION_EXTENSIONS.has(extension)
  );
}

export function isUiLocalizationPath(filePath) {
  const normalized = normalizePath(filePath);
  return (
    (normalized.startsWith("messages/") &&
      extensionOf(normalized) === ".json") ||
    (normalized.startsWith("src/") && extensionOf(normalized) === ".css")
  );
}

function localDomainModuleForPath(filePath) {
  const normalized = normalizePath(filePath);

  for (const moduleName of LOCAL_DOMAIN_MODULES.keys()) {
    if (
      normalized.startsWith(`src/domain/${moduleName}/`) ||
      normalized === `tests/unit/${moduleName}.test.ts` ||
      normalized === `tests/e2e/${moduleName}.spec.ts`
    ) {
      return moduleName;
    }
  }

  return null;
}

function fullClassification(files, dependenciesChanged, reason) {
  return {
    browserMode: "full",
    category: "full",
    changedCount: files.length,
    dependenciesChanged,
    docsOnly: false,
    domainEvaluator: false,
    focusedBrowserTests: "",
    fullSuite: true,
    reason,
    uiLocalization: false,
  };
}

export function classifyChangedFiles(
  filePaths,
  eventName = "pull_request",
  forceFull = false,
) {
  const files = [...new Set(filePaths.map(normalizePath).filter(Boolean))];
  const dependenciesChanged = files.some((filePath) =>
    DEPENDENCY_PATHS.has(filePath),
  );

  if (eventName !== "pull_request") {
    return fullClassification(
      files,
      dependenciesChanged,
      "non-pull-request events always run the full suite",
    );
  }

  if (forceFull) {
    return fullClassification(
      files,
      dependenciesChanged,
      "the full-suite pull-request label was requested",
    );
  }

  if (files.length === 0) {
    return fullClassification(
      files,
      false,
      "an empty change set fails closed to the full suite",
    );
  }

  if (files.every(isDocumentationPath)) {
    return {
      browserMode: "none",
      category: "docs",
      changedCount: files.length,
      dependenciesChanged: false,
      docsOnly: true,
      domainEvaluator: false,
      focusedBrowserTests: "",
      fullSuite: false,
      reason: "every changed path is documentation-safe",
      uiLocalization: false,
    };
  }

  const uiPaths = files.filter(isUiLocalizationPath);
  if (
    uiPaths.length > 0 &&
    files.every(
      (filePath) =>
        isDocumentationPath(filePath) || isUiLocalizationPath(filePath),
    )
  ) {
    return {
      browserMode: "ui",
      category: "ui",
      changedCount: files.length,
      dependenciesChanged: false,
      docsOnly: false,
      domainEvaluator: false,
      focusedBrowserTests: "",
      fullSuite: false,
      reason:
        "changes are limited to documentation, styles and localisation messages",
      uiLocalization: true,
    };
  }

  const domainModules = files.map(localDomainModuleForPath).filter(Boolean);
  if (
    domainModules.length > 0 &&
    files.every(
      (filePath) =>
        isDocumentationPath(filePath) ||
        localDomainModuleForPath(filePath) !== null,
    )
  ) {
    const focusedBrowserTests = [
      ...new Set(
        domainModules.map((moduleName) => LOCAL_DOMAIN_MODULES.get(moduleName)),
      ),
    ]
      .filter(Boolean)
      .sort()
      .join(" ");

    return {
      browserMode: "domain",
      category: "domain",
      changedCount: files.length,
      dependenciesChanged: false,
      docsOnly: false,
      domainEvaluator: true,
      focusedBrowserTests,
      fullSuite: false,
      reason:
        "changes are limited to explicitly allowlisted local educational evaluators",
      uiLocalization: false,
    };
  }

  return fullClassification(
    files,
    dependenciesChanged,
    "at least one changed path is unknown, mixed or assurance-sensitive",
  );
}

function parseArguments(argumentsList) {
  const values = new Map();
  for (let index = 0; index < argumentsList.length; index += 2) {
    const key = argumentsList[index];
    const value = argumentsList[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(
        "Expected --event, --base, --head and --force-full argument pairs.",
      );
    }
    values.set(key.slice(2), value);
  }
  return values;
}

function validateCommit(value, label) {
  if (!/^[0-9a-f]{40,64}$/iu.test(value)) {
    throw new Error(
      `${label} must be a complete hexadecimal commit identifier.`,
    );
  }
}

export function readChangedFiles(base, head) {
  validateCommit(base, "base");
  validateCommit(head, "head");
  const output = execFileSync(
    "git",
    ["diff", "--name-only", "-z", base, head],
    {
      encoding: "buffer",
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  return output.toString("utf8").split("\0").map(normalizePath).filter(Boolean);
}

export function formatGitHubOutputs(classification) {
  return [
    `category=${classification.category}`,
    `docs_only=${classification.docsOnly}`,
    `ui_localization=${classification.uiLocalization}`,
    `domain_evaluator=${classification.domainEvaluator}`,
    `full_suite=${classification.fullSuite}`,
    `dependencies_changed=${classification.dependenciesChanged}`,
    `browser_mode=${classification.browserMode}`,
    `focused_browser_tests=${classification.focusedBrowserTests}`,
    `changed_count=${classification.changedCount}`,
  ].join("\n");
}

if (process.argv[1]?.endsWith("classify-ci-changes.mjs")) {
  try {
    const argumentsMap = parseArguments(process.argv.slice(2));
    const eventName = argumentsMap.get("event") ?? "";
    const forceFull = argumentsMap.get("force-full") === "true";
    const files =
      eventName === "pull_request"
        ? readChangedFiles(
            argumentsMap.get("base") ?? "",
            argumentsMap.get("head") ?? "",
          )
        : [];
    const classification = classifyChangedFiles(files, eventName, forceFull);
    console.error(
      `CI classification: ${classification.category}; ${classification.reason}; ${classification.changedCount} changed path(s).`,
    );
    process.stdout.write(`${formatGitHubOutputs(classification)}\n`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
