import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  classifyChangedFiles,
  formatGitHubOutputs,
  isDocumentationPath,
  isUiLocalizationPath,
} from "../scripts/classify-ci-changes.mjs";

test("recognizes only explicitly safe documentation paths", () => {
  assert.equal(isDocumentationPath("README.md"), true);
  assert.equal(isDocumentationPath(".github/CONTRIBUTING.mdx"), true);
  assert.equal(isDocumentationPath("docs/diagram.svg"), true);
  assert.equal(isDocumentationPath("docs/notes.txt"), true);
  assert.equal(isDocumentationPath("docs/example.ts"), false);
  assert.equal(isDocumentationPath("public/diagram.svg"), false);
  assert.equal(isDocumentationPath(".github/workflows/ci.yml"), false);
});

test("recognizes only styles and localisation messages as the small UI class", () => {
  assert.equal(isUiLocalizationPath("messages/en.json"), true);
  assert.equal(isUiLocalizationPath("messages/nested/el.json"), true);
  assert.equal(isUiLocalizationPath("src/app/globals.css"), true);
  assert.equal(isUiLocalizationPath("src/components/tool.tsx"), false);
  assert.equal(isUiLocalizationPath("messages/en.ts"), false);
  assert.equal(isUiLocalizationPath("public/site.css"), false);
});

test("classifies a documentation-only pull request as lightweight", () => {
  const result = classifyChangedFiles(
    ["README.md", "docs/architecture.svg", "RESEARCH_AGENDA.md"],
    "pull_request",
  );
  assert.equal(result.category, "docs");
  assert.equal(result.docsOnly, true);
  assert.equal(result.fullSuite, false);
  assert.equal(result.browserMode, "none");
});

test("normalizes duplicate and Windows-style documentation paths", () => {
  const result = classifyChangedFiles(
    [".\\docs\\guide.md", "docs/guide.md", "ROADMAP.md"],
    "pull_request",
  );
  assert.equal(result.changedCount, 2);
  assert.equal(result.category, "docs");
});

test("classifies bounded CSS and message changes as small UI/localisation", () => {
  const result = classifyChangedFiles(
    ["README.md", "src/app/globals.css", "messages/el.json"],
    "pull_request",
  );
  assert.equal(result.category, "ui");
  assert.equal(result.uiLocalization, true);
  assert.equal(result.browserMode, "ui");
  assert.equal(result.fullSuite, false);
});

test("classifies allowlisted local evaluator changes with focused browser tests", () => {
  const result = classifyChangedFiles(
    [
      "src/domain/evidence-ladder/index.ts",
      "tests/unit/evidence-ladder.test.ts",
      "src/domain/quantum-claims-firewall/index.ts",
      "src/domain/specification-curve-builder/index.ts",
    ],
    "pull_request",
  );
  assert.equal(result.category, "domain");
  assert.equal(result.domainEvaluator, true);
  assert.equal(result.browserMode, "domain");
  assert.equal(result.fullSuite, false);
  assert.equal(
    result.focusedBrowserTests,
    "tests/e2e/evidence-ladder.spec.ts tests/e2e/quantum-claims-firewall.spec.ts tests/e2e/specification-curve-builder.spec.ts",
  );
});

test("fails closed for mixed UI and evaluator changes", () => {
  const result = classifyChangedFiles(
    ["src/app/globals.css", "src/domain/evidence-ladder/index.ts"],
    "pull_request",
  );
  assert.equal(result.category, "full");
  assert.equal(result.fullSuite, true);
});

test("fails closed for sensitive or provider-backed domain areas", () => {
  for (const filePath of [
    "src/domain/access/policy.ts",
    "src/domain/ai/gateway.ts",
    "src/domain/data-lifecycle/service.ts",
    "src/domain/open-access-finder/index.ts",
    "src/domain/publication-policy/index.ts",
  ]) {
    const result = classifyChangedFiles([filePath], "pull_request");
    assert.equal(result.category, "full", filePath);
  }
});

test("fails closed for workflow, source, test, configuration and scripts", () => {
  for (const filePath of [
    ".github/workflows/ci.yml",
    "src/app/page.tsx",
    "tests/integration/example.test.ts",
    "next.config.ts",
    "scripts/check.mjs",
    "Dockerfile",
    "drizzle/0001.sql",
  ]) {
    const result = classifyChangedFiles(
      ["README.md", filePath],
      "pull_request",
    );
    assert.equal(result.category, "full", filePath);
    assert.equal(result.fullSuite, true, filePath);
  }
});

