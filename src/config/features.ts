import type { AppConfig } from "./env";

export type FeatureScope = Readonly<{
  globalEnabled: boolean;
  environmentEnabled: boolean;
  organisationEnabled?: boolean;
  moduleEnabled?: boolean;
  studyEnabled?: boolean;
}>;

export function isFeatureEnabled(scope: FeatureScope): boolean {
  return (
    scope.globalEnabled &&
    scope.environmentEnabled &&
    scope.organisationEnabled !== false &&
    scope.moduleEnabled !== false &&
    scope.studyEnabled !== false
  );
}

export function isAIAvailable(
  config: AppConfig,
  scope: Omit<FeatureScope, "globalEnabled" | "environmentEnabled"> = {},
): boolean {
  return isFeatureEnabled({
    globalEnabled: !config.AI_GLOBAL_KILL_SWITCH,
    environmentEnabled: config.AI_ENABLED,
    ...scope,
  });
}
