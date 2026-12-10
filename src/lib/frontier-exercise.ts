import { FrontierChange, FrontierEntrySave, FrontierExercise } from "@/types/frontier"
import { isFrontierWeightMetric } from "@/lib/frontier-utils"

type Measurement = Pick<FrontierExercise, "metric" | "resistanceUnit" | "loadBasis">

export function startsNewFrontier(previous: Measurement, next: Measurement): boolean {
  if (previous.metric !== next.metric) return true
  if (!isFrontierWeightMetric(next.metric)) return false
  if ((previous.resistanceUnit ?? "lb") !== (next.resistanceUnit ?? "lb")) return true
  // The first explicit convention clarifies existing marks without changing their numbers.
  const previousBasis = previous.loadBasis ?? "unspecified"
  const nextBasis = next.loadBasis ?? previousBasis
  return next.resistanceUnit !== "setting" && previousBasis !== "unspecified" && nextBasis !== previousBasis
}

/** Changing units starts a new frontier without reinterpreting or deleting old marks. */
export function updateFrontierExercise(
  exercise: FrontierExercise,
  entry: FrontierEntrySave,
  now: string
): FrontierExercise {
  const metricChanged = startsNewFrontier(exercise, entry)
  const changes = metricChanged ? [] : exercise.changes
  const hasNewMark = Boolean(entry.value || entry.rawValue)
    && (metricChanged || entry.valueAction === "progress" || entry.valueAction === "correction")
  const nextChanges: FrontierChange[] = hasNewMark
    ? [...changes, {
        id: crypto.randomUUID(),
        ...(entry.value ? { value: entry.value } : {}),
        ...(entry.rawValue ? { rawValue: entry.rawValue } : {}),
        recordedAt: now,
        kind: !metricChanged && entry.valueAction === "correction" ? "correction" : "progress",
      }]
    : changes
  const archiveHistory = metricChanged
    && (exercise.changes.length > 0 || (exercise.attempts?.length ?? 0) > 0)

  return {
    ...exercise,
    name: entry.name,
    equipment: entry.equipment,
    bodyPart: entry.bodyPart,
    metric: entry.metric,
    resistanceUnit: entry.resistanceUnit ?? "lb",
    loadBasis: isFrontierWeightMetric(entry.metric) && entry.resistanceUnit !== "setting"
      ? entry.loadBasis ?? exercise.loadBasis ?? "unspecified"
      : "unspecified",
    unilateral: entry.unilateral ?? exercise.unilateral ?? false,
    metricSource: "user",
    changes: nextChanges,
    ...(metricChanged ? { attempts: [] } : {}),
    ...(archiveHistory ? {
      metricHistory: [...(exercise.metricHistory ?? []), {
        id: crypto.randomUUID(),
        metric: exercise.metric,
        resistanceUnit: exercise.resistanceUnit ?? "lb",
        ...(exercise.loadBasis ? { loadBasis: exercise.loadBasis } : {}),
        changes: exercise.changes,
        attempts: exercise.attempts ?? [],
        endedAt: now,
      }],
    } : {}),
    updatedAt: now,
  }
}