test("detects dependency changes", () => {
  for (const filePath of ["package.json", "package-lock.json", ".npmrc"]) {
    const result = classifyChangedFiles([filePath], "pull_request");
    assert.equal(result.dependenciesChanged, true, filePath);
    assert.equal(result.fullSuite, true, filePath);
  }
});

test("fails closed for empty pull requests, full-suite labels and non-PR events", () => {
  const emptyPullRequest = classifyChangedFiles([], "pull_request");
  assert.equal(emptyPullRequest.category, "full");

  const forced = classifyChangedFiles(["README.md"], "pull_request", true);
  assert.equal(forced.category, "full");
  assert.match(forced.reason, /full-suite/u);

  for (const eventName of ["push", "workflow_dispatch", "schedule", ""]) {
    const result = classifyChangedFiles(["README.md"], eventName);
    assert.equal(result.category, "full", eventName);
    assert.equal(result.fullSuite, true, eventName);
  }
});

test("formats stable GitHub outputs", () => {
  const output = formatGitHubOutputs(
    classifyChangedFiles(
      ["src/domain/evidence-ladder/index.ts"],
      "pull_request",
    ),
  );
  assert.equal(
    output,
    [
      "category=domain",
      "docs_only=false",
      "ui_localization=false",
      "domain_evaluator=true",
      "full_suite=false",
      "dependencies_changed=false",
      "browser_mode=domain",
      "focused_browser_tests=tests/e2e/evidence-ladder.spec.ts",
      "changed_count=1",
    ].join("\n"),
  );
});

test("workflow preserves required contexts and fail-closed execution gates", () => {
  const workflow = readFileSync(".github/workflows/ci.yml", "utf8");

  for (const requiredName of [
    "name: Quality and coverage",
    "name: Live PostgreSQL",
    "name: Production build and browsers",
    "name: Supply chain and container",
  ]) {
    const escapedName = requiredName.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
    const exactNameLines = workflow.match(
      new RegExp(`^    ${escapedName}$`, "gmu"),
    );
    assert.equal(exactNameLines?.length ?? 0, 1, requiredName);
  }

  assert.match(
    workflow,
    /types: \[opened, synchronize, reopened, labeled, unlabeled\]/u,
  );
  assert.match(workflow, /tags: \["v\*"\]/u);
  assert.match(
    workflow,
    /contains\(github\.event\.pull_request\.labels\.\*\.name, 'full-suite'\)/u,
  );
  assert.match(
    workflow,
    /quality:\n    name: Quality and coverage\n    needs: changes\n    if: always\(\)/u,
  );
  assert.match(
    workflow,
    /postgres-execution:[\s\S]*if: needs\.changes\.outputs\.full_suite == 'true'/u,
  );
  assert.match(
    workflow,
    /browser-execution:[\s\S]*if: needs\.changes\.outputs\.browser_mode != 'none'/u,
  );
  assert.match(
    workflow,
    /supply-chain-execution:[\s\S]*if: needs\.changes\.outputs\.full_suite == 'true'/u,
  );

  for (const gate of ["PostgreSQL", "browser", "supply-chain", "security"]) {
    const gateStart = workflow.indexOf(`- name: Confirm ${gate} gate`);
    assert.notEqual(gateStart, -1, gate);
    const gateSnippet = workflow.slice(gateStart, gateStart + 700);
    assert.match(gateSnippet, /CLASSIFIER_RESULT:/u, gate);
    assert.equal(
      gateSnippet.includes('test "$CLASSIFIER_RESULT" = "success"'),
      true,
      gate,
    );
  }

  assert.match(
    workflow,
    /github\.event_name == 'pull_request' && needs\.changes\.outputs\.dependencies_changed == 'true'/u,
  );
  assert.match(
    workflow,
    /security-regression-execution:[\s\S]*if: needs\.changes\.outputs\.full_suite == 'true'/u,
  );
  assert.match(
    workflow,
    /security-regression:[\s\S]*needs: \[changes, security-regression-execution\][\s\S]*if: always\(\)/u,
  );
});
