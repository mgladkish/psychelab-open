import { moduleRegistry } from "@/modules";

// Registry manifests are the sole authority; this module only exposes UI lookup.
export const educationModuleViews = moduleRegistry;

export function getEducationModuleView(slug: string) {
  return educationModuleViews.find((manifest) => manifest.slug === slug);
}
