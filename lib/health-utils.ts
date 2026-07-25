/**
 * Unified Health & Reliability Tier System
 * Provides a single, consistent set of threshold cutoffs and styling
 * across all transit components (Train Health Matrix, Component Health Table, etc.)
 * so that any 0-100 score presents identical severity signals across the entire UI.
 */

export type HealthTier = "excellent" | "good" | "warning" | "critical" | "unknown";

export function getHealthTier(score?: number | null): HealthTier {
  if (score == null || isNaN(Number(score))) return "unknown";
  const val = Number(score);
  if (val >= 90) return "excellent";
  if (val >= 75) return "good";
  if (val >= 50) return "warning";
  return "critical";
}

export function getHealthBadgeLabel(score?: number | null): string {
  const tier = getHealthTier(score);
  switch (tier) {
    case "excellent":
      return "Excellent";
    case "good":
      return "Good";
    case "warning":
      return "Warning";
    case "critical":
      return "Critical";
    case "unknown":
      return "Unknown / No Data";
  }
}

export function getHealthBadgeVariant(score?: number | null): "default" | "secondary" | "destructive" | "outline" {
  const tier = getHealthTier(score);
  switch (tier) {
    case "excellent":
      return "default";
    case "good":
      return "secondary";
    case "warning":
      return "outline";
    case "critical":
      return "destructive";
    case "unknown":
      return "outline";
  }
}

export function getHealthTextColor(score?: number | null): string {
  const tier = getHealthTier(score);
  switch (tier) {
    case "excellent":
      return "text-emerald-600 dark:text-emerald-400 font-bold";
    case "good":
      return "text-blue-600 dark:text-blue-400 font-semibold";
    case "warning":
      return "text-amber-600 dark:text-amber-400 font-semibold";
    case "critical":
      return "text-red-600 dark:text-red-400 font-bold";
    case "unknown":
      return "text-gray-500 dark:text-gray-400 font-medium italic";
  }
}

export function getHealthProgressColor(score?: number | null): string {
  const tier = getHealthTier(score);
  switch (tier) {
    case "excellent":
      return "bg-emerald-500";
    case "good":
      return "bg-blue-500";
    case "warning":
      return "bg-amber-500";
    case "critical":
      return "bg-red-500";
    case "unknown":
      return "bg-gray-400 dark:bg-gray-600";
  }
}

export function getHealthBadgeStyle(score?: number | null): string {
  const tier = getHealthTier(score);
  switch (tier) {
    case "excellent":
      return "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800";
    case "good":
      return "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800";
    case "warning":
      return "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
    case "critical":
      return "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800 animate-pulse";
    case "unknown":
      return "bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800/60 dark:text-gray-400 dark:border-gray-700";
  }
}
