import { formatFrontierChange, getCurrentFrontierChange } from "@/lib/frontier-utils"
import { FrontierChange, FrontierLoadBasis, FrontierMetric } from "@/types/frontier"

export function FrontierHistoryList({ metric, changes, currentId, loadBasis }: {
  metric: FrontierMetric
  changes: FrontierChange[]
  currentId?: string
  loadBasis?: FrontierLoadBasis
}) {
  if (changes.length === 0) return null
  return (
    <ol className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3">
      {[...changes].reverse().map((change, reverseIndex) => {
        const previous = change.kind === "correction"
          ? getCurrentFrontierChange(metric, changes.slice(0, changes.length - 1 - reverseIndex))
          : null
        return (
          <li key={change.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0 break-words">
              {change.kind === "correction" && (
                <span className="block text-xs font-semibold text-amber-700">Corrected</span>
              )}
              <span className="font-mono font-semibold text-slate-800">
                {previous && <>{formatFrontierChange(metric, previous, loadBasis)} → </>}
                {formatFrontierChange(metric, change, loadBasis)}
              </span>
            </div>
            <span className="shrink-0 text-xs text-slate-400">
              {change.id === currentId
                ? "Current"
                : change.recordedAt
                  ? new Date(change.recordedAt).toLocaleDateString()
                  : "Imported"}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
